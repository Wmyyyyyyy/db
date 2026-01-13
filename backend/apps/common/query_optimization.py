"""
数据库查询优化工具

提供常用的查询优化方法，包括 select_related 和 prefetch_related 的预配置
"""

from django.db.models import Prefetch
from apps.blogs.models import BlogPost
from apps.qa.models import Question, Answer
from apps.comments.models import Comment
from apps.interactions.models import Collection, Follow
from apps.dynamics.models import Dynamic
from apps.columns.models import Column


class QueryOptimizer:
    """查询优化器"""
    
    @staticmethod
    def optimize_blog_list_query(queryset):
        """
        优化博客列表查询
        
        使用 select_related 预加载作者和专栏信息
        使用 prefetch_related 预加载标签信息
        """
        return queryset.select_related(
            'author',  # 预加载作者
            'column'   # 预加载专栏
        ).prefetch_related(
            'tags'  # 预加载标签
        )
    
    @staticmethod
    def optimize_blog_detail_query(queryset):
        """
        优化博客详情查询
        
        预加载所有相关信息
        """
        return queryset.select_related(
            'author',
            'column'
        ).prefetch_related(
            'tags'
        )
    
    @staticmethod
    def optimize_question_list_query(queryset):
        """
        优化问题列表查询
        
        预加载作者和标签信息
        """
        return queryset.select_related(
            'author'
        ).prefetch_related(
            'tags'
        )
    
    @staticmethod
    def optimize_question_detail_query(queryset):
        """
        优化问题详情查询
        
        预加载作者、标签和答案信息
        """
        return queryset.select_related(
            'author'
        ).prefetch_related(
            'tags',
            Prefetch(
                'answers',
                queryset=Answer.objects.filter(status='active').select_related('author').order_by('-is_accepted', '-created_at')
            )
        )
    
    @staticmethod
    def optimize_answer_query(queryset):
        """
        优化答案查询
        
        预加载作者和问题信息
        """
        return queryset.select_related(
            'author',
            'question'
        )
    
    @staticmethod
    def optimize_comment_query(queryset):
        """
        优化评论查询
        
        预加载作者和回复信息
        """
        return queryset.select_related(
            'author'
        ).prefetch_related(
            Prefetch(
                'replies',
                queryset=Comment.objects.filter(status='active').select_related('author').order_by('created_at')
            )
        )
    
    @staticmethod
    def optimize_collection_query(queryset):
        """
        优化收藏查询
        
        预加载用户信息
        """
        return queryset.select_related('user')
    
    @staticmethod
    def optimize_follow_query(queryset):
        """
        优化关注查询
        
        预加载关注者和被关注者信息
        """
        return queryset.select_related(
            'follower',
            'following'
        )
    
    @staticmethod
    def optimize_dynamic_query(queryset):
        """
        优化动态查询
        
        预加载用户信息
        """
        return queryset.select_related('user')
    
    @staticmethod
    def optimize_column_list_query(queryset):
        """
        优化专栏列表查询
        
        预加载作者信息
        """
        return queryset.select_related('author')
    
    @staticmethod
    def optimize_column_detail_query(queryset):
        """
        优化专栏详情查询
        
        预加载作者信息
        """
        return queryset.select_related('author')


# 便捷函数
def optimize_blog_list(queryset):
    """优化博客列表查询的便捷函数"""
    return QueryOptimizer.optimize_blog_list_query(queryset)


def optimize_blog_detail(queryset):
    """优化博客详情查询的便捷函数"""
    return QueryOptimizer.optimize_blog_detail_query(queryset)


def optimize_question_list(queryset):
    """优化问题列表查询的便捷函数"""
    return QueryOptimizer.optimize_question_list_query(queryset)


def optimize_question_detail(queryset):
    """优化问题详情查询的便捷函数"""
    return QueryOptimizer.optimize_question_detail_query(queryset)


def optimize_answer(queryset):
    """优化答案查询的便捷函数"""
    return QueryOptimizer.optimize_answer_query(queryset)


def optimize_comment(queryset):
    """优化评论查询的便捷函数"""
    return QueryOptimizer.optimize_comment_query(queryset)


def optimize_collection(queryset):
    """优化收藏查询的便捷函数"""
    return QueryOptimizer.optimize_collection_query(queryset)


def optimize_follow(queryset):
    """优化关注查询的便捷函数"""
    return QueryOptimizer.optimize_follow_query(queryset)


def optimize_dynamic(queryset):
    """优化动态查询的便捷函数"""
    return QueryOptimizer.optimize_dynamic_query(queryset)


def optimize_column_list(queryset):
    """优化专栏列表查询的便捷函数"""
    return QueryOptimizer.optimize_column_list_query(queryset)


def optimize_column_detail(queryset):
    """优化专栏详情查询的便捷函数"""
    return QueryOptimizer.optimize_column_detail_query(queryset)
