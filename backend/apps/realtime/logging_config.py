"""
Redis和WebSocket日志配置

提供统一的日志配置，包括：
- 缓存操作日志
- WebSocket连接日志
- 错误日志
- 性能日志
"""

import logging
import os
from django.conf import settings

# 日志目录
LOG_DIR = os.path.join(settings.BASE_DIR, 'logs')
os.makedirs(LOG_DIR, exist_ok=True)

# 日志配置
LOGGING_CONFIG = {
    'version': 1,
    'disable_existing_loggers': False,
    
    'formatters': {
        'verbose': {
            'format': '[{levelname}] {asctime} {name} {module} {funcName} - {message}',
            'style': '{',
            'datefmt': '%Y-%m-%d %H:%M:%S',
        },
        'simple': {
            'format': '[{levelname}] {asctime} - {message}',
            'style': '{',
            'datefmt': '%Y-%m-%d %H:%M:%S',
        },
        'json': {
            '()': 'pythonjsonlogger.jsonlogger.JsonFormatter',
            'format': '%(asctime)s %(name)s %(levelname)s %(message)s',
        },
    },
    
    'filters': {
        'require_debug_false': {
            '()': 'django.utils.log.RequireDebugFalse',
        },
        'require_debug_true': {
            '()': 'django.utils.log.RequireDebugTrue',
        },
    },
    
    'handlers': {
        # 控制台输出
        'console': {
            'level': 'INFO',
            'class': 'logging.StreamHandler',
            'formatter': 'simple',
        },
        
        # 缓存操作日志
        'cache_file': {
            'level': 'DEBUG',
            'class': 'logging.handlers.RotatingFileHandler',
            'filename': os.path.join(LOG_DIR, 'cache.log'),
            'maxBytes': 10 * 1024 * 1024,  # 10MB
            'backupCount': 5,
            'formatter': 'verbose',
        },

        # WebSocket连接日志
        'websocket_file': {
            'level': 'INFO',
            'class': 'logging.handlers.RotatingFileHandler',
            'filename': os.path.join(LOG_DIR, 'websocket.log'),
            'maxBytes': 10 * 1024 * 1024,  # 10MB
            'backupCount': 5,
            'formatter': 'verbose',
        },
        
        # 错误日志
        'error_file': {
            'level': 'ERROR',
            'class': 'logging.handlers.RotatingFileHandler',
            'filename': os.path.join(LOG_DIR, 'error.log'),
            'maxBytes': 10 * 1024 * 1024,  # 10MB
            'backupCount': 10,
            'formatter': 'verbose',
        },
        
        # 性能日志
        'performance_file': {
            'level': 'INFO',
            'class': 'logging.handlers.RotatingFileHandler',
            'filename': os.path.join(LOG_DIR, 'performance.log'),
            'maxBytes': 10 * 1024 * 1024,  # 10MB
            'backupCount': 5,
            'formatter': 'json',
        },
        
        # 邮件通知（生产环境错误）
        'mail_admins': {
            'level': 'ERROR',
            'class': 'django.utils.log.AdminEmailHandler',
            'filters': ['require_debug_false'],
            'formatter': 'verbose',
        },
    },
    
    'loggers': {
        # 缓存操作日志
        'apps.realtime.cache_manager': {
            'handlers': ['console', 'cache_file', 'error_file'],
            'level': 'DEBUG',
            'propagate': False,
        },
        
        # WebSocket日志
        'apps.realtime.consumers': {
            'handlers': ['console', 'websocket_file', 'error_file'],
            'level': 'INFO',
            'propagate': False,
        },
        
        # 监控日志
        'apps.realtime.monitoring': {
            'handlers': ['console', 'performance_file', 'error_file'],
            'level': 'INFO',
            'propagate': False,
        },
        
        # 任务日志
        'apps.realtime.tasks': {
            'handlers': ['console', 'cache_file', 'error_file'],
            'level': 'INFO',
            'propagate': False,
        },
        
        # 服务日志
        'apps.realtime.services': {
            'handlers': ['console', 'websocket_file', 'error_file'],
            'level': 'INFO',
            'propagate': False,
        },
        
        # Django Channels日志
        'channels': {
            'handlers': ['console', 'websocket_file', 'error_file'],
            'level': 'INFO',
            'propagate': False,
        },
        
        # Celery日志
        'celery': {
            'handlers': ['console', 'cache_file', 'error_file'],
            'level': 'INFO',
            'propagate': False,
        },
        
        # 根日志
        '': {
            'handlers': ['console', 'error_file'],
            'level': 'INFO',
        },
    },
}


def configure_logging():
    """配置日志系统"""
    from logging.config import dictConfig
    dictConfig(LOGGING_CONFIG)


# 性能日志辅助函数
class PerformanceLogger:
    """性能日志记录器"""
    
    def __init__(self, operation: str):
        self.operation = operation
        self.logger = logging.getLogger('apps.realtime.monitoring')
        self.start_time = None
    
    def __enter__(self):
        import time
        self.start_time = time.time()
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        import time
        duration = time.time() - self.start_time
        
        self.logger.info(
            'Performance',
            extra={
                'operation': self.operation,
                'duration_ms': round(duration * 1000, 2),
                'success': exc_type is None,
            }
        )
        
        # 如果操作耗时过长，记录警告
        if duration > 1.0:  # 超过1秒
            self.logger.warning(
                f'Slow operation: {self.operation} took {duration:.2f}s'
            )
