"""
Celery configuration for community blog system.
"""

import os
from pathlib import Path
from celery import Celery
from celery.schedules import crontab

# Load .env files so Celery worker/beat shares the same config as Django.
try:
    from dotenv import load_dotenv
    base_dir = Path(__file__).resolve().parent.parent
    load_dotenv(base_dir / '.env')
    load_dotenv(base_dir / '.env.local', override=True)
except ImportError:
    pass

# Set the default Django settings module for the 'celery' program.
# 智能判断：
# 1. 优先从环境变量 DJANGO_SETTINGS_MODULE 读取
# 2. 否则检查是否有 .env.local 文件（开发环境标志）
# 3. 默认使用生产环境配置（方便部署）
env_file = base_dir / '.env.local'
if env_file.exists():
    default_settings = 'config.settings.development'
else:
    default_settings = 'config.settings.production'

os.environ.setdefault('DJANGO_SETTINGS_MODULE', default_settings)

app = Celery('config')

# Using a string here means the worker doesn't have to serialize
# the configuration object to child processes.
# - namespace='CELERY' means all celery-related configuration keys
#   should have a `CELERY_` prefix.
app.config_from_object('django.conf:settings', namespace='CELERY')

# Load task modules from all registered Django apps.
app.autodiscover_tasks()

# Celery Beat定时任务配置
app.conf.beat_schedule = {
    # 同步点赞数到数据库 - 每5分钟执行一次
    'sync-like-counts-every-5-minutes': {
        'task': 'apps.realtime.tasks.sync_like_counts_to_db',
        'schedule': 300.0,  # 300秒 = 5分钟
        'options': {
            'expires': 240.0,  # 任务过期时间4分钟（避免堆积）
        }
    },
    
    # 清理过期缓存 - 每小时执行一次
    'cleanup-expired-cache-hourly': {
        'task': 'apps.realtime.tasks.cleanup_expired_cache',
        'schedule': crontab(minute=0),  # 每小时的0分执行
    },
    
    # 验证缓存一致性 - 每天凌晨3点执行
    'verify-cache-consistency-daily': {
        'task': 'apps.realtime.tasks.verify_cache_consistency',
        'schedule': crontab(hour=3, minute=0),  # 每天凌晨3点
    },
    
    # 更新缓存统计 - 每10分钟执行一次
    'update-cache-stats-every-10-minutes': {
        'task': 'apps.realtime.tasks.update_cache_stats',
        'schedule': 600.0,  # 600秒 = 10分钟
    },
    
    # 清理卡住的备份任务 - 每30分钟执行一次
    'cleanup-stuck-backups-every-30-minutes': {
        'task': 'apps.admin_panel.tasks.cleanup_stuck_backups_task',
        'schedule': 1800.0,  # 1800秒 = 30分钟
    },
    
    # 清理过期备份 - 每天凌晨2点执行
    'cleanup-old-backups-daily': {
        'task': 'apps.admin_panel.tasks.cleanup_old_backups_task',
        'schedule': crontab(hour=2, minute=0),  # 每天凌晨2点
    },
}

# Celery Beat配置
app.conf.timezone = 'Asia/Shanghai'
app.conf.enable_utc = False


@app.task(bind=True, ignore_result=True)
def debug_task(self):
    """Debug task for testing Celery"""
    print(f'Request: {self.request!r}')
