"""
Celery 任务模块
处理异步备份任务
"""
import logging
from celery import shared_task
from django.utils import timezone
from apps.admin_panel.models import Backup
from apps.admin_panel.services.backup_service import backup_service

logger = logging.getLogger(__name__)


def execute_backup_sync(backup_id):
    """
    同步执行备份任务（用于降级方案）
    
    Args:
        backup_id: 备份记录ID
    """
    try:
        backup = Backup.objects.get(id=backup_id)
        backup.status = 'running'
        backup.save()
        
        logger.info(f'Starting sync backup: {backup_id}, type: {backup.backup_type}')
        
        if backup.backup_type == 'full':
            result = backup_service.create_full_backup(backup.file_name, backup.description)
        elif backup.backup_type == 'database':
            result = backup_service.create_database_backup(backup.file_name, backup.description)
        elif backup.backup_type == 'media':
            result = backup_service.create_media_backup(backup.file_name, backup.description)
        else:
            raise ValueError(f'Invalid backup type: {backup.backup_type}')
        
        backup.file_path = result['file_path']
        backup.file_size = result['file_size']
        backup.checksum = result['checksum']
        backup.status = 'completed'
        backup.completed_at = timezone.now()
        backup.save()
        
        logger.info(f'Sync backup completed: {backup_id}')
        return {'success': True, 'backup_id': backup_id}
        
    except Backup.DoesNotExist:
        logger.error(f'Backup record not found: {backup_id}')
        raise
    except Exception as e:
        logger.error(f'Sync backup failed: {backup_id}, error: {e}', exc_info=True)
        
        try:
            backup = Backup.objects.get(id=backup_id)
            backup.status = 'failed'
            backup.error_message = str(e)
            backup.save()
        except Backup.DoesNotExist:
            pass
        
        raise


@shared_task(bind=True, max_retries=2, time_limit=3600, soft_time_limit=3300)
def create_backup_task(self, backup_id):
    """
    创建备份的异步任务
    
    Args:
        backup_id: 备份记录ID
    """
    try:
        backup = Backup.objects.get(id=backup_id)
        backup.status = 'running'
        backup.save()
        
        logger.info(f'Starting backup task: {backup_id}, type: {backup.backup_type}')
        
        if backup.backup_type == 'full':
            result = backup_service.create_full_backup(backup.file_name, backup.description)
        elif backup.backup_type == 'database':
            result = backup_service.create_database_backup(backup.file_name, backup.description)
        elif backup.backup_type == 'media':
            result = backup_service.create_media_backup(backup.file_name, backup.description)
        else:
            raise ValueError(f'Invalid backup type: {backup.backup_type}')
        
        backup.file_path = result['file_path']
        backup.file_size = result['file_size']
        backup.checksum = result['checksum']
        backup.status = 'completed'
        backup.completed_at = timezone.now()
        backup.save()
        
        logger.info(f'Backup task completed: {backup_id}')
        return {'success': True, 'backup_id': backup_id}
        
    except Backup.DoesNotExist:
        logger.error(f'Backup record not found: {backup_id}')
        raise
    except Exception as e:
        logger.error(f'Backup task failed: {backup_id}, error: {e}', exc_info=True)
        
        try:
            backup = Backup.objects.get(id=backup_id)
            backup.status = 'failed'
            backup.error_message = str(e)
            backup.save()
        except Backup.DoesNotExist:
            pass
        
        raise self.retry(exc=e, countdown=120)


@shared_task
def cleanup_stuck_backups_task():
    """
    清理卡住的备份任务
    
    将长时间处于 pending 或 running 状态的备份标记为失败
    """
    try:
        from datetime import timedelta
        
        logger.info('Starting cleanup stuck backups task')
        
        now = timezone.now()
        
        pending_cutoff = now - timedelta(hours=1)
        stuck_pending = Backup.objects.filter(
            status='pending',
            created_at__lt=pending_cutoff
        )
        
        pending_count = stuck_pending.update(
            status='failed',
            error_message='任务超时：备份任务超过1小时仍处于待处理状态'
        )
        
        running_cutoff = now - timedelta(hours=2)
        stuck_running = Backup.objects.filter(
            status='running',
            created_at__lt=running_cutoff
        )
        
        running_count = stuck_running.update(
            status='failed',
            error_message='任务超时：备份任务超过2小时仍在运行'
        )
        
        logger.info(f'Cleanup stuck backups completed: pending={pending_count}, running={running_count}')
        return {
            'success': True,
            'pending_cleaned': pending_count,
            'running_cleaned': running_count
        }
    except Exception as e:
        logger.error(f'Cleanup stuck backups task failed: {e}', exc_info=True)
        raise


