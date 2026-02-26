"""
Development settings
"""

import os
from .base import *

# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = True

ALLOWED_HOSTS = ['*']

# 开发环境数据库配置
# 如果设置了 USE_SQLITE 环境变量，使用 SQLite，否则使用 PostgreSQL
if os.environ.get('USE_SQLITE', 'True') == 'True':
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': BASE_DIR / 'db.sqlite3',
        }
    }
else:
    # 使用 PostgreSQL（从 base.py 继承）
    pass

# 开发环境使用 Redis
REDIS_URL = os.environ.get('REDIS_URL', 'redis://localhost:6379/0')
REDIS_IGNORE_EXCEPTIONS = os.environ.get('REDIS_IGNORE_EXCEPTIONS', 'True') == 'True'

CACHES = {
    'default': {
        'BACKEND': 'django_redis.cache.RedisCache',
        'LOCATION': REDIS_URL,
        'OPTIONS': {
            'CLIENT_CLASS': 'django_redis.client.DefaultClient',
            'IGNORE_EXCEPTIONS': REDIS_IGNORE_EXCEPTIONS,
            'LOG_IGNORED_EXCEPTIONS': REDIS_IGNORE_EXCEPTIONS,
        }
    }
}

# Channel layers configuration for WebSocket
CHANNEL_LAYERS = {
    'default': {
        'BACKEND': 'channels_redis.core.RedisChannelLayer',
        'CONFIG': {
            'hosts': [REDIS_URL],
            'capacity': 1500,
            'expiry': 10,
        },
    },
}

# CORS settings for development
CORS_ALLOWED_ORIGINS = [
    'http://localhost:5173',  # Web client dev
    'http://localhost:5174',  # Admin client dev
    'http://localhost:4173',  # Web client preview
    'http://localhost:4174',  # Web client preview alt
    'http://localhost:4175',  # Web client preview alt
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
    'http://127.0.0.1:4173',
    'http://127.0.0.1:4174',
    'http://127.0.0.1:4175',
    'http://localhost:8000',  # 后端本地开发
    'http://127.0.0.1:8000',  # 后端本地开发
]

CORS_ALLOW_CREDENTIALS = True

# CORS安全配置
CORS_ALLOW_METHODS = [
    'DELETE',
    'GET',
    'OPTIONS',
    'PATCH',
    'POST',
    'PUT',
]

CORS_ALLOW_HEADERS = [
    'accept',
    'accept-encoding',
    'authorization',
    'content-type',
    'dnt',
    'origin',
    'user-agent',
    'x-csrftoken',
    'x-requested-with',
]

# 数据库配置 - 使用 PostgreSQL
# 注释：如果需要使用 SQLite 进行负载测试，可以临时切换
# DATABASES = {
#     'default': {
#         'ENGINE': 'django.db.backends.sqlite3',
#         'NAME': BASE_DIR / 'db.sqlite3',
#         'OPTIONS': {
#             'timeout': 30,
#             'check_same_thread': False,
#         },
#         'CONN_MAX_AGE': 60,
#         'CONN_HEALTH_CHECKS': True,
#     }
# }

# 使用 PostgreSQL（从 base.py 继承配置）
# 如果需要覆盖，可以在这里重新定义 DATABASES

# Email backend for development (SMTP)
# 注意: Python 3.12 移除了 SMTP_SSL 的 keyfile 参数，Django 3.2 不兼容
# 解决方案: 使用 STARTTLS (端口587) 代替 SSL (端口465)
EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST = os.environ.get('EMAIL_HOST', 'smtp.qq.com')
EMAIL_PORT = int(os.environ.get('EMAIL_PORT', 587))
EMAIL_USE_TLS = os.environ.get('EMAIL_USE_TLS', 'True') == 'True'
EMAIL_USE_SSL = os.environ.get('EMAIL_USE_SSL', 'False') == 'True'
EMAIL_HOST_USER = os.environ.get('EMAIL_HOST_USER', '')
EMAIL_HOST_PASSWORD = os.environ.get('EMAIL_HOST_PASSWORD', '')
DEFAULT_FROM_EMAIL = os.environ.get('DEFAULT_FROM_EMAIL', EMAIL_HOST_USER)

# Logging
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
        },
    },
    'root': {
        'handlers': ['console'],
        'level': 'INFO',
    },
    'loggers': {
        'django': {
            'handlers': ['console'],
            'level': 'INFO',
            'propagate': False,
        },
    },
}
