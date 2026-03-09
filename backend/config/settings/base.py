"""
Django settings for community blog system.
Base settings shared across all environments.
"""

import os
from pathlib import Path

# Build paths inside the project
BASE_DIR = Path(__file__).resolve().parent.parent.parent

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = os.environ.get(
    'SECRET_KEY', 'django-insecure-changedd-thisdddd-in-production')

# Application definition
INSTALLED_APPS = [
    # Django apps
    'django.contrib.contenttypes',  # 需要用于GenericForeignKey
    'django.contrib.staticfiles',
    'django.contrib.auth',          # 添加认证应用
    'django.contrib.sessions',      # 添加会话应用
    'django.contrib.messages',      # 添加消息应用
    'django.contrib.admin',         # 添加管理应用

    # Third party apps
    'rest_framework',
    'corsheaders',
    'channels',  # WebSocket support
    'django_celery_beat',  # Celery Beat scheduler

    # Local apps
    'apps.users',
    'apps.blogs',
    'apps.columns',
    'apps.comments',
    'apps.interactions',
    'apps.dynamics',
    'apps.admin_panel',
    'apps.common',
    'apps.notifications',
    'apps.share',
    'apps.realtime',  # WebSocket and caching
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',  # 添加会话中间件
    'django.contrib.auth.middleware.AuthenticationMiddleware',  # 添加认证中间件
    'django.contrib.messages.middleware.MessageMiddleware',  # 添加消息中间件
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
    'apps.common.middleware.SecurityHeadersMiddleware',  # 自定义安全头中间件
    'apps.common.middleware.AdminOperationLogMiddleware',  # 管理员操作日志中间件
    # URL安全防护中间件
    'apps.common.security_middleware.RateLimitMiddleware',  # 速率限制
    'apps.common.security_middleware.SuspiciousAccessMiddleware',  # 可疑访问检测
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [
            BASE_DIR / 'templates',  # 添加模板目录
        ],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',  # 添加认证上下文处理器
                'django.contrib.messages.context_processors.messages',  # 添加消息上下文处理器
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'

# Database
# https://docs.djangoproject.com/en/3.2/ref/settings/#databases
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': os.environ.get('DB_NAME', 'community_blog'),
        'USER': os.environ.get('DB_USER', 'postgres'),
        'PASSWORD': os.environ.get('DB_PASSWORD', ''),
        'HOST': os.environ.get('DB_HOST', 'localhost'),
        'PORT': os.environ.get('DB_PORT', '5432'),
    }
}

# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]

# Internationalization
LANGUAGE_CODE = 'zh-hans'
TIME_ZONE = 'Asia/Shanghai'
USE_I18N = True
USE_L10N = True
USE_TZ = False

# URL configuration
APPEND_SLASH = True  # 自动在URL末尾添加斜杠

# Static files (CSS, JavaScript, Images)
STATIC_URL = '/static/'
STATIC_ROOT = os.path.join(BASE_DIR, 'staticfiles')

# Media files
MEDIA_URL = '/media/'
MEDIA_ROOT = os.path.join(BASE_DIR, 'media')

# Default primary key field type
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# Custom user model
AUTH_USER_MODEL = 'users.User'

# REST Framework settings
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'apps.users.authentication.JWTAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.AllowAny',
    ],
    'DEFAULT_PAGINATION_CLASS': 'apps.common.pagination.StandardPagination',
    'PAGE_SIZE': 20,
    'EXCEPTION_HANDLER': 'apps.common.exceptions.custom_exception_handler',
    'DEFAULT_RENDERER_CLASSES': [
        'rest_framework.renderers.JSONRenderer',
    ],
    'UNAUTHENTICATED_USER': None,  # 不使用Django默认用户模型
    'UNAUTHENTICATED_TOKEN': None,
}

# JWT settings
JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY', SECRET_KEY)
JWT_EXPIRATION_HOURS = int(os.environ.get('JWT_EXPIRATION_HOURS', 24))

# File upload settings
MAX_UPLOAD_SIZE = int(os.environ.get('MAX_UPLOAD_SIZE', 5242880))  # 5MB
ALLOWED_IMAGE_TYPES = os.environ.get(
    'ALLOWED_IMAGE_TYPES', 'jpg,jpeg,png,gif,webp').split(',')

