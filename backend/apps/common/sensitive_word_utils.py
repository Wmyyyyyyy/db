"""
敏感词验证工具模块

提供统一的敏感词检测接口，支持：
- 内容验证与拦截
- 警告模式（用户可选择强制发布）
- 审核日志记录
- 敏感词替换
- 强制发布后的通知推送
"""

import logging
from typing import Tuple, Dict, List, Optional, Any
from django.http import HttpRequest
from django.conf import settings
from django.utils import timezone
from django.db import models as db_models

logger = logging.getLogger('sensitive_word_validation')


BLOCK_LEVELS_DEFAULT = ['HIGH', 'CRITICAL']
WARN_LEVELS = ['LOW', 'MEDIUM']


def get_moderation_config() -> Dict:
    """
    从数据库获取审核配置
    
    Returns:
        Dict: 审核配置字典
    """
    try:
        from apps.admin_panel.models import SystemConfig
        
        config_keys = [
            'moderation_admin_emails',
            'moderation_auto_block_levels',
            'moderation_warn_levels',
            'moderation_enable_email_notification',
            'moderation_enable_websocket_notification',
        ]
        
        configs = SystemConfig.objects.filter(key__in=config_keys)
        config_dict = {config.key: config.value for config in configs}
        
        admin_emails_str = config_dict.get('moderation_admin_emails', '')
        if not admin_emails_str:
            admin_emails_str = ','.join(getattr(settings, 'MODERATION_ADMIN_EMAILS', []))
        
        admin_emails = [email.strip() for email in admin_emails_str.split(',') if email.strip()]
        
        auto_block_levels_str = config_dict.get('moderation_auto_block_levels', 'HIGH,CRITICAL')
        auto_block_levels = [level.strip().upper() for level in auto_block_levels_str.split(',') if level.strip()]
        
        warn_levels_str = config_dict.get('moderation_warn_levels', 'LOW,MEDIUM')
        warn_levels = [level.strip().upper() for level in warn_levels_str.split(',') if level.strip()]
        
        enable_email = config_dict.get('moderation_enable_email_notification', 'true').lower() == 'true'
        enable_websocket = config_dict.get('moderation_enable_websocket_notification', 'true').lower() == 'true'
        
        return {
            'admin_emails': admin_emails,
            'auto_block_levels': auto_block_levels,
            'warn_levels': warn_levels,
            'enable_email_notification': enable_email,
            'enable_websocket_notification': enable_websocket,
        }
    except Exception as e:
        logger.warning(f"Failed to get moderation config from database: {str(e)}")
        return {
            'admin_emails': getattr(settings, 'MODERATION_ADMIN_EMAILS', []),
            'auto_block_levels': BLOCK_LEVELS_DEFAULT,
            'warn_levels': ['LOW', 'MEDIUM'],
            'enable_email_notification': True,
            'enable_websocket_notification': True,
        }


def get_content_review_mode() -> str:
    """
    获取内容审核模式配置

    Returns:
        str: 'auto' 或 'manual'，默认返回 'auto'
    """
    try:
        from apps.admin_panel.models import SystemConfig

        try:
            config = SystemConfig.objects.get(key='content_review_mode')
            return config.value.lower()  # 确保返回小写
        except SystemConfig.DoesNotExist:
            return 'auto'  # 默认自动发布
    except Exception as e:
        logger.warning(f"Failed to get content_review_mode config: {str(e)}")
        return 'auto'  # 出错时默认自动发布


class ValidationResult:
    """敏感词验证结果"""
    
    def __init__(
        self,
        has_sensitive: bool = False,
        should_block: bool = False,
        should_warn: bool = False,
        risk_level: str = 'LOW',
        detected_words: List[Dict] = None,
        message: str = '',
        categories: List[str] = None
    ):
        self.has_sensitive = has_sensitive
        self.should_block = should_block
        self.should_warn = should_warn
        self.risk_level = risk_level
        self.detected_words = detected_words or []
        self.message = message
        self.categories = categories or []
    
    def to_dict(self) -> Dict:
        return {
            'has_sensitive': self.has_sensitive,
            'should_block': self.should_block,
            'should_warn': self.should_warn,
            'risk_level': self.risk_level,
            'detected_words': self.detected_words,
            'message': self.message,
            'categories': self.categories
        }


