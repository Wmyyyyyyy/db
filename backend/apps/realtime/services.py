"""
实时消息推送服务

提供统一的消息推送接口，用于向 WebSocket 客户端推送实时消息。
"""

from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
import logging

logger = logging.getLogger(__name__)


class RealtimeService:
    """实时消息推送服务"""
    
    @staticmethod
    def send_notification(user_id, notification_data):
        """
        发送通知给指定用户
        
        Args:
            user_id: 用户ID
            notification_data: 通知数据字典，包含：
                - id: 通知ID
                - type: 通知类型
                - title: 通知标题
                - content: 通知内容
                - created_at: 创建时间
                - is_read: 是否已读
        
        Example:
            RealtimeService.send_notification(123, {
                'id': 456,
                'type': 'like',
                'title': '有人点赞了你的博客',
                'content': '用户 @张三 点赞了你的博客《Python教程》',
                'created_at': '2026-01-21T20:00:00Z',
                'is_read': False
            })
        """
        try:
            channel_layer = get_channel_layer()
            async_to_sync(channel_layer.group_send)(
                f"user.{user_id}",
                {
                    'type': 'notification.new',
                    'data': notification_data
                }
            )
            logger.info(f'通知已发送给用户 {user_id}: {notification_data.get("title")}')
        except Exception as e:
            logger.error(f'发送通知失败 (user_id={user_id}): {e}')
    
    @staticmethod
    def update_notification_count(user_id, unread_count):
        """
        更新用户未读通知数
        
        Args:
            user_id: 用户ID
            unread_count: 未读通知数量
        
        Example:
            RealtimeService.update_notification_count(123, 5)
        """
        try:
            channel_layer = get_channel_layer()
            async_to_sync(channel_layer.group_send)(
                f"user.{user_id}",
                {
                    'type': 'notification.count',
                    'data': {
                        'count': unread_count
                    }
                }
            )
            logger.info(f'未读数已更新 (user_id={user_id}, count={unread_count})')
        except Exception as e:
            logger.error(f'更新未读数失败 (user_id={user_id}): {e}')
    
    @staticmethod
    def update_like_count(content_type, content_id, like_count, user_data=None):
        """
        更新内容点赞数
        
        Args:
            content_type: 内容类型 (blog, dynamic, comment)
            content_id: 内容ID
            like_count: 点赞总数
            user_data: 点赞用户信息（可选），包含：
                - id: 用户ID
                - username: 用户名
                - avatar: 头像URL
        
        Example:
            RealtimeService.update_like_count(
                'blog', 
                456, 
                128,
                {'id': 789, 'username': '张三'}
            )
        """
        try:
            channel_layer = get_channel_layer()
            data = {
                'content_type': content_type,
                'content_id': content_id,
                'like_count': like_count
            }
            if user_data:
                data['user'] = user_data
            
            async_to_sync(channel_layer.group_send)(
                f"content.{content_type}.{content_id}",
                {
                    'type': 'interaction.like',
                    'data': data
                }
            )
            logger.info(f'点赞数已更新 ({content_type}:{content_id}, count={like_count})')
        except Exception as e:
            logger.error(f'更新点赞数失败 ({content_type}:{content_id}): {e}')
    
    @staticmethod
    def update_collection_count(content_type, content_id, collection_count, user_data=None):
        """
        更新内容收藏数

        Args:
            content_type: 内容类型 (blog, dynamic, column)
            content_id: 内容ID
            collection_count: 收藏总数
            user_data: 收藏用户信息（可选），包含：
                - id: 用户ID
                - username: 用户名
                - avatar: 头像URL

        Example:
            RealtimeService.update_collection_count(
                'blog',
                456,
                128,
                {'id': 789, 'username': '张三'}
            )
        """
        try:
            channel_layer = get_channel_layer()
            data = {
                'content_type': content_type,
                'content_id': content_id,
                'collection_count': collection_count
            }
            if user_data:
                data['user'] = user_data

            async_to_sync(channel_layer.group_send)(
                f"content.{content_type}.{content_id}",
                {
                    'type': 'interaction.collect',
                    'data': data
                }
            )
            logger.info(f'收藏数已更新 ({content_type}:{content_id}, count={collection_count})')
        except Exception as e:
            logger.error(f'更新收藏数失败 ({content_type}:{content_id}): {e}')

    @staticmethod
    def update_comment_count(content_type, content_id, comment_count, latest_comment=None):
        """
        更新内容评论数
        
        Args:
            content_type: 内容类型
            content_id: 内容ID
            comment_count: 评论总数
            latest_comment: 最新评论信息（可选），包含：
                - id: 评论ID
                - author: 作者名
                - content: 评论内容
                - created_at: 创建时间
        
        Example:
            RealtimeService.update_comment_count(
                'blog',
                456,
                32,
                {
                    'id': 789,
                    'author': '李四',
                    'content': '写得很好！',
                    'created_at': '2026-01-21T20:00:00Z'
                }
            )
        """
        try:
            channel_layer = get_channel_layer()
            data = {
                'content_type': content_type,
                'content_id': content_id,
                'comment_count': comment_count
            }
            if latest_comment:
                data['latest_comment'] = latest_comment
            
            async_to_sync(channel_layer.group_send)(
                f"content.{content_type}.{content_id}",
                {
                    'type': 'interaction.comment',
                    'data': data
                }
            )
            logger.info(f'评论数已更新 ({content_type}:{content_id}, count={comment_count})')
        except Exception as e:
            logger.error(f'更新评论数失败 ({content_type}:{content_id}): {e}')
    
    @staticmethod
    def update_view_count(content_type, content_id, view_count, online_users=None):
        """
        更新内容浏览量
        
        Args:
            content_type: 内容类型
            content_id: 内容ID
            view_count: 浏览总数
            online_users: 在线用户数（可选）
        
        Example:
            RealtimeService.update_view_count('blog', 456, 1520, 15)
        """
        try:
            channel_layer = get_channel_layer()
            data = {
                'content_type': content_type,
                'content_id': content_id,
                'view_count': view_count
            }
            if online_users is not None:
                data['online_users'] = online_users
            
            async_to_sync(channel_layer.group_send)(
                f"content.{content_type}.{content_id}",
                {
                    'type': 'interaction.view',
                    'data': data
                }
            )
            logger.debug(f'浏览量已更新 ({content_type}:{content_id}, count={view_count})')
        except Exception as e:
            logger.error(f'更新浏览量失败 ({content_type}:{content_id}): {e}')
    
    @staticmethod
    def broadcast_announcement(message, level='info'):
        """
        广播系统公告
        
        Args:
            message: 公告内容
            level: 公告级别 (info, warning, error)
        
        Example:
            RealtimeService.broadcast_announcement(
                '系统将于今晚22:00进行维护，预计持续1小时',
                'warning'
            )
        """
        try:
            channel_layer = get_channel_layer()
            async_to_sync(channel_layer.group_send)(
                "system.broadcast",
                {
                    'type': 'system.announcement',
                    'data': {
                        'message': message,
                        'level': level
                    }
                }
            )
            logger.info(f'系统公告已广播: {message}')
        except Exception as e:
            logger.error(f'广播系统公告失败: {e}')
    
    @staticmethod
    def send_maintenance_notice(start_time, duration, reason=''):
        """
        发送维护通知
        
        Args:
            start_time: 维护开始时间
            duration: 维护持续时间（分钟）
            reason: 维护原因（可选）
        
        Example:
            RealtimeService.send_maintenance_notice(
                '2026-01-21T22:00:00Z',
                60,
                '系统升级'
            )
        """
        try:
            channel_layer = get_channel_layer()
            async_to_sync(channel_layer.group_send)(
                "system.broadcast",
                {
                    'type': 'system.maintenance',
                    'data': {
                        'start_time': start_time,
                        'duration': duration,
                        'reason': reason
                    }
                }
            )
            logger.info(f'维护通知已发送: {start_time}, 持续{duration}分钟')
        except Exception as e:
            logger.error(f'发送维护通知失败: {e}')
    
    @staticmethod
    def send_to_user_group(user_ids, message_type, data):
        """
        向多个用户发送消息
        
        Args:
            user_ids: 用户ID列表
            message_type: 消息类型
            data: 消息数据
        
        Example:
            RealtimeService.send_to_user_group(
                [123, 456, 789],
                'notification.new',
                {'title': '群发通知', 'content': '...'}
            )
        """
        try:
            channel_layer = get_channel_layer()
            for user_id in user_ids:
                async_to_sync(channel_layer.group_send)(
                    f"user.{user_id}",
                    {
                        'type': message_type,
                        'data': data
                    }
                )
            logger.info(f'消息已发送给 {len(user_ids)} 个用户')
        except Exception as e:
            logger.error(f'群发消息失败: {e}')

    @staticmethod
    def send_moderation_alert(admin_user_ids, moderation_data):
        """
        发送审核提醒给管理员
        
        Args:
            admin_user_ids: 管理员用户ID列表
            moderation_data: 审核数据字典，包含：
                - content_type: 内容类型 (blog, comment, dynamic)
                - content_id: 内容ID
                - content_preview: 内容预览
                - user_id: 发布用户ID
                - username: 发布用户名
                - risk_level: 风险等级 (LOW, MEDIUM, HIGH, CRITICAL)
                - detected_words: 检测到的敏感词列表
                - violations: 违规项列表
                - action: 处理方式 (block, review, warn)
                - created_at: 创建时间
        
        Example:
            RealtimeService.send_moderation_alert(
                [1, 2, 3],
                {
                    'content_type': 'blog',
                    'content_id': 456,
                    'content_preview': '这是一篇包含敏感词的博客...',
                    'user_id': 789,
                    'username': 'test_user',
                    'risk_level': 'HIGH',
                    'detected_words': ['敏感词1', '敏感词2'],
                    'violations': ['包含敏感词汇'],
                    'action': 'review',
                    'created_at': '2026-01-21T20:00:00Z'
                }
            )
        """
        try:
            channel_layer = get_channel_layer()
            
            notification_data = {
                'type': 'moderation',
                'title': f"内容审核提醒 - {moderation_data.get('content_type', '未知类型')}",
                'content': moderation_data.get('content_preview', '')[:100],
                'risk_level': moderation_data.get('risk_level', 'LOW'),
                'detected_words': moderation_data.get('detected_words', []),
                'violations': moderation_data.get('violations', []),
                'user_id': moderation_data.get('user_id'),
                'username': moderation_data.get('username'),
                'content_type': moderation_data.get('content_type'),
                'content_id': moderation_data.get('content_id'),
                'action': moderation_data.get('action'),
                'created_at': moderation_data.get('created_at'),
                'is_read': False
            }
            
            for admin_id in admin_user_ids:
                async_to_sync(channel_layer.group_send)(
                    f"user.{admin_id}",
                    {
                        'type': 'admin.moderation_alert',
                        'data': notification_data
                    }
                )
            
            logger.info(f'审核提醒已发送给 {len(admin_user_ids)} 位管理员')
        except Exception as e:
            logger.error(f'发送审核提醒失败: {e}')

    @staticmethod
    def broadcast_to_admins(message_type, data):
        """
        向所有管理员广播消息
        
        Args:
            message_type: 消息类型
            data: 消息数据
        
        Example:
            RealtimeService.broadcast_to_admins(
                'admin.moderation_alert',
                {'message': '有新内容需要审核'}
            )
        """
        try:
            channel_layer = get_channel_layer()
            async_to_sync(channel_layer.group_send)(
                "admin.monitoring",
                {
                    'type': message_type,
                    'data': data
                }
            )
            logger.info(f'已向管理员频道广播消息: {message_type}')
        except Exception as e:
            logger.error(f'广播消息到管理员频道失败: {e}')
