from django.urls import path
from .views import (
    CollectionListCreateView,
    CollectionDetailView,
    FollowListCreateView,
    FollowDetailView,
    LikeCreateView,
    LikeDeleteView,
    LikeStatusView,
)

urlpatterns = [
    # 收藏相关
    path('collections/', CollectionListCreateView.as_view(), name='collection-list-create'),
    path('collections/<int:collection_id>/', CollectionDetailView.as_view(), name='collection-detail'),
    
    # 关注相关
    path('follows/', FollowListCreateView.as_view(), name='follow-list-create'),
    path('follows/<int:follow_id>/', FollowDetailView.as_view(), name='follow-detail'),
    
    # 点赞相关
    path('likes/', LikeCreateView.as_view(), name='like-create'),
    path('likes/delete/', LikeDeleteView.as_view(), name='like-delete'),
    path('likes/status/', LikeStatusView.as_view(), name='like-status'),
]
