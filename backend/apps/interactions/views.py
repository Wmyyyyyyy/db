from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.db import transaction, models
from django.shortcuts import get_object_or_404
from django.core.cache import cache

from apps.common.response_utils import APIResponse
from .exceptions import (
    DuplicateInteractionError,
    ContentNotFoundError,
    SelfInteractionError,
    BlockedUserError,
    InteractionError
)
from .base import BaseInteractionView

from .models import Collection, Follow, ColumnSubscription, Like
from .serializers import (
    CollectionSerializer, 
    CollectionDetailSerializer,
    FollowSerializer,
    ColumnSubscriptionSerializer
)
from apps.blogs.models import BlogPost
from apps.common.pagination import StandardPagination
from .cache_manager import InteractionCacheManager


class CollectionListCreateView(APIView):
    """收藏列表和创建"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """获取收藏列表"""
        content_type = request.query_params.get('content_type')
        page_number = request.query_params.get('page', '1')
        page_size = request.query_params.get('page_size', '20')
        
        # 尝试从缓存获取
        cache_key = f'user:collections:{request.user.id}:{content_type}:{page_number}:{page_size}'
        cached_data = cache.get(cache_key)
        
        if cached_data:
            return Response(cached_data)
        
        # 获取用户的收藏
        collections = Collection.objects.filter(user=request.user)

        # 按类型过滤
        if content_type:
            if content_type not in ['blog', 'dynamic', 'column']:
                return Response({
                    'code': 400,
                    'message': '不支持的内容类型'
                }, status=status.HTTP_400_BAD_REQUEST)
            collections = collections.filter(content_type=content_type)

        # 分页
        paginator = StandardPagination()
        page = paginator.paginate_queryset(collections, request)

        # 批量获取相关内容以避免 N+1 查询
        if page:
            # 按类型分组
            blogs_to_fetch = []
            dynamics_to_fetch = []
            columns_to_fetch = []

            for collection in page:
                if collection.content_type == 'blog':
                    blogs_to_fetch.append(collection.content_id)
                elif collection.content_type == 'dynamic':
                    dynamics_to_fetch.append(collection.content_id)
                elif collection.content_type == 'column':
                    columns_to_fetch.append(collection.content_id)

            # 批量查询
            blog_map = {}
            dynamic_map = {}
            column_map = {}

            if blogs_to_fetch:
                from apps.blogs.models import BlogPost
                blogs = BlogPost.objects.filter(
                    id__in=blogs_to_fetch,
                    status='published'
                ).only('id', 'title', 'summary', 'cover_image', 'author', 'view_count', 'published_at')
                for blog in blogs:
                    blog_map[blog.id] = blog

            if dynamics_to_fetch:
                from apps.dynamics.models import Dynamic
                dynamics = Dynamic.objects.filter(
                    id__in=dynamics_to_fetch
                ).only('id', 'content', 'user', 'created_at')
                for dynamic in dynamics:
                    dynamic_map[dynamic.id] = dynamic

            if columns_to_fetch:
                from apps.columns.models import Column
                columns = Column.objects.filter(
                    id__in=columns_to_fetch,
                    status='active'
                ).only('id', 'name', 'description', 'cover_image', 'owner', 'article_count', 'follower_count', 'created_at')
                for column in columns:
                    column_map[column.id] = column

            # 将批量数据放入上下文
            context = {
                'blog_map': blog_map,
                'dynamic_map': dynamic_map,
                'column_map': column_map,
                'request': request,
            }
        else:
            context = {'request': request}

        # 序列化
        serializer = CollectionDetailSerializer(page, many=True, context=context)
        
        response_data = {
            'code': 200,
            'message': 'success',
            'data': {
                'items': serializer.data,
                'total': paginator.page.paginator.count,
                'page': paginator.page.number,
                'page_size': paginator.page_size,
                'total_pages': paginator.page.paginator.num_pages,
            }
        }
        
        # 缓存响应数据（5 分钟）
        cache.set(cache_key, response_data, 300)
        
        return Response(response_data)
    
    def post(self, request):
        """创建收藏"""
        serializer = CollectionSerializer(data=request.data)
        
        if not serializer.is_valid():
            return APIResponse.validation_error(
                message='参数错误',
                errors=serializer.errors
            )
        
        content_type = serializer.validated_data['content_type']
        content_id = serializer.validated_data['content_id']
        
        # 检查是否已收藏
        try:
            serializer.validate_duplicate(request.user, content_type, content_id)
        except InteractionError as e:
            return APIResponse.error(
                message=str(e),
                code=e.code if hasattr(e, 'code') else 400
            )
        except Exception as e:
            return APIResponse.error(
                message=str(e),
                code=400
            )
        
        # 创建收藏并更新计数
        with transaction.atomic():
            collection = serializer.save(user=request.user)
            
            # 更新内容的收藏计数
            content_object = None
            if content_type == 'blog':
                BlogPost.objects.filter(id=content_id).update(
                    collection_count=models.F('collection_count') + 1
                )
                content_object = BlogPost.objects.get(id=content_id)
            elif content_type == 'dynamic':
                from apps.dynamics.models import Dynamic
                Dynamic.objects.filter(id=content_id).update(
                    collection_count=models.F('collection_count') + 1
                )
                content_object = Dynamic.objects.get(id=content_id)
            elif content_type == 'column':
                from apps.columns.models import Column
                Column.objects.filter(id=content_id).update(
                    follower_count=models.F('follower_count') + 1
                )
                content_object = Column.objects.get(id=content_id)
            
            # 实时推送收藏数更新
            if content_object:
                from apps.realtime.services import RealtimeService
                RealtimeService.update_collection_count(
                    content_type=content_type,
                    content_id=content_id,
                    collection_count=content_object.collection_count if hasattr(content_object, 'collection_count') else content_object.follower_count,
                    user_data={
                        'id': request.user.id,
                        'username': request.user.username,
                        'avatar': request.user.avatar_url if hasattr(request.user, 'avatar_url') else None
                    }
                )
        
        # 清除缓存
        InteractionCacheManager.invalidate_related_cache(request.user.id, content_type, content_id)
        # 清除收藏列表缓存
        cache.delete_pattern(f'user:collections:{request.user.id}:*')
        
        return Response({
            'code': 201,
            'message': '收藏成功',
            'data': CollectionSerializer(collection).data
        }, status=status.HTTP_201_CREATED)


class CollectionDetailView(APIView):
    """收藏详情和删除"""
    permission_classes = [IsAuthenticated]
    
    def delete(self, request, collection_id):
        """取消收藏"""
        collection = get_object_or_404(Collection, id=collection_id, user=request.user)
        
        # 删除收藏并更新计数
        with transaction.atomic():
            content_type = collection.content_type
            content_id = collection.content_id
            
            collection.delete()
            
            # 更新内容的收藏计数
            content_object = None
            if content_type == 'blog':
                BlogPost.objects.filter(id=content_id).update(
                    collection_count=models.F('collection_count') - 1
                )
                content_object = BlogPost.objects.get(id=content_id)
            elif content_type == 'dynamic':
                from apps.dynamics.models import Dynamic
                Dynamic.objects.filter(id=content_id).update(
                    collection_count=models.F('collection_count') - 1
                )
                content_object = Dynamic.objects.get(id=content_id)
            elif content_type == 'column':
                from apps.columns.models import Column
                Column.objects.filter(id=content_id).update(
                    follower_count=models.F('follower_count') - 1
                )
                content_object = Column.objects.get(id=content_id)
            
            # 实时推送收藏数更新
            if content_object:
                from apps.realtime.services import RealtimeService
                RealtimeService.update_collection_count(
                    content_type=content_type,
                    content_id=content_id,
                    collection_count=content_object.collection_count if hasattr(content_object, 'collection_count') else content_object.follower_count
                )
        
        # 清除缓存
        InteractionCacheManager.invalidate_related_cache(request.user.id, content_type, content_id)
        # 清除收藏列表缓存
        cache.delete_pattern(f'user:collections:{request.user.id}:*')
        
        return Response({
            'code': 200,
            'message': '取消收藏成功'
        })


class FollowListCreateView(APIView):
    """关注列表和创建"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """获取关注列表"""
        page_number = request.query_params.get('page', '1')
        page_size = request.query_params.get('page_size', '20')
        
        follows = Follow.objects.filter(follower=request.user).select_related('following')
        
        paginator = StandardPagination()
        page = paginator.paginate_queryset(follows, request)
        
        # 批量检查互相关注
        if page:
            following_ids = [f.following_id for f in page]
            mutual_follows = set(Follow.objects.filter(
                follower__in=following_ids,
                following=request.user
            ).values_list('follower_id', flat=True))
            
            # 将互相关注状态注入到对象中（需要 Serializer 配合或 Context）
            # 由于 FollowSerializer 使用 get_is_mutual 方法查库，我们可以在 context 中传递 map
            # 但 Serializer 的 get_is_mutual 目前是查库的。
            # 为了避免 N+1，我们可以重写 Serializer 的 get_is_mutual 或者在 context 中传数据
            
            serializer_context = {'request': request, 'mutual_follows': mutual_follows}
            serializer = FollowSerializer(page, many=True, context=serializer_context)
        else:
            serializer = FollowSerializer(page, many=True, context={'request': request})
            
        return paginator.get_paginated_response(serializer.data)

    def post(self, request):
        """关注用户"""
        serializer = FollowSerializer(data=request.data, context={'request': request})
        
        if not serializer.is_valid():
            return APIResponse.validation_error(
                message='参数错误',
                errors=serializer.errors
            )
        
        following_id = serializer.validated_data['following_id']
        
        # 创建关注关系
        with transaction.atomic():
            from apps.users.models import User
            following_user = get_object_or_404(User, id=following_id, status='active')
            
            follow = Follow.objects.create(
                follower=request.user,
                following=following_user
            )
            
            # 创建关注通知
            from apps.notifications.utils import create_follow_notification
            try:
                create_follow_notification(
                    recipient=following_user,
                    sender=request.user
                )
            except Exception as e:
                print(f'创建关注通知失败: {e}')
            
            # 自动生成动态
            from apps.dynamics.views import create_dynamic_for_action
            try:
                create_dynamic_for_action(
                    user=request.user,
                    action_type='follow',
                    content_object=following_user,
                    content=f'关注了 {following_user.nickname or following_user.username}',
                    visibility='public'
                )
            except Exception as e:
                print(f'创建关注动态失败: {e}')

            # 检查是否互相关注
            is_mutual = Follow.objects.filter(
                follower=following_user,
                following=request.user
            ).exists()

            if is_mutual:
                # 发送互相关注通知（可选）
                try:
                    from apps.notifications.utils import create_mutual_follow_notification
                    create_mutual_follow_notification(
                        recipient=request.user,
                        sender=following_user
                    )
                except Exception as e:
                    print(f'创建互相关注通知失败: {e}')
        
        return APIResponse.created(
            data=FollowSerializer(follow).data,
            message='关注成功'
        )


class FollowDetailView(APIView):
    """关注详情和删除"""
    permission_classes = [IsAuthenticated]
    
    def delete(self, request, follow_id):
        """取消关注"""
        follow = get_object_or_404(Follow, id=follow_id, follower=request.user)
        
        follow.delete()
        
        return Response({
            'code': 200,
            'message': '取消关注成功'
        })



class SubscriptionBaseView(BaseInteractionView):
    """订阅基础视图"""
    interaction_type = 'subscribe'
    model = ColumnSubscription

    def get_content_model(self, content_type=None):
        if content_type == 'column':
            from apps.columns.models import Column
            return Column
        return None
    
    def get_count_field(self, content_type=None):
        return 'subscriber_count'
    
    def send_notification(self, user, interaction):
        content_object = interaction.column
        if not content_object:
            return

        recipient = content_object.author
        content_title = content_object.name
        content_id = content_object.id
        content_type = 'column'

        if recipient and recipient.id != user.id:
            try:
                from apps.notifications.utils import create_system_notification
                create_system_notification(
                    recipient=recipient,
                    title='新增订阅',
                    content=f'用户 {user.username} 订阅了您的专栏 {content_title}'
                )
            except Exception as e:
                print(f'创建订阅通知失败: {e}')

    def broadcast_update(self, interaction, is_delete=False):
        content_object = interaction.column
        if not content_object:
            return

        content_type = 'column'
        content_id = content_object.id
        
        # 重新查询计数
        current_count = 0
        from apps.columns.models import Column
        obj = Column.objects.filter(id=content_id).only('subscriber_count').first()
        if obj:
            current_count = obj.subscriber_count

        user_data = {
            'id': interaction.user.id,
            'username': interaction.user.username,
        }
        if hasattr(interaction.user, 'avatar_url'):
            user_data['avatar'] = interaction.user.avatar_url

        try:
            from apps.realtime.services import RealtimeService
            RealtimeService.update_subscribe_count(
                content_type=content_type,
                content_id=content_id,
                subscribe_count=current_count,
                user_data=user_data if not is_delete else None
            )
        except Exception as e:
             print(f'实时推送失败: {e}')


class SubscriptionListCreateView(SubscriptionBaseView):
    """订阅列表和创建"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """获取订阅列表"""
        subscriptions = ColumnSubscription.objects.filter(user=request.user).select_related('column')
        paginator = StandardPagination()
        page = paginator.paginate_queryset(subscriptions, request)
        serializer = ColumnSubscriptionSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)

    def post(self, request):
        """创建订阅"""
        content_type = request.data.get('content_type')
        content_id = request.data.get('content_id')

        if content_type != 'column':
            return APIResponse.error(message='目前仅支持专栏订阅')
            
        # 检查专栏是否存在
        from apps.columns.models import Column
        if not Column.objects.filter(id=content_id, status='active').exists():
            return APIResponse.error(message='专栏不存在或未激活')

        # 检查是否已订阅
        if ColumnSubscription.objects.filter(user=request.user, column_id=content_id).exists():
            return APIResponse.error(message='已经订阅过该专栏')
            
        try:
            # 使用自定义逻辑而不是基类，因为 Subscription 模型字段与基类假设不太一样（column vs content_id）
            # 不过我们可以适配一下，或者直接在这里写
            
            with transaction.atomic():
                column = Column.objects.get(id=content_id)
                subscription = ColumnSubscription.objects.create(
                    user=request.user,
                    column=column
                )
                
                # 更新计数
                Column.objects.filter(id=content_id).update(
                    subscriber_count=models.F('subscriber_count') + 1
                )
                
                # 发送通知
                self.send_notification(request.user, subscription)
                
                # 实时推送
                self.broadcast_update(subscription)
                
                return APIResponse.created(
                    data=ColumnSubscriptionSerializer(subscription).data,
                    message='订阅成功'
                )
        except Exception as e:
            return APIResponse.error(message=str(e))


class SubscriptionDetailView(SubscriptionBaseView):
    """订阅详情和删除"""
    permission_classes = [IsAuthenticated]
    
    def delete(self, request, subscription_id):
        """取消订阅"""
        # 这里的 subscription_id 可能是记录ID，也可能是 content_id (取决于前端怎么传)
        # 为了统一，最好支持按 content_type + content_id 删除
        
        # 如果是 DELETE /interactions/subscriptions/{id}/，通常是指记录ID
        # 但如果是按资源取消订阅，可能需要 query params
        
        subscription = None
        if subscription_id:
             subscription = get_object_or_404(ColumnSubscription, id=subscription_id, user=request.user)
        
        if not subscription:
             return APIResponse.error(message='订阅记录不存在', code=404)
             
        try:
            with transaction.atomic():
                column_id = subscription.column.id
                subscription.delete()
                
                # 更新计数
                from apps.columns.models import Column
                Column.objects.filter(id=column_id).update(
                    subscriber_count=models.F('subscriber_count') - 1
                )
                
                # 实时推送
                # 由于 subscription 对象已删除，我们需要构造一个临时对象或修改 broadcast_update
                # 或者在 delete 前获取必要信息
                
                # 重新查询计数
                current_count = 0
                obj = Column.objects.filter(id=column_id).only('subscriber_count').first()
                if obj:
                    current_count = obj.subscriber_count
                
                try:
                    from apps.realtime.services import RealtimeService
                    RealtimeService.update_subscribe_count(
                        content_type='column',
                        content_id=column_id,
                        subscribe_count=current_count,
                        user_data=None 
                    )
                except Exception as e:
                    print(f'实时推送失败: {e}')

            return Response({
                'code': 200,
                'message': '取消订阅成功'
            })
        except Exception as e:
            return APIResponse.error(message=str(e))


class SubscriptionDeleteView(SubscriptionBaseView):
    """通过内容取消订阅视图"""
    permission_classes = [IsAuthenticated]
    
    def delete(self, request):
        """取消订阅"""
        content_type = request.query_params.get('content_type')
        content_id = request.query_params.get('content_id')
        
        if not content_type or not content_id:
            return Response({
                'code': 400,
                'message': '缺少必需参数'
            }, status=status.HTTP_400_BAD_REQUEST)
            
        if content_type != 'column':
             return Response({
                'code': 400,
                'message': '目前仅支持取消专栏订阅'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            content_id = int(content_id)
        except ValueError:
            return Response({
                'code': 400,
                'message': 'content_id必须是整数'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 查找订阅记录
        subscription = ColumnSubscription.objects.filter(
            user=request.user,
            column_id=content_id
        ).first()
        
        if not subscription:
             return Response({
                'code': 404,
                'message': '未找到订阅记录'
            }, status=status.HTTP_404_NOT_FOUND)
            
        try:
            with transaction.atomic():
                column_id = subscription.column.id
                subscription.delete()
                
                # 更新计数
                from apps.columns.models import Column
                Column.objects.filter(id=column_id).update(
                    subscriber_count=models.F('subscriber_count') - 1
                )
                
                # 实时推送
                current_count = 0
                obj = Column.objects.filter(id=column_id).only('subscriber_count').first()
                if obj:
                    current_count = obj.subscriber_count
                
                try:
                    from apps.realtime.services import RealtimeService
                    RealtimeService.update_subscribe_count(
                        content_type='column',
                        content_id=column_id,
                        subscribe_count=current_count,
                        user_data=None 
                    )
                except Exception as e:
                    print(f'实时推送失败: {e}')

            return Response({
                'code': 200,
                'message': '取消订阅成功'
            })
        except Exception as e:
            return APIResponse.error(message=str(e))


class LikeBaseView(BaseInteractionView):
    """点赞基础视图"""
    interaction_type = 'like'
    model = Like

    def get_content_model(self, content_type=None):
        if content_type == 'blog':
            return BlogPost
        elif content_type == 'comment':
            from apps.comments.models import Comment
            return Comment
        elif content_type == 'dynamic':
            from apps.dynamics.models import Dynamic
            return Dynamic
        elif content_type == 'column':
            from apps.columns.models import Column
            return Column
        return None

    def get_count_field(self, content_type=None):
        if content_type == 'column':
            return 'subscriber_count'
        return 'like_count'

    def send_notification(self, user, interaction, content_object=None):
        if not content_object:
            return

        content_type = interaction.content_type
        content_id = interaction.content_id
        
        # 确定接收者和内容标题
        recipient = None
        content_title = ''
        
        if content_type == 'blog':
            recipient = content_object.author
            content_title = content_object.title
        elif content_type == 'comment':
            recipient = content_object.author
            content_title = content_object.content[:50]
        elif content_type == 'dynamic':
            recipient = content_object.user
            content_title = content_object.content[:50]
        elif content_type == 'column':
            recipient = content_object.author
            content_title = content_object.name

        if recipient and recipient.id != user.id:
            try:
                from apps.notifications.utils import create_like_notification
                create_like_notification(
                    recipient=recipient,
                    sender=user,
                    content_type=content_type,
                    content_title=content_title,
                    content_id=content_id
                )
            except Exception as e:
                print(f'创建点赞通知失败: {e}')

    def broadcast_update(self, interaction, content_object=None, is_delete=False):
        if not content_object:
            return

        content_type = interaction.content_type
        content_id = interaction.content_id
        # 获取最新计数
        # 注意：content_object可能是旧的（未更新计数前），如果是在 create_interaction 中获取的
        # 但在 BaseInteractionView.create_interaction 中，我们先 update 再获取 content_object，所以应该是新的
        # 不过对于 update() 操作，内存中的 content_object 不会自动更新，需要 refresh_from_db
        # 或者我们直接重新查一次，或者相信 update 后的结果
        
        # 为确保准确，重新查询计数
        current_count = 0
        model = self.get_content_model(content_type)
        if model:
            count_field = self.get_count_field(content_type)
            obj = model.objects.filter(id=content_id).only(count_field).first()
            if obj:
                current_count = getattr(obj, count_field)

        user_data = {
            'id': interaction.user.id,
            'username': interaction.user.username,
        }
        if hasattr(interaction.user, 'avatar_url'):
            user_data['avatar'] = interaction.user.avatar_url

        try:
            from apps.realtime.services import RealtimeService
            
            if self.interaction_type == 'like':
                RealtimeService.update_like_count(
                    content_type=content_type,
                    content_id=content_id,
                    like_count=current_count,
                    user_data=user_data if not is_delete else None
                )
            elif self.interaction_type == 'subscribe':
                RealtimeService.update_subscribe_count(
                    content_type=content_type,
                    content_id=content_id,
                    subscribe_count=current_count,
                    user_data=user_data if not is_delete else None
                )
        except Exception as e:
             print(f'实时推送失败: {e}')


class LikeCreateView(LikeBaseView):
    """点赞创建视图"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """创建点赞"""
        from .serializers import LikeSerializer
        from .exceptions import InteractionError
        
        serializer = LikeSerializer(data=request.data)

        if not serializer.is_valid():
            return APIResponse.validation_error(
                message='参数错误',
                errors=serializer.errors
            )

        content_type = serializer.validated_data['content_type']
        content_id = serializer.validated_data['content_id']

        # 检查是否已点赞
        try:
            serializer.validate_duplicate(request.user, content_type, content_id)
        except InteractionError as e:
            return APIResponse.error(
                message=str(e),
                code=e.code if hasattr(e, 'code') else 400
            )
        except Exception as e:
            return APIResponse.error(
                message=str(e),
                code=400
            )
        
        # 使用基类方法创建交互
        try:
            interaction = self.create_interaction(
                user=request.user,
                content_type=content_type,
                content_id=content_id
            )
            
            return APIResponse.created(
                data=LikeSerializer(interaction).data,
                message='点赞成功'
            )
        except Exception as e:
            return APIResponse.error(message=str(e))


class LikeDeleteView(LikeBaseView):
    """取消点赞视图"""
    permission_classes = [IsAuthenticated]
    
    def delete(self, request):
        """取消点赞"""
        content_type = request.query_params.get('content_type')
        content_id = request.query_params.get('content_id')
        
        if not content_type or not content_id:
            return Response({
                'code': 400,
                'message': '缺少必需参数'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            content_id = int(content_id)
        except ValueError:
            return Response({
                'code': 400,
                'message': 'content_id必须是整数'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 使用基类方法删除交互
        result = self.delete_interaction(
            user=request.user,
            content_type=content_type,
            content_id=content_id
        )
        
        if result is None:
             return Response({
                'code': 404,
                'message': '未找到点赞记录'
            }, status=status.HTTP_404_NOT_FOUND)
        
        return Response({
            'code': 200,
            'message': '取消点赞成功'
        })


class LikeStatusView(APIView):
    """点赞状态查询视图"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """查询点赞状态"""
        from .models import Like
        
        content_type = request.query_params.get('content_type')
        content_id = request.query_params.get('content_id')
        
        if not content_type or not content_id:
            return Response({
                'code': 400,
                'message': '缺少必需参数'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            content_id = int(content_id)
        except ValueError:
            return Response({
                'code': 400,
                'message': 'content_id必须是整数'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        is_liked = Like.objects.filter(
            user=request.user,
            content_type=content_type,
            content_id=content_id
        ).exists()
        
        return Response({
            'code': 200,
            'message': 'success',
            'data': {
                'is_liked': is_liked
            }
        })


class BatchInteractionView(APIView):
    """批量交互操作视图"""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """批量操作"""
        from .models import Like, Collection
        from apps.notifications.utils import create_like_notification
        from apps.realtime.services import RealtimeService

        operations = request.data.get('operations', [])

        if not operations:
            return APIResponse.error(
                message='操作列表不能为空',
                code=400
            )

        if len(operations) > 100:
            return APIResponse.error(
                message='批量操作数量不能超过100个',
                code=400
            )

        results = []
        errors = []

        with transaction.atomic():
            for i, operation in enumerate(operations):
                try:
                    op_type = operation.get('type')  # 'like', 'collect'
                    action = operation.get('action')  # 'create', 'delete'
                    content_type = operation.get('content_type')
                    content_id = operation.get('content_id')

                    # 验证必需参数
                    if not all([op_type, action, content_type, content_id]):
                        errors.append({
                            'index': i,
                            'error': '缺少必需参数',
                            'operation': operation
                        })
                        continue

                    # 验证内容类型
                    if content_type not in ['blog', 'comment', 'dynamic', 'column']:
                        errors.append({
                            'index': i,
                            'error': '不支持的内容类型',
                            'operation': operation
                        })
                        continue

                    if op_type == 'like':
                        result = self._handle_like_operation(
                            request.user, action, content_type, content_id
                        )
                    elif op_type == 'collect':
                        result = self._handle_collect_operation(
                            request.user, action, content_type, content_id
                        )
                    else:
                        errors.append({
                            'index': i,
                            'error': '不支持的交互类型',
                            'operation': operation
                        })
                        continue

                    if result.get('success'):
                        results.append({
                            'index': i,
                            'success': True,
                            'data': result.get('data', {})
                        })
                    else:
                        errors.append({
                            'index': i,
                            'error': result.get('error', '操作失败'),
                            'operation': operation
                        })

                except Exception as e:
                    errors.append({
                        'index': i,
                        'error': str(e),
                        'operation': operation
                    })

        return Response({
            'code': 200,
            'message': '批量操作完成',
            'data': {
                'results': results,
                'errors': errors,
                'total': len(operations),
                'success_count': len(results),
                'error_count': len(errors)
            }
        })

    def _handle_like_operation(self, user, action, content_type, content_id):
        """处理点赞操作"""
        from .models import Like

        try:
            if action == 'create':
                # 检查是否已点赞
                if Like.objects.filter(
                    user=user,
                    content_type=content_type,
                    content_id=content_id
                ).exists():
                    return {
                        'success': False,
                        'error': '已经点赞过该内容'
                    }

                # 创建点赞
                like = Like.objects.create(
                    user=user,
                    content_type=content_type,
                    content_id=content_id
                )

                # 更新计数
                self._update_like_count(content_type, content_id, increment=True)

                # 发送通知（简化版，实际需要根据内容类型发送）
                # 这里省略通知逻辑

                return {
                    'success': True,
                    'data': {
                        'like_id': like.id,
                        'content_type': content_type,
                        'content_id': content_id
                    }
                }

            elif action == 'delete':
                # 删除点赞
                deleted_count, _ = Like.objects.filter(
                    user=user,
                    content_type=content_type,
                    content_id=content_id
                ).delete()

                if deleted_count > 0:
                    # 更新计数
                    self._update_like_count(content_type, content_id, increment=False)
                    return {
                        'success': True,
                        'data': {
                            'deleted': True,
                            'content_type': content_type,
                            'content_id': content_id
                        }
                    }
                else:
                    return {
                        'success': False,
                        'error': '点赞记录不存在'
                    }

        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }

    def _handle_collect_operation(self, user, action, content_type, content_id):
        """处理收藏操作"""
        from .models import Collection

        try:
            if action == 'create':
                # 检查是否已收藏
                if Collection.objects.filter(
                    user=user,
                    content_type=content_type,
                    content_id=content_id
                ).exists():
                    return {
                        'success': False,
                        'error': '已经收藏过该内容'
                    }

                # 创建收藏
                collection = Collection.objects.create(
                    user=user,
                    content_type=content_type,
                    content_id=content_id
                )

                # 更新计数（这里简化处理，实际需要根据内容类型更新）
                if content_type == 'blog':
                    from apps.blogs.models import BlogPost
                    BlogPost.objects.filter(id=content_id).update(
                        collection_count=models.F('collection_count') + 1
                    )

                return {
                    'success': True,
                    'data': {
                        'collection_id': collection.id,
                        'content_type': content_type,
                        'content_id': content_id
                    }
                }

            elif action == 'delete':
                # 删除收藏
                deleted_count, _ = Collection.objects.filter(
                    user=user,
                    content_type=content_type,
                    content_id=content_id
                ).delete()

                if deleted_count > 0:
                    # 更新计数
                    if content_type == 'blog':
                        from apps.blogs.models import BlogPost
                        BlogPost.objects.filter(id=content_id).update(
                            collection_count=models.F('collection_count') - 1
                        )

                    return {
                        'success': True,
                        'data': {
                            'deleted': True,
                            'content_type': content_type,
                            'content_id': content_id
                        }
                    }
                else:
                    return {
                        'success': False,
                        'error': '收藏记录不存在'
                    }

        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }

    def _update_like_count(self, content_type, content_id, increment=True):
        """更新点赞计数"""
        try:
            if content_type == 'blog':
                from apps.blogs.models import BlogPost
                if increment:
                    BlogPost.objects.filter(id=content_id).update(
                        like_count=models.F('like_count') + 1
                    )
                else:
                    BlogPost.objects.filter(id=content_id).update(
                        like_count=models.F('like_count') - 1
                    )

            elif content_type == 'comment':
                from apps.comments.models import Comment
                if increment:
                    Comment.objects.filter(id=content_id).update(
                        like_count=models.F('like_count') + 1
                    )
                else:
                    Comment.objects.filter(id=content_id).update(
                        like_count=models.F('like_count') - 1
                    )

            elif content_type == 'dynamic':
                from apps.dynamics.models import Dynamic
                if increment:
                    Dynamic.objects.filter(id=content_id).update(
                        like_count=models.F('like_count') + 1
                    )
                else:
                    Dynamic.objects.filter(id=content_id).update(
                        like_count=models.F('like_count') - 1
                    )

        except Exception as e:
            print(f'更新点赞计数失败: {e}')

    def _update_collection_count(self, content_type, content_id, increment=True):
        """更新收藏计数"""
        try:
            if content_type == 'blog':
                from apps.blogs.models import BlogPost
                if increment:
                    BlogPost.objects.filter(id=content_id).update(
                        collection_count=models.F('collection_count') + 1
                    )
                else:
                    BlogPost.objects.filter(id=content_id).update(
                        collection_count=models.F('collection_count') - 1
                    )
            # 其他类型可以在这里扩展
        except Exception as e:
            print(f'更新收藏计数失败: {e}')


class BlacklistListView(APIView):
    """黑名单列表视图"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """获取用户的黑名单列表"""
        blacklists = Blacklist.objects.filter(user=request.user)
        serializer = BlacklistSerializer(blacklists, many=True)
        return Response({
            'code': 200,
            'message': 'success',
            'data': serializer.data
        })

    def post(self, request):
        """添加黑名单项"""
        serializer = BlacklistSerializer(data=request.data, context={'request': request})

        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': '参数错误',
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        blacklist = serializer.save(user=request.user)

        return Response({
            'code': 201,
            'message': '屏蔽成功',
            'data': BlacklistSerializer(blacklist).data
        }, status=status.HTTP_201_CREATED)


class BlacklistDetailView(APIView):
    """黑名单详情视图"""
    permission_classes = [IsAuthenticated]

    def delete(self, request, blacklist_id):
        """移除黑名单项"""
        blacklist = get_object_or_404(Blacklist, id=blacklist_id, user=request.user)

        blacklist.delete()

        return Response({
            'code': 200,
            'message': '取消屏蔽成功'
        })
