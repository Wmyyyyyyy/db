from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from django.shortcuts import get_object_or_404
from apps.common.response_utils import APIResponse
from apps.common.pagination import StandardPagination
from .models import Notification
from .serializers import NotificationSerializer


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def notification_list(request):
    """获取通知列表"""
    # 筛选条件
    queryset = Notification.objects.filter(recipient=request.user)
    
    # 状态筛选
    status = request.GET.get('status')
    if status:
        queryset = queryset.filter(status=status)
    
    # 类型筛选
    notification_type = request.GET.get('type')
    if notification_type:
        queryset = queryset.filter(notification_type=notification_type)
    
    # 分页
    paginator = StandardPagination()
    page = paginator.paginate_queryset(queryset, request)
    serializer = NotificationSerializer(page, many=True)
    
    # 获取未读数量
    unread_count = Notification.objects.filter(
        recipient=request.user,
        status='unread'
    ).count()
    
    # 自定义响应，添加未读数量
    response_data = {
        'items': serializer.data,
        'total': paginator.page.paginator.count,
        'page': paginator.page.number,
        'page_size': paginator.get_page_size(request),
        'total_pages': paginator.page.paginator.num_pages,
        'unread_count': unread_count
    }
    
    return APIResponse.success(data=response_data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def unread_count(request):
    """获取未读通知数量"""
    count = Notification.objects.filter(
        recipient=request.user,
        status='unread'
    ).count()
    
    return APIResponse.success(data={'count': count})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_as_read(request, notification_id):
    """标记通知为已读"""
    notification = get_object_or_404(
        Notification,
        id=notification_id,
        recipient=request.user
    )
    
    if notification.status == 'unread':
        notification.status = 'read'
        notification.read_at = timezone.now()
        notification.save()
    
    return APIResponse.success(
        data=NotificationSerializer(notification).data,
        message='已标记为已读'
    )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_all_as_read(request):
    """全部标记为已读"""
    updated_count = Notification.objects.filter(
        recipient=request.user,
        status='unread'
    ).update(
        status='read',
        read_at=timezone.now()
    )
    
    return APIResponse.success(
        data={'updated_count': updated_count},
        message=f'已标记{updated_count}条通知为已读'
    )


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_notification(request, notification_id):
    """删除通知"""
    notification = get_object_or_404(
        Notification,
        id=notification_id,
        recipient=request.user
    )
    
    notification.delete()
    
    return APIResponse.success(
        data={'success': True, 'affected_id': notification_id},
        message='删除成功'
    )


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def clear_all_notifications(request):
    """清空所有通知"""
    deleted_count, _ = Notification.objects.filter(
        recipient=request.user
    ).delete()
    
    return APIResponse.success(
        data={'deleted_count': deleted_count},
        message=f'已清空{deleted_count}条通知'
    )



@api_view(['GET'])
@permission_classes([IsAuthenticated])
def notification_summary(request):
    """获取通知摘要（聚合统计）"""
    from django.db.models import Count, Q
    from datetime import timedelta
    
    # 获取各类型未读通知数量
    type_counts = Notification.objects.filter(
        recipient=request.user,
        status='unread'
    ).values('notification_type').annotate(
        count=Count('id')
    )
    
    # 转换为字典
    type_summary = {item['notification_type']: item['count'] for item in type_counts}
    
    # 获取总未读数
    total_unread = sum(type_summary.values())
    
    # 获取最近7天的通知数量
    seven_days_ago = timezone.now() - timedelta(days=7)
    recent_count = Notification.objects.filter(
        recipient=request.user,
        created_at__gte=seven_days_ago
    ).count()
    
    # 获取最近的5条未读通知
    recent_notifications = Notification.objects.filter(
        recipient=request.user,
        status='unread'
    ).order_by('-created_at')[:5]
    
    return APIResponse.success(data={
        'total_unread': total_unread,
        'type_summary': type_summary,
        'recent_count': recent_count,
        'recent_notifications': NotificationSerializer(recent_notifications, many=True).data
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def notification_aggregated(request):
    """获取聚合通知列表（按类型和时间聚合）"""
    from django.db.models import Count
    from datetime import timedelta
    
    # 获取时间范围
    days = int(request.GET.get('days', 7))
    start_date = timezone.now() - timedelta(days=days)
    
    # 按类型和日期聚合
    aggregated = Notification.objects.filter(
        recipient=request.user,
        created_at__gte=start_date
    ).extra(
        select={'date': 'DATE(created_at)'}
    ).values(
        'date', 'notification_type'
    ).annotate(
        count=Count('id'),
        unread_count=Count('id', filter=Q(status='unread'))
    ).order_by('-date', 'notification_type')
    
    # 按日期分组
    result = {}
    for item in aggregated:
        date = str(item['date'])
        if date not in result:
            result[date] = {
                'date': date,
                'total': 0,
                'unread': 0,
                'types': {}
            }
        
        result[date]['total'] += item['count']
        result[date]['unread'] += item['unread_count']
        result[date]['types'][item['notification_type']] = {
            'count': item['count'],
            'unread': item['unread_count']
        }
    
    # 转换为列表
    aggregated_list = list(result.values())
    
    return APIResponse.success(data={
        'items': aggregated_list,
        'total': len(aggregated_list)
    })


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_notification(request, notification_id):
    """删除通知"""
    notification = get_object_or_404(
        Notification,
        id=notification_id,
        recipient=request.user
    )
    
    notification.delete()
    
    return APIResponse.success(message='通知已删除')


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def clear_read_notifications(request):
    """清空已读通知"""
    deleted_count, _ = Notification.objects.filter(
        recipient=request.user,
        status='read'
    ).delete()
    
    return APIResponse.success(
        data={'deleted_count': deleted_count},
        message=f'已清空{deleted_count}条已读通知'
    )
