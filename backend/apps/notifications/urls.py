from django.urls import path
from . import views

urlpatterns = [
    path('', views.notification_list, name='notification-list'),
    path('unread-count/', views.unread_count, name='notification-unread-count'),
    path('summary/', views.notification_summary, name='notification-summary'),
    path('aggregated/', views.notification_aggregated, name='notification-aggregated'),
    path('batch-mark-read/', views.batch_mark_read, name='notification-batch-mark-read'),
    path('batch-delete/', views.batch_delete, name='notification-batch-delete'),
    path('<int:notification_id>/mark-as-read/', views.mark_as_read, name='notification-mark-read'),
    path('mark-all-as-read/', views.mark_all_as_read, name='notification-mark-all-read'),
    path('<int:notification_id>/', views.delete_notification, name='notification-delete'),
    path('clear-all/', views.clear_all_notifications, name='notification-clear-all'),
    path('clear-read/', views.clear_read_notifications, name='notification-clear-read'),
]