# Image compression settings
IMAGE_COMPRESSION_ENABLED = True
IMAGE_COMPRESSION_QUALITY = int(
    os.environ.get('IMAGE_COMPRESSION_QUALITY', 80))
IMAGE_COMPRESSION_FORMAT = os.environ.get('IMAGE_COMPRESSION_FORMAT', 'WEBP')
IMAGE_MAX_WIDTH = int(os.environ.get('IMAGE_MAX_WIDTH', 1200))
IMAGE_MAX_HEIGHT = int(os.environ.get('IMAGE_MAX_HEIGHT', 1200))
IMAGE_GENERATE_SIZES = True

# Image size presets
IMAGE_SIZE_PRESETS = {
    'thumbnail': (150, 150),
    'small': (300, 300),
    'medium': (600, 600),
    'large': (1200, 1200),
    'cover': (1200, 630),
    'avatar': (200, 200),
}

# Redis settings
REDIS_URL = os.environ.get('REDIS_URL', 'redis://localhost:6379/0')
REDIS_IGNORE_EXCEPTIONS = os.environ.get('REDIS_IGNORE_EXCEPTIONS', 'False') == 'True'

# Cache settings
# Django 3.2 uses django-redis for Redis caching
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

# Rate limiting settings
# django-ratelimit使用缓存来存储速率限制数据
RATELIMIT_ENABLE = True
RATELIMIT_USE_CACHE = 'default'  # 使用默认缓存（Redis）
RATELIMIT_VIEW = 'apps.common.ratelimit.ratelimit_view'  # 自定义速率限制视图

# Security settings
SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = 'DENY'

# Content Security Policy
# 注意：这些设置需要django-csp包，或者通过中间件手动实现
CSP_DEFAULT_SRC = ("'self'",)
CSP_SCRIPT_SRC = ("'self'", "https://unpkg.com", "https://cdn.jsdelivr.net")
CSP_STYLE_SRC = ("'self'", "'unsafe-inline'", "https://unpkg.com", "https://cdn.jsdelivr.net")
CSP_IMG_SRC = ("'self'", "data:", "https:")
CSP_FONT_SRC = ("'self'", "data:", "https://unpkg.com", "https://cdn.jsdelivr.net")
CSP_CONNECT_SRC = ("'self'",)
CSP_FRAME_ANCESTORS = ("'none'",)  # 等同于X-Frame-Options: DENY
CSP_BASE_URI = ("'self'",)
CSP_FORM_ACTION = ("'self'",)

# WeChat Mini Program settings
WECHAT_MINIPROGRAM_APPID = os.environ.get('WECHAT_MINIPROGRAM_APPID', '')
WECHAT_MINIPROGRAM_SECRET = os.environ.get('WECHAT_MINIPROGRAM_SECRET', '')


# ==================== Channels Configuration ====================

# ASGI application
ASGI_APPLICATION = 'config.asgi.application'

# Channel layers configuration
CHANNEL_LAYERS = {
    'default': {
        'BACKEND': 'channels_redis.core.RedisChannelLayer',
        'CONFIG': {
            'hosts': [REDIS_URL],
            'capacity': 1500,  # 每个频道的最大消息数
            'expiry': 10,  # 消息过期时间（秒）
        },
    },
}

# ==================== Celery Configuration ====================

# Celery broker URL
CELERY_BROKER_URL = os.environ.get(
    'CELERY_BROKER_URL', 'redis://localhost:6379/0')

# Celery result backend
CELERY_RESULT_BACKEND = os.environ.get(
    'CELERY_RESULT_BACKEND', 'redis://localhost:6379/0')

# Celery task serialization
CELERY_ACCEPT_CONTENT = ['json']
CELERY_TASK_SERIALIZER = 'json'
CELERY_RESULT_SERIALIZER = 'json'

# Celery timezone
CELERY_TIMEZONE = 'Asia/Shanghai'

# Celery task result expiration
CELERY_RESULT_EXPIRES = 3600  # 1 hour

# Celery task time limit
CELERY_TASK_TIME_LIMIT = 300  # 5 minutes
CELERY_TASK_SOFT_TIME_LIMIT = 240  # 4 minutes

