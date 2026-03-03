"""
测试环境配置

用于运行pytest测试的Django配置
"""

from .base import *

# 测试环境标识
DEBUG = False
TESTING = True

# 使用内存数据库加快测试速度
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': ':memory:',
    }
}

# 使用本地内存缓存（测试环境）
CACHES = {
    'default': {
        'BACKEND': 'django.core.cache.backends.locmem.LocMemCache',
        'LOCATION': 'unique-test-cache',
    }
}

# 密码哈希器 - 使用更快的哈希器加速测试
PASSWORD_HASHERS = [
    'django.contrib.auth.hashers.MD5PasswordHasher',
]

# 禁用密码验证器
AUTH_PASSWORD_VALIDATORS = []

# 邮件后端 - 使用内存后端
EMAIL_BACKEND = 'django.core.mail.backends.locmem.EmailBackend'

# 静态文件
STATIC_ROOT = BASE_DIR / 'staticfiles_test'

# 媒体文件
MEDIA_ROOT = BASE_DIR / 'media_test'

# Celery配置 - 使用同步模式
CELERY_TASK_ALWAYS_EAGER = True
CELERY_TASK_EAGER_PROPAGATES = True

# 日志配置 - 减少测试时的日志输出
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
        'level': 'WARNING',
    },
    'loggers': {
        'django': {
            'handlers': ['console'],
            'level': 'WARNING',
            'propagate': False,
        },
        'apps': {
            'handlers': ['console'],
            'level': 'WARNING',
            'propagate': False,
        },
    },
}

# 允许的主机
ALLOWED_HOSTS = ['*']

# CORS设置
CORS_ALLOW_ALL_ORIGINS = True

# 禁用一些中间件以加快测试
MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

# 测试时不需要真实的SECRET_KEY
SECRET_KEY = 'test-secret-key-for-testing-only-do-not-use-in-production'

# JWT配置
JWT_SECRET_KEY = 'test-jwt-secret-key'
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_DELTA = 24 * 60 * 60  # 24小时

# 禁用一些安全特性以加快测试
SESSION_COOKIE_SECURE = False
CSRF_COOKIE_SECURE = False
SECURE_SSL_REDIRECT = False