def validate_with_warning(
    content: str,
    block_levels: List[str] = None,
    user: Any = None,
    content_type: str = None,
    request: HttpRequest = None
) -> ValidationResult:
    """
    验证内容，支持警告模式
    
    返回详细的验证结果，区分：
    - should_block: 高风险，必须拦截
    - should_warn: 中低风险，警告用户但允许强制发布
    
    Args:
        content: 待检测内容
        block_levels: 需要拦截的风险等级列表，默认 ['HIGH', 'CRITICAL']
        user: 用户对象
        content_type: 内容类型 (blog, dynamic, comment)
        request: HTTP请求对象
    
    Returns:
        ValidationResult: 验证结果对象
    """
    if not content or not content.strip():
        return ValidationResult()
    
    if block_levels is None:
        block_levels = BLOCK_LEVELS_DEFAULT
    
    from apps.common.sensitive_word_service import sensitive_word_service
    
    is_valid, error_msg, risk_level, detected_words = sensitive_word_service.validate(content)
    
    if is_valid:
        return ValidationResult()
    
    word_list = []
    categories = set()
    
    for w in detected_words[:10]:
        if isinstance(w, dict):
            word_info = {
                'word': w.get('word', ''),
                'level': w.get('level', 'medium'),
                'category_id': w.get('category_id'),
                'action': w.get('action', 'none')
            }
            if w.get('category_id'):
                categories.add(str(w.get('category_id')))
        else:
            word_info = {'word': str(w), 'level': 'medium', 'action': 'none'}
        word_list.append(word_info)
    
    should_block = risk_level in block_levels
    should_warn = risk_level in WARN_LEVELS and not should_block
    
    _log_moderation_result(
        content=content[:500],
        user=user,
        content_type=content_type,
        risk_level=risk_level,
        detected_words=[w['word'] for w in word_list],
        request=request
    )
    
    _send_sensitive_word_notification(
        content_preview=content[:200],
        user=user,
        content_type=content_type,
        risk_level=risk_level,
        detected_words=[w['word'] for w in word_list],
        action='block' if should_block else 'warn',
        ip_address=request.META.get('REMOTE_ADDR') if request else None
    )
    
    return ValidationResult(
        has_sensitive=True,
        should_block=should_block,
        should_warn=should_warn,
        risk_level=risk_level,
        detected_words=word_list,
        message=error_msg,
        categories=list(categories)
    )


def validate_sensitive_content(
    content: str,
    block_levels: List[str] = None,
    log_moderation: bool = True,
    user: Any = None,
    content_type: str = None,
    content_id: int = None,
    request: HttpRequest = None
) -> Tuple[bool, Optional[Dict]]:
    """
    验证内容是否包含敏感词（兼容旧接口）
    
    Args:
        content: 待检测内容
        block_levels: 需要拦截的风险等级列表，默认 ['HIGH', 'CRITICAL']
        log_moderation: 是否记录审核日志
        user: 用户对象
        content_type: 内容类型 (blog, dynamic, comment)
        content_id: 内容ID
        request: HTTP请求对象（用于获取IP地址）
    
    Returns:
        tuple: (is_blocked, error_response_or_none)
    """
    result = validate_with_warning(
        content=content,
        block_levels=block_levels,
        user=user,
        content_type=content_type,
        request=request
    )
    
    if result.should_block:
        error_response = {
            'code': 400,
            'message': result.message,
            'risk_level': result.risk_level,
            'detected_words': result.detected_words
        }
        return True, error_response
    
    return False, None


def handle_force_publish(
    content_object: Any,
    user: Any,
    content_type: str,
    detected_words: List[Dict],
    request: HttpRequest = None,
    admin_emails: List[str] = None
) -> Dict:
    """
    处理用户强制发布敏感内容
    
    1. 标记内容为待审核状态
    2. 推送通知到 admin-client
    3. 发送邮件通知管理员
    
    Args:
        content_object: 内容对象（BlogPost, Dynamic, Comment等）
        user: 用户对象
        content_type: 内容类型
        detected_words: 检测到的敏感词列表
        request: HTTP请求对象
        admin_emails: 管理员邮箱列表
    
    Returns:
        Dict: 处理结果
    """
    ip_address = None
    if request:
        ip_address = request.META.get('REMOTE_ADDR') or request.META.get('HTTP_X_FORWARDED_FOR')
    
    if hasattr(content_object, 'status'):
        content_object.status = 'pending_review'
        content_object.save(update_fields=['status'])
    
    word_list = [w.get('word', w) if isinstance(w, dict) else w for w in detected_words]
    
    _create_moderation_log(
        content_object=content_object,
        user=user,
        content_type=content_type,
        detected_words=word_list,
        ip_address=ip_address
    )
    
    _send_admin_notification(
        content_object=content_object,
        user=user,
        content_type=content_type,
        detected_words=word_list,
        ip_address=ip_address,
        admin_emails=admin_emails
    )
    
    return {
        'success': True,
        'status': 'pending_review',
        'message': '内容已提交，等待审核'
    }


def _create_moderation_log(
    content_object: Any,
    user: Any,
    content_type: str,
    detected_words: List[str],
    ip_address: str = None
):
    """创建审核日志"""
    try:
        from apps.admin_panel.models import ModerationLog
        
        content_preview = ''
        if hasattr(content_object, 'content'):
            content_preview = str(content_object.content)[:200]
        elif hasattr(content_object, 'title'):
            content_preview = str(content_object.title)[:200]
        
        ModerationLog.objects.create(
            user=user,
            content_type=content_type,
            content_id=getattr(content_object, 'id', None),
            content_preview=content_preview,
            result='reviewing',
            risk_level='MEDIUM',
            detected_words=detected_words,
            violations=[f'包含敏感词: {", ".join(detected_words[:5])}'],
            ip_address=ip_address
        )
        
        logger.info(f"Created moderation log for {content_type} by user {user.id}")
    except Exception as e:
        logger.warning(f"Failed to create moderation log: {str(e)}")


