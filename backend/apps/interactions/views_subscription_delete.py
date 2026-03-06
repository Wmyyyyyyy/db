
class SubscriptionDeleteView(SubscriptionBaseView):
    """通过内容取消订阅视图"""
    permission_classes = [IsAuthenticated]
    
    def delete(self, request):
        """取消订阅"""
        content_type = request.query_params.get('content_type')
        content_id = request.query_params.get('content_id')
        
        if not content_type or not content_id:
            return Response({
                'code': 400,
                'message': '缺少必需参数'
            }, status=status.HTTP_400_BAD_REQUEST)
            
        if content_type != 'column':
             return Response({
                'code': 400,
                'message': '目前仅支持取消专栏订阅'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            content_id = int(content_id)
        except ValueError:
            return Response({
                'code': 400,
                'message': 'content_id必须是整数'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 查找订阅记录
        subscription = ColumnSubscription.objects.filter(
            user=request.user,
            column_id=content_id
        ).first()
        
        if not subscription:
             return Response({
                'code': 404,
                'message': '未找到订阅记录'
            }, status=status.HTTP_404_NOT_FOUND)
            
        # 调用 SubscriptionDetailView 的逻辑或重复逻辑
        # 为了简单，这里重复逻辑（或者提取到 BaseInteractionView 但 SubscriptionBaseView 的 delete_interaction 需要适配）
        
        try:
            with transaction.atomic():
                column_id = subscription.column.id
                subscription.delete()
                
                # 更新计数
                from apps.columns.models import Column
                Column.objects.filter(id=column_id).update(
                    subscriber_count=models.F('subscriber_count') - 1
                )
                
                # 实时推送
                current_count = 0
                obj = Column.objects.filter(id=column_id).only('subscriber_count').first()
                if obj:
                    current_count = obj.subscriber_count
                
                try:
                    from apps.realtime.services import RealtimeService
                    RealtimeService.update_subscribe_count(
                        content_type='column',
                        content_id=column_id,
                        subscribe_count=current_count,
                        user_data=None 
                    )
                except Exception as e:
                    print(f'实时推送失败: {e}')

            return Response({
                'code': 200,
                'message': '取消订阅成功'
            })
        except Exception as e:
            return APIResponse.error(message=str(e))
