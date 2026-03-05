from django.urls import path
from .views import (
    CollectionListCreateView,
    CollectionDetailView,
    FollowListCreateView,
    FollowDetailView,
    SubscriptionListCreateView,
    SubscriptionDetailView,
    SubscriptionDeleteView,
    LikeCreateView,
    LikeDeleteView,
    LikeStatusView,
    BatchInteractionView,
    BlacklistListView,
    BlacklistDetailView,
)

urlpatterns = [
    # 收藏相关
    path('collections/', CollectionListCreateView.as_view(), name='collection-list-create'),
    path('collections/<int:collection_id>/', CollectionDetailView.as_view(), name='collection-detail'),

    # 关注相关
    path('follows/', FollowListCreateView.as_view(), name='follow-list-create'),
    path('follows/<int:follow_id>/', FollowDetailView.as_view(), name='follow-detail'),

    # 订阅相关
    path('subscriptions/', SubscriptionListCreateView.as_view(), name='subscription-list-create'),
    path('subscriptions/delete/', SubscriptionDeleteView.as_view(), name='subscription-delete'),
    path('subscriptions/<int:subscription_id>/', SubscriptionDetailView.as_view(), name='subscription-detail'),

    # 点赞相关
    path('likes/', LikeCreateView.as_view(), name='like-create'),
    path('likes/delete/', LikeDeleteView.as_view(), name='like-delete'),
    path('likes/status/', LikeStatusView.as_view(), name='like-status'),

    # 批量操作
    path('batch/', BatchInteractionView.as_view(), name='batch-interaction'),

    # 黑名单相关
    path('blacklists/', BlacklistListView.as_view(), name='blacklist-list'),
    path('blacklists/<int:blacklist_id>/', BlacklistDetailView.as_view(), name='blacklist-detail'),
]
