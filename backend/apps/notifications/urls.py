from django.urls import path
from . import views

urlpatterns = [
    path('', views.notification_list, name='notification-list'),
    path('unread-count/', views.unread_count, name='notification-unread-count'),
    path('summary/', views.notification_summary, name='notification-summary'),
    path('aggregated/', views.notification_aggregated, name='notification-aggregated'),
    path('<int:notification_id>/read/', views.mark_as_read, name='notification-mark-read'),
    path('read-all/', views.mark_all_as_read, name='notification-mark-all-read'),
    path('<int:notification_id>/', views.delete_notification, name='notification-delete'),
    path('clear-read/', views.clear_read_notifications, name='notification-clear-read'),
]
