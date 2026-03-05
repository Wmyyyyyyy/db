from rest_framework.exceptions import APIException
from rest_framework import status


class InteractionError(Exception):
    """交互操作异常基类"""
    def __init__(self, message, code='interaction_error'):
        self.message = message
        self.code = code
        super().__init__(self.message)


class DuplicateInteractionError(InteractionError):
    """重复交互异常"""
    def __init__(self, message='已经操作过'):
        super().__init__(message, code='duplicate_interaction')


class ContentNotFoundError(InteractionError):
    """内容不存在异常"""
    def __init__(self, message='内容不存在'):
        super().__init__(message, code='content_not_found')


class SelfInteractionError(InteractionError):
    """自我交互异常（如关注自己）"""
    def __init__(self, message='不能对自己进行此操作'):
        super().__init__(message, code='self_interaction')


class BlockedUserError(InteractionError):
    """用户被屏蔽异常"""
    def __init__(self, message='无法对该用户进行操作'):
        super().__init__(message, code='user_blocked')


class InteractionAPIException(APIException):
    """交互操作 API 异常基类"""
    status_code = status.HTTP_400_BAD_REQUEST
    default_code = 'interaction_error'
    
    def __init__(self, detail=None, code=None):
        if detail is None:
            detail = self.default_detail
        if code is None:
            code = self.default_code
        super().__init__(detail=detail, code=code)


class DuplicateInteractionAPIException(InteractionAPIException):
    """重复交互 API 异常"""
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = '已经操作过'
    default_code = 'duplicate_interaction'


class ContentNotFoundAPIException(InteractionAPIException):
    """内容不存在 API 异常"""
    status_code = status.HTTP_404_NOT_FOUND
    default_detail = '内容不存在'
    default_code = 'content_not_found'


class SelfInteractionAPIException(InteractionAPIException):
    """自我交互 API 异常"""
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = '不能对自己进行此操作'
    default_code = 'self_interaction'


class BlockedUserAPIException(InteractionAPIException):
    """用户被屏蔽 API 异常"""
    status_code = status.HTTP_403_FORBIDDEN
    default_detail = '无法对该用户进行操作'
    default_code = 'user_blocked'


class InvalidInteractionTypeAPIException(InteractionAPIException):
    """无效的交互类型 API 异常"""
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = '不支持的交互类型'
    default_code = 'invalid_interaction_type'


class BatchInteractionLimitAPIException(InteractionAPIException):
    """批量操作超出限制 API 异常"""
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = '批量操作数量超过限制'
    default_code = 'batch_limit_exceeded'