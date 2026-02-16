"""
Redis验证码管理器
使用Redis存储验证码，提高性能并支持自动过期
"""
import json
import random
from django.core.cache import cache
from django.conf import settings


class RedisVerificationCodeManager:
    """Redis验证码管理器"""

    # 验证码用途
    PURPOSE_REGISTER = 'register'
    PURPOSE_RESET_PASSWORD = 'reset_password'
    PURPOSE_CHANGE_EMAIL = 'change_email'

    # 验证码有效期（秒），默认10分钟
    DEFAULT_EXPIRY = getattr(settings, 'EMAIL_VERIFICATION_CODE_EXPIRY', 10) * 60

    # 验证码长度
    CODE_LENGTH = 6

    # Redis key前缀
    KEY_PREFIX = 'verification_code:'

    @classmethod
    def _generate_code(cls, length=CODE_LENGTH):
        """
        生成指定长度的数字验证码
        """
        return ''.join([str(random.randint(0, 9)) for _ in range(length)])

    @classmethod
    def _get_key(cls, email, purpose):
        """
        获取Redis key
        """
        return f'{cls.KEY_PREFIX}{purpose}:{email}'

    @classmethod
    def create_code(cls, email, purpose, expiry=None):
        """
        创建验证码并存储到Redis
        """
        if expiry is None:
            expiry = cls.DEFAULT_EXPIRY

        code = cls._generate_code()
        key = cls._get_key(email, purpose)

        # 存储到Redis，自动过期
        cache.set(key, code, expiry)

        return code

    @classmethod
    def verify_code(cls, email, code, purpose):
        """
        验证验证码
        """
        key = cls._get_key(email, purpose)
        stored_code = cache.get(key)

        if stored_code and stored_code == code:
            # 验证成功后删除验证码
            cache.delete(key)
            return True

        return False

    @classmethod
    def delete_code(cls, email, purpose):
        """
        删除验证码
        """
        key = cls._get_key(email, purpose)
        cache.delete(key)

    @classmethod
    def check_code_exists(cls, email, purpose):
        """
        检查验证码是否存在
        """
        key = cls._get_key(email, purpose)
        return cache.get(key) is not None

    @classmethod
    def get_remaining_time(cls, email, purpose):
        """
        获取验证码剩余有效时间（秒）
        """
        key = cls._get_key(email, purpose)
        return cache.ttl(key) if hasattr(cache, 'ttl') else 0


# 便捷函数
def create_verification_code(email, purpose, expiry=None):
    """
    创建验证码
    """
    return RedisVerificationCodeManager.create_code(email, purpose, expiry)


def verify_verification_code(email, code, purpose):
    """
    验证验证码
    """
    return RedisVerificationCodeManager.verify_code(email, code, purpose)


def delete_verification_code(email, purpose):
    """
    删除验证码
    """
    return RedisVerificationCodeManager.delete_code(email, purpose)
