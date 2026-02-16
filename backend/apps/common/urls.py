"""
公共模块URL配置
"""

from django.urls import path
from . import views
from . import views_feed

app_name = 'common'

urlpatterns = [
    # 首页信息流
    path('home/feed/', views_feed.home_feed, name='home_feed'),
    
    # 公告接口（公开）
    path('announcements/', views.get_announcements, name='announcements'),
    
    # 统计接口（公开）
    path('statistics/overview/', views.get_statistics_overview, name='statistics_overview'),
    
    # 标签接口（公开）
    path('tags/', views.get_tag_list, name='tag_list'),
    path('tags/<int:tag_id>/', views.get_tag_detail, name='tag_detail'),
    
    # 搜索接口（公开）
    path('search/', views.search_global, name='search_global'),
    path('search/hot-keywords/', views.get_hot_keywords, name='hot_keywords'),
    path('search/suggestions/', views.get_search_suggestions, name='search_suggestions'),
    path('search/history/', views.get_search_history, name='search_history'),
    path('search/history/clear/', views.clear_search_history, name='clear_search_history'),
    
    # 图片压缩相关API
    path('images/upload/', views.upload_and_compress_image, name='upload_compress_image'),
    path('images/', views.get_compressed_images, name='compressed_images'),
    path('images/<uuid:image_id>/', views.get_compressed_image_detail, name='compressed_image_detail'),
    path('images/<uuid:image_id>/delete/', views.delete_compressed_image, name='delete_compressed_image'),
    path('images/batch-compress/', views.batch_compress_images, name='batch_compress_images'),
    
    # 压缩设置
    path('compression-settings/', views.get_compression_settings, name='compression_settings'),
    
    # 统计信息
    path('images/statistics/', views.get_image_statistics, name='image_statistics'),
]