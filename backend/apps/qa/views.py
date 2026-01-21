"""
问答相关视图
"""

from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.shortcuts import get_object_or_404
from django.db.models import Q, F

from .models import Question, Answer
from .serializers import (
    QuestionListSerializer,
    QuestionDetailSerializer,
    QuestionCreateSerializer,
    QuestionUpdateSerializer,
    AnswerSerializer,
    AnswerCreateSerializer,
    AnswerUpdateSerializer
)
from apps.common.pagination import StandardPagination
from apps.common.models import Tag, QuestionTag
from apps.dynamics.models import Dynamic
from apps.common.query_optimization import optimize_question_list, optimize_question_detail, optimize_answer


class QuestionListCreateView(APIView):
    """
    问题列表和创建视图
    GET: 获取问题列表
    POST: 创建问题
    """
    
    def get_permissions(self):
        """根据请求方法设置权限"""
        if self.request.method == 'POST':
            return [IsAuthenticated()]
        return [AllowAny()]
    
    def get(self, request):
        """
        获取问题列表
        
        查询参数:
        - page: 页码（默认1）
        - page_size: 每页数量（默认20）
        - tag: 标签过滤
        - sort: 排序方式（latest/hot/unanswered，默认latest）
        """
        # 基础查询：只返回正常状态的问题
        queryset = Question.objects.filter(status='active')
        
        # 应用查询优化
        queryset = optimize_question_list(queryset)
        
        # 标签过滤
        tag_name = request.query_params.get('tag')
        if tag_name:
            # 通过标签名查找问题
            tag_ids = Tag.objects.filter(name=tag_name).values_list('id', flat=True)
            question_ids = QuestionTag.objects.filter(tag_id__in=tag_ids).values_list('question_id', flat=True)
            queryset = queryset.filter(id__in=question_ids)
        
        # 排序
        sort = request.query_params.get('sort', 'latest')
        if sort == 'hot':
            # 热门：按浏览量和回答数排序
            queryset = queryset.order_by('-view_count', '-answer_count', '-created_at')
        elif sort == 'unanswered':
            # 未回答：只显示没有回答的问题
            queryset = queryset.filter(answer_count=0).order_by('-created_at')
        else:  # latest
            queryset = queryset.order_by('-created_at')
        
        # 分页
        paginator = StandardPagination()
        page = paginator.paginate_queryset(queryset, request)
        
        if page is not None:
            serializer = QuestionListSerializer(page, many=True)
            return paginator.get_paginated_response(serializer.data)
        
        serializer = QuestionListSerializer(queryset, many=True)
        return Response({
            'code': 200,
            'message': 'success',
            'data': serializer.data
        })
    
    def post(self, request):
        """
        创建问题
        
        请求体:
        - title: 标题（必填）
        - content_markdown: Markdown内容（必填）
        - tags: 标签列表（可选）
        """
        serializer = QuestionCreateSerializer(data=request.data, context={'request': request})
        
        if serializer.is_valid():
            question = serializer.save()
            
            # 自动生成动态
            from apps.dynamics.views import create_dynamic_for_action
            try:
                create_dynamic_for_action(
                    user=request.user,
                    action_type='question',
                    content_object=question,
                    content=f'提出了问题《{question.title}》',
                    visibility='public'
                )
            except Exception as e:
                print(f'创建问题动态失败: {e}')
            
            # 返回详情
            detail_serializer = QuestionDetailSerializer(question, context={'request': request})
            return Response({
                'code': 201,
                'message': '问题创建成功',
                'data': detail_serializer.data
            }, status=status.HTTP_201_CREATED)
        
        return Response({
            'code': 400,
            'message': serializer.errors,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class QuestionDetailView(APIView):
    """
    问题详情视图
    GET: 获取问题详情
    PUT: 更新问题
    DELETE: 删除问题
    """
    
    def get_permissions(self):
        """根据请求方法设置权限"""
        if self.request.method in ['PUT', 'DELETE']:
            return [IsAuthenticated()]
        return [AllowAny()]
    
    def get_object(self, question_id):
        """获取问题对象"""
        return get_object_or_404(Question, id=question_id)
    
    def get(self, request, question_id):
        """
        获取问题详情
        
        自动增加浏览计数
        返回问题和所有答案
        """
        question = self.get_object(question_id)
        
        # 只有正常状态的问题才能被访客查看
        if question.status != 'active':
            # 如果是作者本人，可以查看
            if not (request.user and hasattr(request.user, 'is_authenticated') and request.user.is_authenticated and question.author == request.user):
                return Response({
                    'code': 404,
                    'message': '问题不存在'
                }, status=status.HTTP_404_NOT_FOUND)
        
        # 增加浏览计数（使用F表达式避免竞态条件）
        Question.objects.filter(id=question_id).update(view_count=F('view_count') + 1)
        
        # 重新获取对象以获取更新后的view_count
        question.refresh_from_db()
        
        serializer = QuestionDetailSerializer(question, context={'request': request})
        return Response({
            'code': 200,
            'message': 'success',
            'data': serializer.data
        })
    
    def put(self, request, question_id):
        """
        更新问题
        
        只有作者可以更新
        """
        question = self.get_object(question_id)
        
        # 验证作者权限
        if question.author != request.user:
            return Response({
                'code': 403,
                'message': '无权限修改此问题'
            }, status=status.HTTP_403_FORBIDDEN)
        
        serializer = QuestionUpdateSerializer(question, data=request.data, partial=True, context={'request': request})
        
        if serializer.is_valid():
            question = serializer.save()
            
            # 返回详情
            detail_serializer = QuestionDetailSerializer(question, context={'request': request})
            return Response({
                'code': 200,
                'message': '问题更新成功',
                'data': detail_serializer.data
            })
        
        return Response({
            'code': 400,
            'message': '请求参数错误',
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)
    
    def delete(self, request, question_id):
        """
        删除问题
        
        只有作者可以删除（软删除）
        """
        question = self.get_object(question_id)
        
        # 验证作者权限
        if question.author != request.user:
            return Response({
                'code': 403,
                'message': '无权限删除此问题'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # 软删除：标记为deleted状态
        question.status = 'deleted'
        question.save()
        
        # 同时软删除所有答案
        Answer.objects.filter(question=question).update(status='deleted')
        
        return Response({
            'code': 200,
            'message': '问题删除成功'
        })


class AnswerListCreateView(APIView):
    """
    答案列表和创建视图
    GET: 获取答案列表
    POST: 创建答案
    """
    
    def get_permissions(self):
        """根据请求方法设置权限"""
        if self.request.method == 'POST':
            return [IsAuthenticated()]
        return [AllowAny()]
    
    def get(self, request, question_id):
        """
        获取问题的答案列表
        
        查询参数:
        - page: 页码（默认1）
        - page_size: 每页数量（默认20）
        - sort: 排序方式（latest/accepted，默认latest）
        """
        question = get_object_or_404(Question, id=question_id)
        
        # 检查问题状态
        if question.status != 'active':
            return Response({
                'code': 404,
                'message': '问题不存在'
            }, status=status.HTTP_404_NOT_FOUND)
        
        # 基础查询：只返回正常状态的答案
        queryset = Answer.objects.filter(question=question, status='active')
        
        # 应用查询优化
        queryset = optimize_answer(queryset)
        
        # 排序
        sort = request.query_params.get('sort', 'latest')
        if sort == 'accepted':
            # 被采纳的答案优先，然后按时间排序
            queryset = queryset.order_by('-is_accepted', '-created_at')
        else:  # latest
            queryset = queryset.order_by('-created_at')
        
        # 分页
        paginator = StandardPagination()
        page = paginator.paginate_queryset(queryset, request)
        
        if page is not None:
            serializer = AnswerSerializer(page, many=True, context={'request': request})
            return paginator.get_paginated_response(serializer.data)
        
        serializer = AnswerSerializer(queryset, many=True, context={'request': request})
        return Response({
            'code': 200,
            'message': 'success',
            'data': {
                'items': serializer.data,
                'total': queryset.count()
            }
        })
    
    def post(self, request, question_id):
        """
        创建答案
        
        请求体:
        - content_markdown: Markdown内容（必填）
        """
        question = get_object_or_404(Question, id=question_id)
        
        # 检查问题状态
        if question.status != 'active':
            return Response({
                'code': 400,
                'message': '该问题已被删除，无法回答'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        serializer = AnswerCreateSerializer(
            data=request.data,
            context={'request': request, 'question': question}
        )
        
        if serializer.is_valid():
            answer = serializer.save()
            
            # 创建回答通知
            from apps.notifications.utils import create_answer_notification
            if question.author.id != request.user.id:
                try:
                    create_answer_notification(
                        recipient=question.author,
                        sender=request.user,
                        question_title=question.title,
                        question_id=question.id
                    )
                except Exception as e:
                    print(f'创建回答通知失败: {e}')
            
            # 自动生成动态
            from apps.dynamics.views import create_dynamic_for_action
            try:
                create_dynamic_for_action(
                    user=request.user,
                    action_type='answer',
                    content_object=answer,
                    content=f'回答了问题《{question.title}》',
                    visibility='public'
                )
            except Exception as e:
                print(f'创建回答动态失败: {e}')
            
            # 返回答案详情
            answer_serializer = AnswerSerializer(answer)
            return Response({
                'code': 201,
                'message': '回答成功',
                'data': answer_serializer.data
            }, status=status.HTTP_201_CREATED)
        
        return Response({
            'code': 400,
            'message': serializer.errors,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class AnswerCreateView(APIView):
    """
    答案创建视图
    POST: 创建答案
    """
    
    permission_classes = [IsAuthenticated]
    
    def post(self, request, question_id):
        """
        创建答案
        
        请求体:
        - content_markdown: Markdown内容（必填）
        """
        question = get_object_or_404(Question, id=question_id)
        
        # 检查问题状态
        if question.status != 'active':
            return Response({
                'code': 400,
                'message': '该问题已被删除，无法回答'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        serializer = AnswerCreateSerializer(
            data=request.data,
            context={'request': request, 'question': question}
        )
        
        if serializer.is_valid():
            answer = serializer.save()
            
            # 创建回答通知
            from apps.notifications.utils import create_answer_notification
            if question.author.id != request.user.id:
                try:
                    create_answer_notification(
                        recipient=question.author,
                        sender=request.user,
                        question_title=question.title,
                        question_id=question.id
                    )
                except Exception as e:
                    print(f'创建回答通知失败: {e}')
            
            # 自动生成动态
            from apps.dynamics.views import create_dynamic_for_action
            try:
                create_dynamic_for_action(
                    user=request.user,
                    action_type='answer',
                    content_object=answer,
                    content=f'回答了问题《{question.title}》',
                    visibility='public'
                )
            except Exception as e:
                print(f'创建回答动态失败: {e}')
            
            # 返回答案详情
            answer_serializer = AnswerSerializer(answer)
            return Response({
                'code': 201,
                'message': '回答成功',
                'data': answer_serializer.data
            }, status=status.HTTP_201_CREATED)
        
        return Response({
            'code': 400,
            'message': serializer.errors,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class AnswerDetailView(APIView):
    """
    答案详情视图
    PUT: 更新答案
    DELETE: 删除答案
    """
    
    permission_classes = [IsAuthenticated]
    
    def get_object(self, answer_id):
        """获取答案对象"""
        return get_object_or_404(Answer, id=answer_id)
    
    def put(self, request, answer_id):
        """
        更新答案
        
        只有作者可以更新
        """
        answer = self.get_object(answer_id)
        
        # 验证作者权限
        if answer.author != request.user:
            return Response({
                'code': 403,
                'message': '无权限修改此答案'
            }, status=status.HTTP_403_FORBIDDEN)
        
        serializer = AnswerUpdateSerializer(answer, data=request.data, partial=True)
        
        if serializer.is_valid():
            answer = serializer.save()
            
            # 返回详情
            answer_serializer = AnswerSerializer(answer)
            return Response({
                'code': 200,
                'message': '答案更新成功',
                'data': answer_serializer.data
            })
        
        return Response({
            'code': 400,
            'message': serializer.errors,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)
    
    def delete(self, request, answer_id):
        """
        删除答案
        
        只有作者可以删除（软删除）
        """
        answer = self.get_object(answer_id)
        
        # 验证作者权限
        if answer.author != request.user:
            return Response({
                'code': 403,
                'message': '无权限删除此答案'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # 软删除：标记为deleted状态
        answer.status = 'deleted'
        answer.save()
        
        # 更新问题的回答数
        question = answer.question
        if question.answer_count > 0:
            question.answer_count -= 1
            question.save()
        
        # 如果这是被采纳的答案，更新问题的has_accepted_answer状态
        if answer.is_accepted:
            question.has_accepted_answer = False
            question.save()
        
        return Response({
            'code': 200,
            'message': '答案删除成功'
        })


class AnswerAcceptView(APIView):
    """
    答案采纳视图
    POST: 采纳答案
    """
    
    permission_classes = [IsAuthenticated]
    
    def post(self, request, answer_id):
        """
        采纳答案
        
        只有问题作者可以采纳答案
        """
        answer = get_object_or_404(Answer, id=answer_id)
        question = answer.question
        
        # 验证是否为问题作者
        if question.author != request.user:
            return Response({
                'code': 403,
                'message': '只有问题作者可以采纳答案'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # 检查答案状态
        if answer.status != 'active':
            return Response({
                'code': 400,
                'message': '该答案已被删除，无法采纳'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 检查是否已经采纳过答案
        if question.has_accepted_answer:
            # 取消之前采纳的答案
            Answer.objects.filter(question=question, is_accepted=True).update(is_accepted=False)
        
        # 采纳当前答案
        answer.is_accepted = True
        answer.save()
        
        # 更新问题的has_accepted_answer状态
        question.has_accepted_answer = True
        question.save()
        
        # 返回答案详情
        answer_serializer = AnswerSerializer(answer)
        return Response({
            'code': 200,
            'message': '答案采纳成功',
            'data': answer_serializer.data
        })
