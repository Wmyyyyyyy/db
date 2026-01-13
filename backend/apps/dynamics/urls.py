from django.urls import path
from . import views

urlpatterns = [
    # 动态流
    path('feed/', views.get_dynamic_feed, name='dynamic-feed'),
    
    # 用户动态
    path('user/<int:user_id>/', views.get_user_dynamics, name='user-dynamics'),
    
    # 动态详情
    path('<int:dynamic_id>/', views.get_dynamic_detail, name='dynamic-detail'),
    
    # 创建状态动态
    path('status/', views.create_status_dynamic, name='create-status'),
    
    # 删除动态
    path('<int:dynamic_id>/delete/', views.delete_dynamic, name='delete-dynamic'),
    
    # 点赞动态
    path('<int:dynamic_id>/like/', views.like_dynamic, name='like-dynamic'),
    
    # 评论动态
    path('<int:dynamic_id>/comment/', views.comment_dynamic, name='comment-dynamic'),
    path('<int:dynamic_id>/comments/', views.get_dynamic_comments, name='dynamic-comments'),
    
    # 删除评论
    path('comments/<int:comment_id>/delete/', views.delete_dynamic_comment, name='delete-comment'),
]
