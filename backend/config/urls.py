"""
URL configuration for community blog system
"""

from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import JsonResponse

# 导入各个应用的URL配置
from apps.users.views import RegisterView, LoginView, LogoutView, RefreshTokenView
from apps.users.email_verification import SendEmailVerificationCodeView
from apps.users.password_reset import ResetPasswordView, ChangePasswordView
from apps.admin_panel import urls as admin_urls


def health_check(request):
    """健康检查端点"""
    return JsonResponse({
        'status': 'healthy',
        'service': 'backend',
        'version': '1.0.0'
    })


urlpatterns = [
    # 健康检查端点
    path('health/', health_check, name='health_check'),

    # API v1 - 认证相关（独立的认证端点）
    path('api/v1/auth/register/', RegisterView.as_view(), name='register'),
    path('api/v1/auth/login/', LoginView.as_view(), name='login'),
    path('api/v1/auth/logout/', LogoutView.as_view(), name='logout'),
    path('api/v1/auth/refresh/', RefreshTokenView.as_view(), name='refresh_token'),
    path('api/v1/auth/send-verification-code/',
         SendEmailVerificationCodeView.as_view(), name='send_verification_code'),
    path('api/v1/auth/reset-password/',
         ResetPasswordView.as_view(), name='reset_password'),
    path('api/v1/auth/change-password/',
         ChangePasswordView.as_view(), name='change_password'),

    # API v1 - 资源相关
    path('api/v1/users/', include('apps.users.urls')),
    path('api/v1/blogs/', include('apps.blogs.urls')),
    path('api/v1/columns/', include('apps.columns.urls')),
    path('api/v1/comments/', include('apps.comments.urls')),
    path('api/v1/interactions/', include('apps.interactions.urls')),
    path('api/v1/dynamics/', include('apps.dynamics.urls')),
    path('api/v1/', include('apps.common.urls')),
    path('api/v1/', include(admin_urls.user_urlpatterns)),  # 用户举报接口
    path('api/v1/notifications/', include('apps.notifications.urls')),
    path('api/v1/share/', include('apps.share.urls')),
    path('api/v1/realtime/', include('apps.realtime.urls')),

    # API v1 - 管理员相关
    path('api/v1/admin/', include('apps.admin_panel.urls')),
]

# Serve media files in development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL,
                          document_root=settings.MEDIA_ROOT)
