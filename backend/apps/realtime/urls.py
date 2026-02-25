"""
Realtime application URL configuration.
"""

from django.urls import path
from . import views

app_name = 'realtime'

urlpatterns = [
    # 监控概览
    path('monitoring/overview/', views.monitoring_overview, name='monitoring-overview'),
    path('monitoring/snapshot/', views.monitoring_snapshot, name='monitoring-snapshot'),
    
    # Redis 监控接口
    path('redis/health/', views.redis_health_check, name='redis-health'),
    path('redis/stats/', views.redis_stats, name='redis-stats'),
    path('redis/monitoring/', views.redis_monitoring, name='redis-monitoring'),
    path('redis/clear/', views.clear_cache, name='clear-cache'),
    
    # WebSocket 监控接口
    path('websocket/monitoring/', views.websocket_monitoring, name='websocket-monitoring'),
    path('websocket/reset-stats/', views.reset_websocket_stats, name='websocket-reset-stats'),
]