def _send_sensitive_word_notification(
    content_preview: str,
    user: Any,
    content_type: str,
    risk_level: str,
    detected_words: List[str],
    action: str = 'warn',
    ip_address: str = None
):
    """
    敏感词检测时发送通知（WebSocket + 邮件）
    
    一旦检测到敏感词，立即通知管理员
    
    Args:
        content_preview: 内容预览
        user: 用户对象
        content_type: 内容类型
        risk_level: 风险等级
        detected_words: 检测到的敏感词
        action: 处理方式 (block, warn)
        ip_address: IP地址
    """
    config = get_moderation_config()
    
    admin_emails = config.get('admin_emails', [])
    enable_websocket = config.get('enable_websocket_notification', True)
    enable_email = config.get('enable_email_notification', True)
    
    action_text = '拦截' if action == 'block' else '警告'
    
    if enable_websocket:
        try:
            from apps.realtime.services import RealtimeService
            from apps.users.models import User
            
            admin_users = User.objects.filter(role='admin', status='active')
            admin_user_ids = list(admin_users.values_list('id', flat=True))
            
            moderation_data = {
                'content_type': content_type,
                'content_preview': content_preview[:100],
                'user_id': user.id if user else None,
                'username': getattr(user, 'username', 'Unknown') if user else 'Unknown',
                'risk_level': risk_level,
                'detected_words': detected_words[:5],
                'violations': [f'检测到敏感词: {", ".join(detected_words[:5])}'],
                'action': action,
                'action_text': action_text,
                'ip_address': ip_address,
                'timestamp': str(timezone.now()) if hasattr(timezone, 'now') else None
            }
            
            RealtimeService.send_moderation_alert(admin_user_ids, moderation_data)
            logger.info(f"Sent sensitive word notification to {len(admin_user_ids)} admins")
        except Exception as e:
            logger.warning(f"Failed to send WebSocket notification: {str(e)}")
    
    if enable_email and admin_emails:
        try:
            from django.core.mail import send_mail
            from django.template.loader import render_to_string
            
            subject = f'[敏感词{action_text}] {content_type} - {risk_level}'
            
            context = {
                'content_type': content_type,
                'content_preview': content_preview[:200],
                'username': getattr(user, 'username', 'Unknown') if user else 'Unknown',
                'user_id': user.id if user else None,
                'detected_words': detected_words[:10],
                'risk_level': risk_level,
                'action': action_text,
                'ip_address': ip_address,
                'site_name': getattr(settings, 'SITE_NAME', 'MyBlog'),
            }
            
            html_message = render_to_string('emails/sensitive_word_detected.html', context)
            plain_message = f"""
敏感词{action_text}通知

内容类型: {content_type}
风险等级: {risk_level}
处理方式: {action_text}
用户: {getattr(user, 'username', 'Unknown') if user else 'Unknown'}
检测到的敏感词: {', '.join(detected_words[:10])}

内容预览:
{content_preview[:200]}
"""
            
            send_mail(
                subject=subject,
                message=plain_message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=admin_emails,
                html_message=html_message,
                fail_silently=True
            )
            logger.info(f"Sent sensitive word email to {len(admin_emails)} admins")
        except Exception as e:
            logger.warning(f"Failed to send email notification: {str(e)}")


def send_moderation_notification(
    content_object: Any,
    user: Any,
    content_type: str,
    detected_words: List[str],
    risk_level: str = 'MEDIUM',
    ip_address: str = None,
    request: Any = None
):
    """
    发送内容审核通知给管理员
    
    Args:
        content_object: 内容对象（BlogPost, Comment, Dynamic等）
        user: 发布内容的用户
        content_type: 内容类型 (blog, comment, dynamic等)
        detected_words: 检测到的敏感词列表
        risk_level: 风险等级
        ip_address: 用户IP地址
        request: Django请求对象，用于获取IP地址
    """
    if ip_address is None and request:
        try:
            x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
            if x_forwarded_for:
                ip_address = x_forwarded_for.split(',')[0].strip()
            else:
                ip_address = request.META.get('REMOTE_ADDR')
        except Exception:
            pass
    
    title = ''
    if hasattr(content_object, 'title'):
        title = str(content_object.title)[:100]
    
    _send_admin_notification(
        content_object=content_object,
        user=user,
        content_type=content_type,
        detected_words=detected_words,
        ip_address=ip_address
    )
    
    logger.info(f"Sent moderation notification for {content_type} (ID: {getattr(content_object, 'id', None)})")


