"""
自定义中间件
"""

import json
import logging
from django.conf import settings
from django.utils import timezone

logger = logging.getLogger(__name__)


class SecurityHeadersMiddleware:
    """
    安全头中间件
    
    添加各种安全相关的HTTP响应头
    """
    
    def __init__(self, get_response):
        self.get_response = get_response
    
    def __call__(self, request):
        response = self.get_response(request)
        
        # Content Security Policy
        if hasattr(settings, 'CSP_DEFAULT_SRC'):
            csp_directives = []
            
            # default-src
            if hasattr(settings, 'CSP_DEFAULT_SRC'):
                csp_directives.append(f"default-src {' '.join(settings.CSP_DEFAULT_SRC)}")
            
            # script-src
            if hasattr(settings, 'CSP_SCRIPT_SRC'):
                csp_directives.append(f"script-src {' '.join(settings.CSP_SCRIPT_SRC)}")
            
            # style-src
            if hasattr(settings, 'CSP_STYLE_SRC'):
                csp_directives.append(f"style-src {' '.join(settings.CSP_STYLE_SRC)}")
            
            # img-src
            if hasattr(settings, 'CSP_IMG_SRC'):
                csp_directives.append(f"img-src {' '.join(settings.CSP_IMG_SRC)}")
            
            # font-src
            if hasattr(settings, 'CSP_FONT_SRC'):
                csp_directives.append(f"font-src {' '.join(settings.CSP_FONT_SRC)}")
            
            # connect-src
            if hasattr(settings, 'CSP_CONNECT_SRC'):
                csp_directives.append(f"connect-src {' '.join(settings.CSP_CONNECT_SRC)}")
            
            # frame-ancestors
            if hasattr(settings, 'CSP_FRAME_ANCESTORS'):
                csp_directives.append(f"frame-ancestors {' '.join(settings.CSP_FRAME_ANCESTORS)}")
            
            # base-uri
            if hasattr(settings, 'CSP_BASE_URI'):
                csp_directives.append(f"base-uri {' '.join(settings.CSP_BASE_URI)}")
            
            # form-action
            if hasattr(settings, 'CSP_FORM_ACTION'):
                csp_directives.append(f"form-action {' '.join(settings.CSP_FORM_ACTION)}")
            
            if csp_directives:
                response['Content-Security-Policy'] = '; '.join(csp_directives)
        
        # X-Content-Type-Options
        response['X-Content-Type-Options'] = 'nosniff'
        
        # X-Frame-Options
        response['X-Frame-Options'] = 'DENY'
        
        # X-XSS-Protection (虽然现代浏览器已弃用，但为了兼容性保留)
        response['X-XSS-Protection'] = '1; mode=block'
        
        # Referrer-Policy
        response['Referrer-Policy'] = 'strict-origin-when-cross-origin'
        
        # Permissions-Policy (替代Feature-Policy)
        response['Permissions-Policy'] = 'geolocation=(), microphone=(), camera=()'
        
        return response


class RequestLoggingMiddleware:
    """
    请求日志中间件
    
    记录所有API请求（用于审计和调试）
    """
    
    def __init__(self, get_response):
        self.get_response = get_response
    
    def __call__(self, request):
        # 记录请求信息（可以根据需要扩展）
        # 注意：不要记录敏感信息如密码、令牌等
        
        response = self.get_response(request)
        
        # 可以在这里记录响应信息
        
        return response


