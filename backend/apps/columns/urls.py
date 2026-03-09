from django.urls import path
from .views import (
    ColumnListView,
    ColumnDetailView,
    ColumnBlogsView,
    ColumnSubscribeView,
    ColumnUnsubscribeView
)

from .system_columns_views import (
    SystemColumnListView,
    SystemColumnCreateView,
    SystemColumnUpdateView,
    SystemColumnStatsView,
    SystemColumnAnalyticsView,
    SystemColumnDashboardView
)

urlpatterns = [
    # 专栏列表和创建
    path('', ColumnListView.as_view(), name='column-list'),

    # 专栏详情、更新、删除
    path('<int:column_id>/', ColumnDetailView.as_view(), name='column-detail'),

    # 专栏文章列表
    path('<int:column_id>/blogs/', ColumnBlogsView.as_view(), name='column-blogs'),

    # 订阅和取消订阅
    path('<int:column_id>/subscribe/', ColumnSubscribeView.as_view(), name='column-subscribe'),
    path('<int:column_id>/unsubscribe/', ColumnUnsubscribeView.as_view(), name='column-unsubscribe'),

    # 系统专栏管理（管理员专属）
    path('system/', SystemColumnListView.as_view(), name='system-column-list'),
    path('system/create/', SystemColumnCreateView.as_view(), name='system-column-create'),
    path('system/<int:column_id>/', SystemColumnUpdateView.as_view(), name='system-column-update'),
    path('system/<int:column_id>/stats/', SystemColumnStatsView.as_view(), name='system-column-stats'),
    path('system/<int:column_id>/analytics/', SystemColumnAnalyticsView.as_view(), name='system-column-analytics'),
    path('system/dashboard/', SystemColumnDashboardView.as_view(), name='system-column-dashboard'),
]