def _send_admin_notification(
    content_object: Any,
    user: Any,
    content_type: str,
    detected_words: List[str],
    ip_address: str = None,
    admin_emails: List[str] = None
):
    """发送管理员通知（WebSocket + 邮件）"""
    
    config = get_moderation_config()
    
    if not admin_emails:
        admin_emails = config.get('admin_emails', [])
    
    enable_websocket = config.get('enable_websocket_notification', True)
    enable_email = config.get('enable_email_notification', True)
    
    content_preview = ''
    content_id = getattr(content_object, 'id', None)
    
    if hasattr(content_object, 'content'):
        content_preview = str(content_object.content)[:100]
    elif hasattr(content_object, 'title'):
        content_preview = str(content_object.title)[:100]
    
    if enable_websocket:
        try:
            from apps.realtime.services import RealtimeService
            from apps.users.models import User
            
            admin_users = User.objects.filter(role='admin', status='active')
            admin_user_ids = list(admin_users.values_list('id', flat=True))
            
            moderation_data = {
                'content_type': content_type,
                'content_id': content_id,
                'content_preview': content_preview,
                'user_id': user.id,
                'username': getattr(user, 'username', 'Unknown'),
                'risk_level': 'MEDIUM',
                'detected_words': detected_words[:5],
                'violations': [f'用户强制发布包含敏感词的内容'],
                'action': 'review',
                'ip_address': ip_address
            }
            
            RealtimeService.send_moderation_alert(admin_user_ids, moderation_data)
            logger.info(f"Sent WebSocket notification to {len(admin_user_ids)} admins")
        except Exception as e:
            logger.warning(f"Failed to send WebSocket notification: {str(e)}")
    
    if enable_email and admin_emails:
        _send_email_notification(
            content_object=content_object,
            user=user,
            content_type=content_type,
            detected_words=detected_words,
            ip_address=ip_address,
            admin_emails=admin_emails
        )


def _send_email_notification(
    content_object: Any,
    user: Any,
    content_type: str,
    detected_words: List[str],
    ip_address: str = None,
    admin_emails: List[str] = None
):
    """发送邮件通知"""
    try:
        from django.core.mail import send_mail
        from django.template.loader import render_to_string
        
        content_id = getattr(content_object, 'id', None)
        content_preview = ''
        
        if hasattr(content_object, 'content'):
            content_preview = str(content_object.content)[:200]
        elif hasattr(content_object, 'title'):
            content_preview = str(content_object.title)[:200]
        
        subject = f'[待审核] 用户发布敏感内容 - {content_type}'
        
        context = {
            'content_type': content_type,
            'content_id': content_id,
            'content_preview': content_preview,
            'username': getattr(user, 'username', 'Unknown'),
            'user_id': user.id,
            'detected_words': detected_words[:10],
            'ip_address': ip_address,
            'site_name': getattr(settings, 'SITE_NAME', 'MyBlog'),
        }
        
        html_message = render_to_string('emails/sensitive_content_review.html', context)
        plain_message = f"""
待审核内容通知

内容类型: {content_type}
内容ID: {content_id}
发布用户: {getattr(user, 'username', 'Unknown')} (ID: {user.id})
IP地址: {ip_address}

检测到的敏感词: {', '.join(detected_words[:10])}

内容预览:
{content_preview}

请登录管理后台进行审核。
        """.strip()
        
        send_mail(
            subject=subject,
            message=plain_message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=admin_emails,
            html_message=html_message,
            fail_silently=True
        )
        
        logger.info(f"Sent email notification to {admin_emails}")
    except Exception as e:
        logger.warning(f"Failed to send email notification: {str(e)}")


def validate_and_replace(
    content: str,
    replace_char: str = '*',
    block_levels: List[str] = None,
    user: Any = None,
    content_type: str = None,
    request: HttpRequest = None
) -> Tuple[str, bool, Optional[Dict]]:
    """
    验证内容并替换敏感词
    
    Args:
        content: 待检测内容
        replace_char: 替换字符
        block_levels: 需要拦截的风险等级列表
        user: 用户对象
        content_type: 内容类型
        request: HTTP请求对象
    
    Returns:
        tuple: (processed_content, is_blocked, error_response)
    """
    if not content or not content.strip():
        return content, False, None
    
    if block_levels is None:
        block_levels = BLOCK_LEVELS_DEFAULT
    
    from apps.common.sensitive_word_service import sensitive_word_service
    
    is_valid, error_msg, risk_level, detected_words = sensitive_word_service.validate(content)
    
    if is_valid:
        return content, False, None
    
    word_list = [w['word'] if isinstance(w, dict) else w for w in detected_words[:5]]
    
    _log_moderation_result(
        content=content[:500],
        user=user,
        content_type=content_type,
        risk_level=risk_level,
        detected_words=word_list,
        request=request
    )
    
    if risk_level in block_levels:
        error_response = {
            'code': 400,
            'message': error_msg,
            'risk_level': risk_level,
            'detected_words': word_list
        }
        return content, True, error_response
    
    replaced_content = sensitive_word_service.replace(content, replace_char=replace_char)
    
    return replaced_content, False, None