class AdminOperationLogMiddleware:
    """
    管理员操作日志中间件
    
    自动记录所有管理员操作到OperationLog表
    """
    
    def __init__(self, get_response):
        self.get_response = get_response
    
    def __call__(self, request):
        # 在请求处理前记录请求信息
        should_log = self._should_log_request(request)
        
        if should_log:
            # 记录请求开始时间和基本信息
            request._admin_log_info = {
                'start_time': timezone.now(),
                'method': request.method,
                'path': request.path,
                'ip_address': self._get_client_ip(request),
                'user': request.user if hasattr(request, 'user') and request.user.is_authenticated else None
            }
        
        response = self.get_response(request)
        
        # 在请求处理后记录操作日志
        if should_log and hasattr(request, '_admin_log_info'):
            self._log_admin_operation(request, response)
        
        return response
    
    def _should_log_request(self, request):
        """
        判断是否需要记录此请求
        
        Args:
            request: Django请求对象
            
        Returns:
            bool: 是否需要记录
        """
        # 只记录管理员API请求
        if not request.path.startswith('/api/v1/admin/'):
            return False
        
        # 排除登录接口（避免重复记录）
        if request.path == '/api/v1/admin/auth/login':
            return False
        
        # 排除GET请求的统计和列表接口（减少日志量）
        if request.method == 'GET':
            # 排除统计接口
            if '/statistics/' in request.path:
                return False
            # 排除纯查询的列表接口
            if request.path.endswith(('/users', '/blogs', '/questions', '/comments', '/columns', '/tags', '/logs')):
                return False
            # 排除详情接口
            if any(pattern in request.path for pattern in ['/users/', '/blogs/', '/questions/', '/comments/', '/columns/', '/tags/']):
                # 检查是否是详情接口（路径中包含数字ID）
                import re
                if re.search(r'/\d+/?$', request.path):
                    return False
        
        return True
    
    def _get_client_ip(self, request):
        """
        获取客户端IP地址
        
        Args:
            request: Django请求对象
            
        Returns:
            str: IP地址
        """
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0].strip()
        else:
            ip = request.META.get('REMOTE_ADDR', '')
        return ip
    
    def _log_admin_operation(self, request, response):
        """
        记录管理员操作日志
        
        Args:
            request: Django请求对象
            response: Django响应对象
        """
        try:
            log_info = request._admin_log_info
            
            # 只记录已认证的管理员用户操作
            if not log_info['user'] or log_info['user'].role != 'admin':
                return
            
            # 只记录成功的操作（2xx状态码）
            if not (200 <= response.status_code < 300):
                return
            
            # 解析操作类型和目标
            action_type, target_type, target_id, description = self._parse_operation(request, response)
            
            if action_type:
                # 导入OperationLog模型（避免循环导入）
                from apps.admin_panel.models import OperationLog
                
                # 创建操作日志记录
                OperationLog.objects.create(
                    operator=log_info['user'],
                    action_type=action_type,
                    target_type=target_type,
                    target_id=target_id,
                    description=description,
                    ip_address=log_info['ip_address']
                )
                
                logger.info(f"Admin operation logged: {log_info['user'].username} - {action_type}")
        
        except Exception as e:
            # 记录日志失败不应该影响正常请求
            logger.error(f"Failed to log admin operation: {str(e)}")
    
    def _parse_operation(self, request, response):
        """
        解析操作类型和目标信息
        
        Args:
            request: Django请求对象
            response: Django响应对象
            
        Returns:
            tuple: (action_type, target_type, target_id, description)
        """
        method = request.method
        path = request.path
        
        # 解析路径中的ID
        path_parts = [part for part in path.split('/') if part]
        
        try:
            # 用户管理操作
            if '/admin/users/' in path:
                if method == 'POST' and path.endswith('/disable'):
                    user_id = self._extract_id_from_path(path, 'users')
                    return 'disable_user', 'user', user_id, f'禁用用户 ID: {user_id}'
                elif method == 'POST' and path.endswith('/enable'):
                    user_id = self._extract_id_from_path(path, 'users')
                    return 'enable_user', 'user', user_id, f'启用用户 ID: {user_id}'
                elif method == 'DELETE':
                    user_id = self._extract_id_from_path(path, 'users')
                    return 'delete_user', 'user', user_id, f'删除用户 ID: {user_id}'
                elif method == 'POST' and path.endswith('/reset-password'):
                    user_id = self._extract_id_from_path(path, 'users')
                    return 'reset_password', 'user', user_id, f'重置用户密码 ID: {user_id}'
            
            # 博客管理操作
            elif '/admin/blogs/' in path:
                if method == 'DELETE':
                    blog_id = self._extract_id_from_path(path, 'blogs')
                    return 'delete_blog', 'blog', blog_id, f'删除博客 ID: {blog_id}'
                elif method == 'POST' and path.endswith('/restore'):
                    blog_id = self._extract_id_from_path(path, 'blogs')
                    return 'restore_blog', 'blog', blog_id, f'恢复博客 ID: {blog_id}'
            
            # 问题管理操作
            elif '/admin/questions/' in path:
                if method == 'DELETE':
                    question_id = self._extract_id_from_path(path, 'questions')
                    return 'delete_question', 'question', question_id, f'删除问题 ID: {question_id}'
            
            # 评论管理操作
            elif '/admin/comments/' in path:
                if method == 'DELETE':
                    comment_id = self._extract_id_from_path(path, 'comments')
                    return 'delete_comment', 'comment', comment_id, f'删除评论 ID: {comment_id}'
            
            # 专栏管理操作
            elif '/admin/columns/' in path:
                if method == 'POST' and path.endswith('/recommend'):
                    column_id = self._extract_id_from_path(path, 'columns')
                    return 'recommend_column', 'column', column_id, f'推荐专栏 ID: {column_id}'
                elif method == 'POST' and path.endswith('/unrecommend'):
                    column_id = self._extract_id_from_path(path, 'columns')
                    return 'unrecommend_column', 'column', column_id, f'取消推荐专栏 ID: {column_id}'
            
            # 标签管理操作
            elif '/admin/tags/' in path:
                if method == 'POST' and '/admin/tags' == path:
                    return 'create_tag', 'tag', None, '创建标签'
                elif method == 'PUT':
                    tag_id = self._extract_id_from_path(path, 'tags')
                    return 'update_tag', 'tag', tag_id, f'更新标签 ID: {tag_id}'
                elif method == 'DELETE':
                    tag_id = self._extract_id_from_path(path, 'tags')
                    return 'delete_tag', 'tag', tag_id, f'删除标签 ID: {tag_id}'
                elif method == 'POST' and path.endswith('/merge'):
                    source_tag_id = self._extract_id_from_path(path, 'tags')
                    # 尝试从请求体中获取目标标签ID
                    target_tag_id = None
                    try:
                        if hasattr(request, 'body') and request.body:
                            body_data = json.loads(request.body.decode('utf-8'))
                            target_tag_id = body_data.get('target_tag_id')
                    except:
                        pass
                    description = f'合并标签 {source_tag_id} 到 {target_tag_id}' if target_tag_id else f'合并标签 ID: {source_tag_id}'
                    return 'merge_tag', 'tag', source_tag_id, description
            
            # 系统配置操作
            elif path == '/api/v1/admin/configs' and method == 'PUT':
                return 'update_system_config', 'system_config', None, '更新系统配置'
            
            # 公告管理操作（为将来的功能预留）
            elif '/admin/announcements/' in path:
                if method == 'POST' and '/admin/announcements' == path:
                    return 'create_announcement', 'announcement', None, '创建公告'
                elif method == 'PUT':
                    announcement_id = self._extract_id_from_path(path, 'announcements')
                    return 'update_announcement', 'announcement', announcement_id, f'更新公告 ID: {announcement_id}'
                elif method == 'DELETE':
                    announcement_id = self._extract_id_from_path(path, 'announcements')
                    return 'delete_announcement', 'announcement', announcement_id, f'删除公告 ID: {announcement_id}'
                elif method == 'POST' and path.endswith('/publish'):
                    announcement_id = self._extract_id_from_path(path, 'announcements')
                    return 'publish_announcement', 'announcement', announcement_id, f'发布公告 ID: {announcement_id}'
            
            # 举报处理操作（为将来的功能预留）
            elif '/admin/reports/' in path:
                if method == 'POST' and path.endswith('/handle'):
                    report_id = self._extract_id_from_path(path, 'reports')
                    return 'handle_report', 'report', report_id, f'处理举报 ID: {report_id}'
        
        except Exception as e:
            logger.warning(f"Failed to parse operation from path {path}: {str(e)}")
        
        return None, None, None, None
    
    def _extract_id_from_path(self, path, resource_type):
        """
        从路径中提取资源ID
        
        Args:
            path: URL路径
            resource_type: 资源类型（如 'users', 'blogs'）
            
        Returns:
            int: 资源ID，如果提取失败返回None
        """
        try:
            path_parts = [part for part in path.split('/') if part]
            
            # 查找资源类型在路径中的位置
            if resource_type in path_parts:
                resource_index = path_parts.index(resource_type)
                # ID通常在资源类型的下一个位置
                if resource_index + 1 < len(path_parts):
                    id_part = path_parts[resource_index + 1]
                    # 检查是否为数字ID
                    if id_part.isdigit():
                        return int(id_part)
        except (ValueError, IndexError):
            pass
        
        return None