# Celery worker configuration
CELERY_WORKER_PREFETCH_MULTIPLIER = 4
CELERY_WORKER_MAX_TASKS_PER_CHILD = 1000

# Celery Beat schedule
CELERY_BEAT_SCHEDULE = {
    'sync-like-counts': {
        'task': 'apps.realtime.tasks.sync_like_counts_to_db',
        'schedule': 300.0,  # 每5分钟
    },
    'cleanup-expired-cache': {
        'task': 'apps.realtime.tasks.cleanup_expired_cache',
        'schedule': 3600.0,  # 每1小时
    },
    'verify-cache-consistency': {
        'task': 'apps.realtime.tasks.verify_cache_consistency',
        'schedule': 86400.0,  # 每1天
    },
    'update-cache-stats': {
        'task': 'apps.realtime.tasks.update_cache_stats',
        'schedule': 600.0,  # 每10分钟
    },
}

# Celery Beat scheduler
CELERY_BEAT_SCHEDULER = 'django_celery_beat.schedulers:DatabaseScheduler'

# ==================== Logging Configuration ====================

# 创建日志目录
LOGS_DIR = os.path.join(BASE_DIR, 'logs')
if not os.path.exists(LOGS_DIR):
    os.makedirs(LOGS_DIR)

LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'verbose': {
            'format': '{levelname} {asctime} {module} {process:d} {thread:d} {message}',
            'style': '{',
        },
        'simple': {
            'format': '{levelname} {asctime} {message}',
            'style': '{',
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
        'console': {
            'level': 'INFO',
            'class': 'logging.StreamHandler',
            'formatter': 'simple',
        },
        'file': {
            'level': 'INFO',
            'class': 'logging.handlers.RotatingFileHandler',
            'filename': os.path.join(LOGS_DIR, 'django.log'),
            'maxBytes': 10485760,  # 10MB
            'backupCount': 5,
            'formatter': 'verbose',
        },
        'security_file': {
            'level': 'WARNING',
            'class': 'logging.handlers.RotatingFileHandler',
            'filename': os.path.join(LOGS_DIR, 'security.log'),
            'maxBytes': 10485760,  # 10MB
            'backupCount': 5,
            'formatter': 'verbose',
        },
        'error_file': {
            'level': 'ERROR',
            'class': 'logging.handlers.RotatingFileHandler',
            'filename': os.path.join(LOGS_DIR, 'error.log'),
            'maxBytes': 10485760,  # 10MB
            'backupCount': 5,
            'formatter': 'verbose',
        },
    },
    'loggers': {
        'django': {
            'handlers': ['console', 'file'],
            'level': 'INFO',
            'propagate': False,
        },
        'django.request': {
            'handlers': ['error_file'],
            'level': 'ERROR',
            'propagate': False,
        },
        'security': {
            'handlers': ['security_file', 'console'],
            'level': 'WARNING',
            'propagate': False,
        },
        'apps': {
            'handlers': ['console', 'file'],
            'level': 'INFO',
            'propagate': False,
        },
    },
    'root': {
        'handlers': ['console', 'file'],
        'level': 'INFO',
    },
}

MODERATION_ADMIN_EMAILS = ['1127606459@qq.com']

# ==================== Backup Configuration ====================

# Backup directory
BACKUP_DIR = os.path.join(BASE_DIR, 'backups')
if not os.path.exists(BACKUP_DIR):
    os.makedirs(BACKUP_DIR, exist_ok=True)

# Backup retention settings
BACKUP_RETENTION_DAYS = int(os.environ.get('BACKUP_RETENTION_DAYS', 30))  # Keep backups for 30 days by default
BACKUP_MAX_COUNT = int(os.environ.get('BACKUP_MAX_COUNT', 50))  # Keep maximum 50 backups by default

# Backup compression settings
BACKUP_COMPRESSION_LEVEL = int(os.environ.get('BACKUP_COMPRESSION_LEVEL', 9))  # 0-9, 9 is max compression

# Backup size limits (in bytes)
BACKUP_MAX_SIZE = int(os.environ.get('BACKUP_MAX_SIZE', 10 * 1024 * 1024 * 1024))  # 10GB by default

# Enable/disable automatic backup cleanup
BACKUP_AUTO_CLEANUP = os.environ.get('BACKUP_AUTO_CLEANUP', 'True') == 'True'
