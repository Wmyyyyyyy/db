from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.db import transaction, models
from django.shortcuts import get_object_or_404

from .models import Collection, Follow, ColumnSubscription
from .serializers import (
    CollectionSerializer, 
    CollectionDetailSerializer,
    FollowSerializer,
    ColumnSubscriptionSerializer
)
from apps.blogs.models import BlogPost
from apps.qa.models import Question
from apps.common.pagination import StandardPagination


class CollectionListCreateView(APIView):
    """收藏列表和创建"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """获取收藏列表"""
        content_type = request.query_params.get('content_type')
        
        # 获取用户的收藏
        collections = Collection.objects.filter(user=request.user)
        
        # 按类型过滤
        if content_type:
            if content_type not in ['blog', 'question']:
                return Response({
                    'code': 400,
                    'message': '不支持的内容类型'
                }, status=status.HTTP_400_BAD_REQUEST)
            collections = collections.filter(content_type=content_type)
        
        # 分页
        paginator = StandardPagination()
        page = paginator.paginate_queryset(collections, request)
        
        # 序列化
        serializer = CollectionDetailSerializer(page, many=True)
        
        return Response({
            'code': 200,
            'message': 'success',
            'data': {
                'items': serializer.data,
                'total': paginator.page.paginator.count,
                'page': paginator.page.number,
                'page_size': paginator.page_size,
                'total_pages': paginator.page.paginator.num_pages,
            }
        })
    
    def post(self, request):
        """创建收藏"""
        serializer = CollectionSerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': '参数错误',
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)
        
        content_type = serializer.validated_data['content_type']
        content_id = serializer.validated_data['content_id']
        
        # 检查是否已收藏
        try:
            serializer.validate_duplicate(request.user, content_type, content_id)
        except Exception as e:
            return Response({
                'code': 400,
                'message': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 创建收藏并更新计数
        with transaction.atomic():
            collection = serializer.save(user=request.user)
            
            # 更新内容的收藏计数
            if content_type == 'blog':
                BlogPost.objects.filter(id=content_id).update(
                    collection_count=models.F('collection_count') + 1
                )
            elif content_type == 'question':
                Question.objects.filter(id=content_id).update(
                    collection_count=models.F('collection_count') + 1
                )
        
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
            if content_type == 'blog':
                BlogPost.objects.filter(id=content_id).update(
                    collection_count=models.F('collection_count') - 1
                )
            elif content_type == 'question':
                Question.objects.filter(id=content_id).update(
                    collection_count=models.F('collection_count') - 1
                )
        
        return Response({
            'code': 200,
            'message': '取消收藏成功'
        })


class FollowListCreateView(APIView):
    """关注列表和创建"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """关注用户"""
        serializer = FollowSerializer(data=request.data, context={'request': request})
        
        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': '参数错误',
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)
        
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
        
        return Response({
            'code': 201,
            'message': '关注成功',
            'data': FollowSerializer(follow).data
        }, status=status.HTTP_201_CREATED)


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



class LikeCreateView(APIView):
    """点赞创建视图"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """创建点赞"""
        from .serializers import LikeSerializer
        from .models import Like
        from apps.notifications.utils import create_like_notification
        
        serializer = LikeSerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response({
                'code': 400,
                'message': '参数错误',
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)
        
        content_type = serializer.validated_data['content_type']
        content_id = serializer.validated_data['content_id']
        
        # 检查是否已点赞
        try:
            serializer.validate_duplicate(request.user, content_type, content_id)
        except Exception as e:
            return Response({
                'code': 400,
                'message': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 创建点赞并更新计数
        with transaction.atomic():
            like = serializer.save(user=request.user)
            
            # 更新内容的点赞计数
            content_object = None
            content_author = None
            content_title = ''
            
            if content_type == 'blog':
                BlogPost.objects.filter(id=content_id).update(
                    like_count=models.F('like_count') + 1
                )
                blog = BlogPost.objects.get(id=content_id)
                content_object = blog
                content_author = blog.author
                content_title = blog.title
                
                # 实时推送点赞数更新
                from apps.realtime.services import RealtimeService
                RealtimeService.update_like_count(
                    content_type='blog',
                    content_id=content_id,
                    like_count=blog.like_count,
                    user_data={
                        'id': request.user.id,
                        'username': request.user.username,
                        'avatar': request.user.avatar_url if hasattr(request.user, 'avatar_url') else None
                    }
                )
                
            elif content_type == 'question':
                Question.objects.filter(id=content_id).update(
                    like_count=models.F('like_count') + 1
                )
                question = Question.objects.get(id=content_id)
                content_object = question
                content_author = question.author
                content_title = question.title
                
                # 实时推送点赞数更新
                from apps.realtime.services import RealtimeService
                RealtimeService.update_like_count(
                    content_type='question',
                    content_id=content_id,
                    like_count=question.like_count,
                    user_data={
                        'id': request.user.id,
                        'username': request.user.username
                    }
                )
                
            elif content_type == 'answer':
                from apps.qa.models import Answer
                Answer.objects.filter(id=content_id).update(
                    like_count=models.F('like_count') + 1
                )
                answer = Answer.objects.get(id=content_id)
                content_object = answer
                content_author = answer.author
                content_title = f'对问题《{answer.question.title}》的回答'
                
                # 实时推送点赞数更新
                from apps.realtime.services import RealtimeService
                RealtimeService.update_like_count(
                    content_type='answer',
                    content_id=content_id,
                    like_count=answer.like_count,
                    user_data={
                        'id': request.user.id,
                        'username': request.user.username
                    }
                )
                
            elif content_type == 'comment':
                from apps.comments.models import Comment
                Comment.objects.filter(id=content_id).update(
                    like_count=models.F('like_count') + 1
                )
                comment = Comment.objects.get(id=content_id)
                content_object = comment
                content_author = comment.author
                content_title = comment.content[:50]
                
                # 实时推送点赞数更新
                from apps.realtime.services import RealtimeService
                RealtimeService.update_like_count(
                    content_type='comment',
                    content_id=content_id,
                    like_count=comment.like_count,
                    user_data={
                        'id': request.user.id,
                        'username': request.user.username
                    }
                )
                
            elif content_type == 'dynamic':
                from apps.dynamics.models import Dynamic
                Dynamic.objects.filter(id=content_id).update(
                    like_count=models.F('like_count') + 1
                )
                dynamic = Dynamic.objects.get(id=content_id)
                content_object = dynamic
                content_author = dynamic.user
                content_title = dynamic.content[:50]
                
                # 实时推送点赞数更新
                from apps.realtime.services import RealtimeService
                RealtimeService.update_like_count(
                    content_type='dynamic',
                    content_id=content_id,
                    like_count=dynamic.like_count,
                    user_data={
                        'id': request.user.id,
                        'username': request.user.username
                    }
                )
            
            # 创建通知（不给自己发通知）
            if content_author and content_author.id != request.user.id:
                try:
                    create_like_notification(
                        recipient=content_author,
                        sender=request.user,
                        content_type=content_type,
                        content_title=content_title,
                        content_id=content_id
                    )
                except Exception as e:
                    print(f'创建点赞通知失败: {e}')
        
        return Response({
            'code': 201,
            'message': '点赞成功',
            'data': LikeSerializer(like).data
        }, status=status.HTTP_201_CREATED)


class LikeDeleteView(APIView):
    """取消点赞视图"""
    permission_classes = [IsAuthenticated]
    
    def delete(self, request):
        """取消点赞"""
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
        
        like = get_object_or_404(Like, user=request.user, content_type=content_type, content_id=content_id)
        
        # 删除点赞并更新计数
        with transaction.atomic():
            like.delete()
            
            # 更新内容的点赞计数并实时推送
            if content_type == 'blog':
                BlogPost.objects.filter(id=content_id).update(
                    like_count=models.F('like_count') - 1
                )
                blog = BlogPost.objects.get(id=content_id)
                
                # 实时推送点赞数更新
                from apps.realtime.services import RealtimeService
                RealtimeService.update_like_count(
                    content_type='blog',
                    content_id=content_id,
                    like_count=blog.like_count,
                    user_data={
                        'id': request.user.id,
                        'username': request.user.username,
                        'avatar': request.user.avatar_url if hasattr(request.user, 'avatar_url') else None
                    }
                )
                
            elif content_type == 'question':
                Question.objects.filter(id=content_id).update(
                    like_count=models.F('like_count') - 1
                )
                question = Question.objects.get(id=content_id)
                
                # 实时推送点赞数更新
                from apps.realtime.services import RealtimeService
                RealtimeService.update_like_count(
                    content_type='question',
                    content_id=content_id,
                    like_count=question.like_count,
                    user_data={
                        'id': request.user.id,
                        'username': request.user.username
                    }
                )
                
            elif content_type == 'answer':
                from apps.qa.models import Answer
                Answer.objects.filter(id=content_id).update(
                    like_count=models.F('like_count') - 1
                )
                answer = Answer.objects.get(id=content_id)
                
                # 实时推送点赞数更新
                from apps.realtime.services import RealtimeService
                RealtimeService.update_like_count(
                    content_type='answer',
                    content_id=content_id,
                    like_count=answer.like_count,
                    user_data={
                        'id': request.user.id,
                        'username': request.user.username
                    }
                )
                
            elif content_type == 'comment':
                from apps.comments.models import Comment
                Comment.objects.filter(id=content_id).update(
                    like_count=models.F('like_count') - 1
                )
                comment = Comment.objects.get(id=content_id)
                
                # 实时推送点赞数更新
                from apps.realtime.services import RealtimeService
                RealtimeService.update_like_count(
                    content_type='comment',
                    content_id=content_id,
                    like_count=comment.like_count,
                    user_data={
                        'id': request.user.id,
                        'username': request.user.username
                    }
                )
                
            elif content_type == 'dynamic':
                from apps.dynamics.models import Dynamic
                Dynamic.objects.filter(id=content_id).update(
                    like_count=models.F('like_count') - 1
                )
                dynamic = Dynamic.objects.get(id=content_id)
                
                # 实时推送点赞数更新
                from apps.realtime.services import RealtimeService
                RealtimeService.update_like_count(
                    content_type='dynamic',
                    content_id=content_id,
                    like_count=dynamic.like_count,
                    user_data={
                        'id': request.user.id,
                        'username': request.user.username
                    }
                )
        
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