@shared_task
def cleanup_old_backups_task(retention_days=30):
    """
    清理过期备份的定时任务
    
    Args:
        retention_days: 保留天数
    """
    try:
        logger.info(f'Starting cleanup old backups task, retention days: {retention_days}')
        deleted_count = backup_service.cleanup_old_backups(retention_days)
        logger.info(f'Cleanup task completed, deleted {deleted_count} backups')
        return {'success': True, 'deleted_count': deleted_count}
    except Exception as e:
        logger.error(f'Cleanup task failed: {e}', exc_info=True)
        raise


@shared_task
def collect_sensitive_word_statistics_task(target_date=None):
    """
    收集敏感词统计数据的定时任务

    Args:
        target_date: 目标日期（字符串格式 YYYY-MM-DD），默认为昨天
    """
    try:
        from datetime import date, datetime
        from apps.common.sensitive_word_utils import collect_statistics

        if target_date:
            if isinstance(target_date, str):
                target_date = datetime.strptime(target_date, '%Y-%m-%d').date()
        else:
            target_date = date.today()

        logger.info(f'Starting sensitive word statistics collection for {target_date}')
        result = collect_statistics(target_date)
        logger.info(f'Statistics collection completed: {result}')
        return result
    except Exception as e:
        logger.error(f'Statistics collection task failed: {e}', exc_info=True)
        raise


@shared_task
def update_sensitive_word_weights_task():
    """
    更新敏感词权重的定时任务

    根据申诉通过率和误判率自动调整敏感词风险等级
    """
    try:
        from apps.common.sensitive_word_utils import update_sensitive_word_weights

        logger.info('Starting sensitive word weights update')
        result = update_sensitive_word_weights()
        logger.info(f'Weights update completed: {result}')
        return result
    except Exception as e:
        logger.error(f'Weights update task failed: {e}', exc_info=True)
        raise


@shared_task
def cleanup_old_ai_verification_cache_task(days=7):
    """
    清理过期的AI验证缓存

    Args:
        days: 保留天数，默认7天
    """
    try:
        from datetime import timedelta
        from apps.admin_panel.models import AIVerificationCache

        logger.info(f'Starting AI verification cache cleanup, retention days: {days}')
        cutoff_date = timezone.now() - timedelta(days=days)
        deleted_count, _ = AIVerificationCache.objects.filter(created_at__lt=cutoff_date).delete()
        logger.info(f'AI verification cache cleanup completed, deleted {deleted_count} records')
        return {'success': True, 'deleted_count': deleted_count}
    except Exception as e:
        logger.error(f'AI verification cache cleanup task failed: {e}', exc_info=True)
        raise


@shared_task
def send_appeal_reminder_task():
    """
    发送申诉处理提醒

    提醒管理员处理待处理的申诉
    """
    try:
        from apps.admin_panel.models import SensitiveWordAppeal
        from apps.notifications.utils import create_system_notification
        from apps.users.models import User

        pending_count = SensitiveWordAppeal.objects.filter(status='pending').count()

        if pending_count > 0:
            admin_users = User.objects.filter(role='admin', status='active')
            for admin in admin_users:
                create_system_notification(
                    recipient=admin,
                    title='申诉处理提醒',
                    content=f'当前有 {pending_count} 条待处理的申诉，请及时处理。',
                    link='/admin/appeals/pending/'
                )

        logger.info(f'Appeal reminder sent, pending count: {pending_count}')
        return {'success': True, 'pending_count': pending_count}
    except Exception as e:
        logger.error(f'Appeal reminder task failed: {e}', exc_info=True)
        raise
