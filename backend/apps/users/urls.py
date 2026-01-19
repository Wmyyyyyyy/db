from django.urls import path, re_path
from .views import (
    CurrentUserView,
    AvatarUploadView,
    UserListView,
    UserPublicInfoView,
    UserBlogListView,
    UserFollowingListView,
    UserFollowersListView,
    UserColumnSubscriptionsListView,
    FollowUserView
)
from .login_log_views import LoginLogListView, MyLoginLogListView
from .views_wechat import (
    wechat_login,
    bind_account,
    unbind_wechat,
    wechat_binding_status
)

urlpatterns = [
    # User list endpoint (matches /api/v1/users/ or /api/v1/users)
    re_path(r'^$', UserListView.as_view(), name='user_list'),
    
    # Login log endpoints
    path('login-logs/', LoginLogListView.as_view(), name='login_logs'),
    path('my-login-logs/', MyLoginLogListView.as_view(), name='my_login_logs'),
    
    # Wechat login endpoints
    path('wechat/login/', wechat_login, name='wechat_login'),
    path('wechat/bind/', bind_account, name='bind_account'),
    path('wechat/unbind/', unbind_wechat, name='unbind_wechat'),
    path('wechat/status/', wechat_binding_status, name='wechat_binding_status'),
    
    # User info endpoints (matches /api/v1/users/ prefix)
    path('me/', CurrentUserView.as_view(), name='current_user'),
    path('me/avatar/', AvatarUploadView.as_view(), name='upload_avatar'),
    path('<int:user_id>/', UserPublicInfoView.as_view(), name='user_public_info'),
    path('<int:user_id>/blogs/', UserBlogListView.as_view(), name='user_blogs'),
    path('<int:user_id>/follow/', FollowUserView.as_view(), name='follow_user'),
    path('<int:user_id>/following/', UserFollowingListView.as_view(), name='user_following'),
    path('<int:user_id>/followers/', UserFollowersListView.as_view(), name='user_followers'),
    path('<int:user_id>/column-subscriptions/', UserColumnSubscriptionsListView.as_view(), name='user_column_subscriptions'),
]

