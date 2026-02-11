"""
WebSocket 路由配置

定义 WebSocket URL 模式和对应的 Consumer。
"""

from django.urls import path
from . import consumers

websocket_urlpatterns = [
    # 用户通知频道
    # ws://localhost:8000/ws/notifications/?token=<JWT_TOKEN>
    path('ws/notifications/', consumers.NotificationConsumer.as_asgi()),
    
    # 内容互动频道
    # ws://localhost:8000/ws/content/<content_type>/<content_id>/?token=<JWT_TOKEN>
    # 示例: ws://localhost:8000/ws/content/blog/123/?token=<JWT_TOKEN>
    path('ws/content/<str:content_type>/<int:content_id>/', consumers.ContentConsumer.as_asgi()),
    
    # 管理员监控频道
    # ws://localhost:8000/ws/admin/monitoring/?token=<JWT_TOKEN>
    path('ws/admin/monitoring/', consumers.AdminMonitoringConsumer.as_asgi()),
]