def validate_and_replace_enhanced(
    content: str,
    user: Any = None,
    content_type: str = None,
    content_id: int = None,
    request: HttpRequest = None,
    auto_replace: bool = True
) -> Tuple[str, bool, Optional[Dict], Optional[int]]:
    """
    验证内容并替换敏感词（增强版）

    Args:
        content: 待检测内容
        user: 用户对象
        content_type: 内容类型
        content_id: 内容ID
        request: HTTP请求对象
        auto_replace: 是否启用自动替换

    Returns:
        tuple: (processed_content, is_blocked, error_response, replacement_log_id)
    """
    if not content or not content.strip():
        return content, False, None, None

    from apps.common.sensitive_word_service import sensitive_word_service

    # 检测敏感词
    is_valid, error_msg, risk_level, detected_words = sensitive_word_service.validate(content)

    if is_valid:
        return content, False, None, None

    # 判断是否需要拦截
    if risk_level in ['HIGH', 'CRITICAL']:
        error_response = {
            'code': 400,
            'message': error_msg,
            'risk_level': risk_level,
            'detected_words': [w['word'] if isinstance(w, dict) else w for w in detected_words[:5]]
        }
        return content, True, error_response, None

    if not auto_replace:
        # 不启用自动替换，返回警告模式
        return content, False, None, None

    # 执行自动替换
    replaced_content, replacement_details = sensitive_word_service.replace_with_strategy(
        content,
        strategy='auto'
    )

    if not replacement_details:
        # 没有需要替换的敏感词
        return content, False, None, None

    # 获取IP地址
    ip_address = None
    if request:
        ip_address = request.META.get('REMOTE_ADDR') or request.META.get('HTTP_X_FORWARDED_FOR')

    # 创建替换日志
    replacement_log_id = None
    try:
        from apps.admin_panel.models import ContentReplacementLog

        log = ContentReplacementLog.objects.create(
            content_type=content_type or 'unknown',
            content_id=content_id or 0,
            original_content=content,
            replaced_content=replaced_content,
            replaced_words=replacement_details,
            risk_level=risk_level,
            user=user,
            ip_address=ip_address
        )
        replacement_log_id = log.id

        logger.info(f"Created replacement log #{log.id} for {content_type} #{content_id}")

        # 发送通知
        if user:
            send_sensitive_word_replaced_notification(
                user=user,
                content_type=content_type or 'unknown',
                content_id=content_id or 0,
                replaced_words=replacement_details,
                content_title=f'{content_type or "content"} #{content_id or 0}',
                replacement_log_id=replacement_log_id
            )

    except Exception as e:
        logger.warning(f"Failed to create replacement log: {str(e)}")

    return replaced_content, False, None, replacement_log_id


def _log_moderation_result(
    content: str,
    user: Any,
    content_type: str,
    content_id: int = None,
    risk_level: str = 'LOW',
    detected_words: List[str] = None,
    request: HttpRequest = None
):
    """记录审核结果日志"""
    ip_address = None
    if request:
        ip_address = request.META.get('REMOTE_ADDR') or request.META.get('HTTP_X_FORWARDED_FOR')
    
    log_data = {
        'user_id': getattr(user, 'id', None) if user else None,
        'username': getattr(user, 'username', None) if user else None,
        'content_type': content_type,
        'content_id': content_id,
        'content_preview': content[:200] if content else None,
        'risk_level': risk_level,
        'detected_words': detected_words,
        'ip_address': ip_address,
    }
    
    if risk_level in ['HIGH', 'CRITICAL']:
        logger.warning(f"Sensitive content detected: {log_data}")
    else:
        logger.info(f"Sensitive content check: {log_data}")
    
    try:
        from apps.common.security_utils import TextModerationService
        
        moderation_service = TextModerationService()
        moderation_service.moderate_content(
            content=content,
            content_type=content_type or 'unknown',
            user=user,
            ip_address=ip_address,
            content_id=content_id
        )
    except Exception as e:
        logger.warning(f"Failed to log moderation: {str(e)}")


def create_replacement_log(
    content_type: str,
    content_id: int,
    original_content: str,
    replaced_content: str,
    replaced_words: List[Dict],
    risk_level: str,
    user: Any = None,
    ip_address: str = None
) -> Optional[int]:
    """
    创建内容替换日志

    Args:
        content_type: 内容类型
        content_id: 内容ID
        original_content: 原始内容
        replaced_content: 替换后内容
        replaced_words: 被替换的敏感词列表
        risk_level: 风险等级
        user: 用户对象
        ip_address: IP地址

    Returns:
        int or None: 创建的日志ID，如果失败则返回None
    """
    try:
        from apps.admin_panel.models import ContentReplacementLog

        log = ContentReplacementLog.objects.create(
            content_type=content_type,
            content_id=content_id,
            original_content=original_content,
            replaced_content=replaced_content,
            replaced_words=replaced_words,
            risk_level=risk_level,
            user=user,
            ip_address=ip_address
        )

        logger.info(f"Created replacement log #{log.id} for {content_type} #{content_id}")
        return log.id

    except Exception as e:
        logger.warning(f"Failed to create replacement log: {str(e)}")
        return None


