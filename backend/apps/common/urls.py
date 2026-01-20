from django.urls import path
from . import views
from .upload_views import ImageUploadView, AvatarUploadView
from .views_feed import home_feed

urlpatterns = [
    # 健康检查接口
    path('health/', views.health_check, name='health_check'),
    
    # 首页信息流接口
    path('home/feed/', home_feed, name='home_feed'),
    
    # 搜索接口
    path('search/', views.search_global, name='search_global'),
    path('search/suggestions/', views.search_suggestions, name='search_suggestions'),
    path('search/hot-keywords/', views.hot_keywords, name='hot_keywords'),
    path('search/history/', views.search_history, name='search_history'),
    path('search/history/<int:history_id>/', views.delete_search_history, name='delete_search_history'),
    path('search/history/clear/', views.clear_search_history, name='clear_search_history'),
    
    # 标签接口
    path('tags/', views.tag_list, name='tag_list'),
    path('tags/<int:tag_id>/', views.tag_detail, name='tag_detail'),
    
    # 热门内容接口（带缓存）
    path('hot-blogs/', views.get_hot_blogs, name='hot_blogs'),
    path('hot-tags/', views.get_hot_tags, name='hot_tags'),
    path('recommended-columns/', views.get_recommended_columns, name='recommended_columns'),
    
    # 文件上传接口
    path('upload/image/', ImageUploadView.as_view(), name='upload_image'),
    path('upload/avatar/', AvatarUploadView.as_view(), name='upload_avatar'),
    
    # 公告接口
    path('announcements/', views.public_announcements, name='public_announcements'),
    
    # 统计接口
    path('statistics/overview/', views.get_statistics_overview, name='statistics_overview'),
]
