from django.urls import path
from .views import BlogListCreateView, BlogDetailView, BlogPublishView

urlpatterns = [
    # 博客列表和创建
    path('', BlogListCreateView.as_view(), name='blog-list-create'),
    
    # 博客详情、更新、删除
    path('<int:blog_id>/', BlogDetailView.as_view(), name='blog-detail'),
    
    # 博客发布
    path('<int:blog_id>/publish/', BlogPublishView.as_view(), name='blog-publish'),
]