def send_sensitive_word_replaced_notification(
    user: Any,
    content_type: str,
    content_id: int,
    replaced_words: List[Dict],
    content_title: str = None,
    replacement_log_id: int = None
) -> bool:
    """
    发送敏感词替换通知

    Args:
        user: 用户对象
        content_type: 内容类型
        content_id: 内容ID
        replaced_words: 被替换的敏感词列表
        content_title: 内容标题（可选）
        replacement_log_id: 替换日志ID

    Returns:
        bool: 是否成功发送通知
    """
    try:
        from apps.notifications.utils import create_sensitive_word_replaced_notification

        # 如果没有提供内容标题，使用默认值
        if not content_title:
            content_title = f'{content_type} #{content_id}'

        # 创建通知
        create_sensitive_word_replaced_notification(
            recipient=user,
            content_type=content_type,
            content_title=content_title,
            content_id=content_id,
            replaced_words=replaced_words,
            replacement_log_id=replacement_log_id
        )

        logger.info(f"Sent sensitive word replaced notification to user {user.id}")
        return True

    except Exception as e:
        logger.warning(f"Failed to send sensitive word replaced notification: {str(e)}")
        return False


def handle_sensitive_content_with_auto_replace(
    content: str,
    user: Any = None,
    content_type: str = None,
    content_id: int = None,
    request: HttpRequest = None,
    strategy: str = 'auto'
) -> Dict[str, Any]:
    """
    处理敏感内容，支持自动替换

    Args:
        content: 原始内容
        user: 用户对象
        content_type: 内容类型
        content_id: 内容ID
        request: HTTP请求对象
        strategy: 替换策略

    Returns:
        Dict: 处理结果，包含：
            - success: 是否成功
            - processed_content: 处理后的内容
            - is_blocked: 是否被拦截
            - replaced_words: 被替换的敏感词列表
            - replacement_log_id: 替换日志ID（如果创建了）
            - message: 处理消息
    """
    if not content or not content.strip():
        return {
            'success': True,
            'processed_content': content,
            'is_blocked': False,
            'replaced_words': [],
            'replacement_log_id': None,
            'message': '内容为空'
        }

    from apps.common.sensitive_word_service import sensitive_word_service

    # 检测敏感词
    is_valid, error_msg, risk_level, detected_words = sensitive_word_service.validate(content)

    if is_valid:
        return {
            'success': True,
            'processed_content': content,
            'is_blocked': False,
            'replaced_words': [],
            'replacement_log_id': None,
            'message': '内容验证通过'
        }

    # 判断是否需要拦截
    if risk_level in ['HIGH', 'CRITICAL']:
        return {
            'success': False,
            'processed_content': content,
            'is_blocked': True,
            'replaced_words': [],
            'replacement_log_id': None,
            'message': error_msg
        }

    # 执行替换
    replaced_content, replacement_details = sensitive_word_service.replace_with_strategy(
        content,
        strategy=strategy
    )

    if not replacement_details:
        # 没有敏感词需要替换，或者策略设置为warn
        return {
            'success': True,
            'processed_content': content,
            'is_blocked': False,
            'replaced_words': [],
            'replacement_log_id': None,
            'message': '内容验证通过'
        }

    # 获取IP地址
    ip_address = None
    if request:
        ip_address = request.META.get('REMOTE_ADDR') or request.META.get('HTTP_X_FORWARDED_FOR')

    # 创建替换日志
    replacement_log_id = create_replacement_log(
        content_type=content_type or 'unknown',
        content_id=content_id or 0,
        original_content=content,
        replaced_content=replaced_content,
        replaced_words=replacement_details,
        risk_level=risk_level,
        user=user,
        ip_address=ip_address
    )

    # 发送通知
    if user:
        send_sensitive_word_replaced_notification(
            user=user,
            content_type=content_type or 'unknown',
            content_id=content_id or 0,
            replaced_words=replacement_details,
            content_title=f'{content_type or "content"} #{content_id or 0}',
            replacement_log_id=replacement_log_id
        )

    return {
        'success': True,
        'processed_content': replaced_content,
        'is_blocked': False,
        'replaced_words': replacement_details,
        'replacement_log_id': replacement_log_id,
        'message': f'内容已自动替换，共替换{len(replacement_details)}个敏感词'
    }


