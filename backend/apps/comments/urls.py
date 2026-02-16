from django.urls import path
from .views import CommentCreateListView, CommentDeleteView, CommentLikeView

urlpatterns = [
    path('', CommentCreateListView.as_view(), name='comment-create-list'),  # POST /api/v1/comments (create), GET /api/v1/comments (list)
    path('<int:comment_id>/', CommentDeleteView.as_view(), name='comment-delete'),  # DELETE /api/v1/comments/{comment_id}
    path('<int:comment_id>/like/', CommentLikeView.as_view(), name='comment-like'),  # POST /api/v1/comments/{comment_id}/like/
]
