from django.urls import path
from . import views

urlpatterns = [
    path('info/<str:content_type>/<int:content_id>/', views.get_share_info, name='share-info'),
    path('record/', views.record_share, name='share-record'),
    path('my-records/', views.my_share_records, name='my-share-records'),
    path('qrcode/<str:content_type>/<int:content_id>/', views.generate_share_qrcode_view, name='share-qrcode'),
    path('qrcode/simple/', views.generate_simple_qrcode_view, name='simple-qrcode'),
]