class SensitiveContentValidator:
    """敏感内容验证器类"""
    
    def __init__(
        self,
        block_levels: List[str] = None,
        auto_log: bool = True
    ):
        self.block_levels = block_levels or BLOCK_LEVELS_DEFAULT
        self.auto_log = auto_log
    
    def validate(
        self,
        content: str,
        user: Any = None,
        content_type: str = None,
        request: HttpRequest = None
    ) -> Tuple[bool, Optional[Dict]]:
        """验证内容"""
        return validate_sensitive_content(
            content=content,
            block_levels=self.block_levels,
            log_moderation=self.auto_log,
            user=user,
            content_type=content_type,
            request=request
        )
    
    def validate_with_warning(
        self,
        content: str,
        user: Any = None,
        content_type: str = None,
        request: HttpRequest = None
    ) -> ValidationResult:
        """验证内容（支持警告模式）"""
        return validate_with_warning(
            content=content,
            block_levels=self.block_levels,
            user=user,
            content_type=content_type,
            request=request
        )
    
    def validate_multiple(
        self,
        contents: Dict[str, str],
        user: Any = None,
        content_type: str = None,
        request: HttpRequest = None
    ) -> Tuple[bool, Optional[Dict]]:
        """验证多个内容字段"""
        for field_name, field_content in contents.items():
            if field_content:
                is_blocked, error_response = self.validate(
                    content=field_content,
                    user=user,
                    content_type=content_type,
                    request=request
                )
                if is_blocked:
                    if error_response:
                        error_response['field'] = field_name
                    return True, error_response
        
        return False, None


def ai_verify_content_async(content: str, context: Dict = None) -> Dict[str, Any]:
    """
    异步AI验证内容（使用Celery任务）

    Args:
        content: 文本内容
        context: 上下文信息（内容类型、用户信息等）

    Returns:
        AI验证结果，包含：
        - is_sensitive: 是否敏感
        - confidence: 置信度
        - reason: 判断理由
        - suggested_action: 建议操作
    """
    from apps.common.sensitive_word_service import sensitive_word_service

    cached_result = sensitive_word_service.get_cached_ai_verification(content)
    if cached_result:
        logger.info(f"Using cached AI verification result for content")
        return cached_result['result']

    try:
        result = _perform_ai_verification(content, context)

        sensitive_word_service.cache_ai_verification(
            content=content,
            result=result,
            confidence=result.get('confidence', 0.0)
        )

        return result

    except Exception as e:
        logger.warning(f"AI verification failed: {str(e)}")
        return {
            'is_sensitive': None,
            'confidence': 0.0,
            'reason': f'AI验证失败: {str(e)}',
            'suggested_action': 'fallback_to_rules'
        }


def _perform_ai_verification(content: str, context: Dict = None) -> Dict[str, Any]:
    """
    执行AI验证（内部函数）

    目前使用规则引擎模拟AI验证，未来可接入真实NLP模型

    Args:
        content: 文本内容
        context: 上下文信息

    Returns:
        验证结果
    """
    from apps.common.sensitive_word_service import sensitive_word_service

    detected_words = sensitive_word_service.find_all(content)

    if not detected_words:
        return {
            'is_sensitive': False,
            'confidence': 0.95,
            'reason': '未检测到敏感词',
            'suggested_action': 'allow'
        }

    high_risk_words = [w for w in detected_words if w.get('level') in ['high', 'critical']]
    medium_risk_words = [w for w in detected_words if w.get('level') == 'medium']
    low_risk_words = [w for w in detected_words if w.get('level') == 'low']

    if high_risk_words:
        return {
            'is_sensitive': True,
            'confidence': 0.90,
            'reason': f'检测到高风险敏感词: {", ".join([w["word"] for w in high_risk_words[:3]])}',
            'suggested_action': 'block',
            'detected_words': high_risk_words
        }
    elif medium_risk_words:
        return {
            'is_sensitive': True,
            'confidence': 0.75,
            'reason': f'检测到中风险敏感词: {", ".join([w["word"] for w in medium_risk_words[:3]])}',
            'suggested_action': 'auto_replace',
            'detected_words': medium_risk_words
        }
    else:
        return {
            'is_sensitive': True,
            'confidence': 0.60,
            'reason': f'检测到低风险敏感词: {", ".join([w["word"] for w in low_risk_words[:3]])}',
            'suggested_action': 'warn',
            'detected_words': low_risk_words
        }


def collect_statistics(target_date=None) -> Dict[str, Any]:
    """
    收集敏感词统计数据（定时任务）

    Args:
        target_date: 统计日期，默认为昨天

    Returns:
        统计结果
    """
    from datetime import date
    from apps.common.sensitive_word_service import sensitive_word_service

    if target_date is None:
        target_date = date.today()

    return sensitive_word_service.collect_daily_statistics(target_date)


