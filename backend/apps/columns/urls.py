from django.urls import path
from .views import (
    ColumnListView,
    ColumnCreateView,
    ColumnDetailView,
    ColumnBlogsView,
    ColumnSubscribeView,
    ColumnUnsubscribeView
)

urlpatterns = [
    # 专栏列表和创建
    path('', ColumnListView.as_view(), name='column-list'),
    path('create/', ColumnCreateView.as_view(), name='column-create'),
    
    # 专栏详情、更新、删除
    path('<int:column_id>/', ColumnDetailView.as_view(), name='column-detail'),
    
    # 专栏文章列表
    path('<int:column_id>/blogs/', ColumnBlogsView.as_view(), name='column-blogs'),
    
    # 订阅和取消订阅
    path('<int:column_id>/subscribe/', ColumnSubscribeView.as_view(), name='column-subscribe'),
    path('<int:column_id>/unsubscribe/', ColumnUnsubscribeView.as_view(), name='column-unsubscribe'),
]
