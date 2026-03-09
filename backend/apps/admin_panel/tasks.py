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


@shared_task(bind=True, max_retries=3)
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
        
        raise self.retry(exc=e, countdown=60)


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