def update_sensitive_word_weights(auto_apply: bool = False) -> Dict[str, Any]:
    """
    根据统计数据更新敏感词权重（机器学习反馈循环）

    分析申诉通过率和误判率，调整敏感词的风险等级

    Args:
        auto_apply: 是否自动应用建议的等级调整（默认为False，仅生成建议）

    Returns:
        更新结果
    """
    from datetime import timedelta
    from django.utils import timezone
    from apps.admin_panel.models import (
        SensitiveWord,
        SensitiveWordStatistics
    )

    try:
        end_date = timezone.now().date()
        start_date = end_date - timedelta(days=30)

        stats = SensitiveWordStatistics.objects.filter(
            date__gte=start_date,
            date__lte=end_date
        ).values('word').annotate(
            total_hits=db_models.Sum('hit_count'),
            total_appeals=db_models.Sum('appeal_count'),
            total_approved=db_models.Sum('appeal_approved_count'),
            total_false_positives=db_models.Sum('false_positive_count')
        )

        updated_count = 0
        suggestions = []

        for stat in stats:
            word = stat['word']
            total_hits = stat['total_hits'] or 0
            total_appeals = stat['total_appeals'] or 0
            total_approved = stat['total_approved'] or 0

            if total_appeals > 0:
                approval_rate = total_approved / total_appeals
            else:
                approval_rate = 0

            if total_hits >= 10 and approval_rate >= 0.5:
                try:
                    word_obj = SensitiveWord.objects.get(word=word)
                    current_level = word_obj.level
                    suggested_level = None

                    if current_level == 'critical' and approval_rate >= 0.7:
                        suggested_level = 'high'
                    elif current_level == 'high' and approval_rate >= 0.7:
                        suggested_level = 'medium'
                    elif current_level == 'medium' and approval_rate >= 0.8:
                        suggested_level = 'low'

                    if suggested_level and suggested_level != current_level:
                        suggestion = {
                            'word': word,
                            'current_level': current_level,
                            'suggested_level': suggested_level,
                            'reason': f'申诉通过率{approval_rate:.1%}，命中{total_hits}次，建议调整风险等级'
                        }
                        suggestions.append(suggestion)

                        if auto_apply:
                            word_obj.level = suggested_level
                            word_obj.save(update_fields=['level'])
                            updated_count += 1
                            logger.info(f"Auto-updated word '{word}' level: {current_level} -> {suggested_level}")

                except SensitiveWord.DoesNotExist:
                    pass

        logger.info(f"Weight update analysis complete: {len(suggestions)} suggestions, {updated_count} applied")

        return {
            'success': True,
            'updated_count': updated_count,
            'suggestions': suggestions,
            'analyzed_words': len(stats),
            'auto_applied': auto_apply
        }

    except Exception as e:
        logger.error(f"Failed to update sensitive word weights: {str(e)}")
        return {
            'success': False,
            'error': str(e),
            'updated_count': 0
        }


def submit_replacement_feedback(
    replacement_log_id: int,
    user: Any,
    feedback: str,
    appeal_reason: str = None
) -> Dict[str, Any]:
    """
    提交替换日志反馈

    Args:
        replacement_log_id: 替换日志ID
        user: 用户对象
        feedback: 反馈类型 (agree, disagree, report)
        appeal_reason: 申诉理由（如果feedback是disagree或report）

    Returns:
        处理结果
    """
    try:
        from apps.admin_panel.models import ContentReplacementLog, SensitiveWordAppeal

        log = ContentReplacementLog.objects.get(id=replacement_log_id)

        if log.user != user:
            return {
                'success': False,
                'error': '无权操作此日志'
            }

        log.user_feedback = feedback
        log.save(update_fields=['user_feedback'])

        if feedback in ['disagree', 'report'] and appeal_reason:
            for word_info in log.replaced_words:
                SensitiveWordAppeal.objects.create(
                    replacement_log=log,
                    user=user,
                    appeal_reason=appeal_reason,
                    original_word=word_info.get('original', '')
                )

            logger.info(f"Created appeal for replacement log #{replacement_log_id}")

        return {
            'success': True,
            'feedback': feedback,
            'appeal_created': feedback in ['disagree', 'report'] and appeal_reason is not None
        }

    except ContentReplacementLog.DoesNotExist:
        return {
            'success': False,
            'error': '替换日志不存在'
        }
    except Exception as e:
        logger.error(f"Failed to submit replacement feedback: {str(e)}")
        return {
            'success': False,
            'error': str(e)
        }


def get_sensitive_word_trends(
    start_date=None,
    end_date=None,
    category: str = None,
    limit: int = 20
) -> List[Dict]:
    """
    获取敏感词趋势数据

    Args:
        start_date: 开始日期
        end_date: 结束日期
        category: 分类过滤
        limit: 返回数量限制

    Returns:
        趋势数据列表
    """
    from datetime import timedelta
    from django.utils import timezone
    from apps.admin_panel.models import SensitiveWordStatistics

    if end_date is None:
        end_date = timezone.now().date()
    if start_date is None:
        start_date = end_date - timedelta(days=7)

    queryset = SensitiveWordStatistics.objects.filter(
        date__gte=start_date,
        date__lte=end_date
    )

    if category:
        queryset = queryset.filter(category=category)

    trends = queryset.values('word', 'category').annotate(
        total_hits=db_models.Sum('hit_count'),
        total_replaces=db_models.Sum('replace_count'),
        total_blocks=db_models.Sum('block_count'),
        total_appeals=db_models.Sum('appeal_count'),
        total_false_positives=db_models.Sum('false_positive_count')
    ).order_by('-total_hits')[:limit]

    return list(trends)
