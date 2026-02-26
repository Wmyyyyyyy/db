# backend/apps/common/security_middleware.py
"""
安全中间件 - 防止IDOR攻击和恶意访问
"""

from django.core.cache import cache
from django.http import JsonResponse
from django.utils.deprecation import MiddlewareMixin
import time
import logging


logger = logging.getLogger('security')


def safe_cache_get(key, default=None):
    """Read cache defensively to avoid hard-failing requests when Redis is unavailable/misconfigured."""
    try:
        return cache.get(key, default)
    except Exception as error:
        logger.warning("Cache get failed for key=%s, degraded to default. error=%s", key, error)
        return default


def safe_cache_set(key, value, timeout=None):
    """Write cache defensively to avoid hard-failing requests when Redis is unavailable/misconfigured."""
    try:
        cache.set(key, value, timeout)
    except Exception as error:
        logger.warning("Cache set failed for key=%s, skip write. error=%s", key, error)


class RateLimitMiddleware(MiddlewareMixin):
    """
    速率限制中间件 - 防止暴力遍历
    """
    
    def process_request(self, request):
        # 获取客户端IP
        ip = self.get_client_ip(request)
        
        # 检查是否是需要限制的路径
        if self.should_rate_limit(request.path):
            # 生成缓存键
            cache_key = f'rate_limit:{ip}:{request.path}'
            
            # 获取访问记录
            access_times = safe_cache_get(cache_key, [])
            current_time = time.time()
            
            # 清理1分钟前的记录
            access_times = [t for t in access_times if current_time - t < 60]
            
            # 检查是否超过限制（1分钟内最多30次）
            if len(access_times) >= 30:
                return JsonResponse({
                    'code': 429,
                    'message': '请求过于频繁，请稍后再试',
                    'data': None
                }, status=429)
            
            # 记录本次访问
            access_times.append(current_time)
            safe_cache_set(cache_key, access_times, 60)
        
        return None
    
    def get_client_ip(self, request):
        """获取客户端真实IP"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR', '127.0.0.1')
        return ip
    
    def should_rate_limit(self, path):
        """判断是否需要限制"""
        # 对详情页、列表页进行限制
        rate_limit_patterns = [
            '/api/v1/blogs/',
            '/api/v1/dynamics/',
            '/api/v1/users/',
        ]
        return any(path.startswith(pattern) for pattern in rate_limit_patterns)


class SuspiciousAccessMiddleware(MiddlewareMixin):
    """
    可疑访问检测中间件 - 检测遍历行为
    """
    
    def process_request(self, request):
        # 只检测GET请求
        if request.method != 'GET':
            return None
        
        # 获取客户端IP
        ip = self.get_client_ip(request)
        
        # 检查是否是顺序访问（可能是遍历攻击）
        if self.is_sequential_access(request.path, ip):
            # 记录可疑行为
            self.log_suspicious_activity(ip, request.path)
            
            # 可以选择：
            # 1. 返回403禁止访问
            # 2. 返回假数据
            # 3. 增加延迟
            # 4. 仅记录日志
            
            # 这里选择增加延迟
            time.sleep(2)
        
        return None
    
    def get_client_ip(self, request):
        """获取客户端真实IP"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR', '127.0.0.1')
        return ip
    
    def is_sequential_access(self, path, ip):
        """检测是否是顺序访问"""
        import re
        
        # 提取路径中的ID
        match = re.search(r'/(\d+)/?$', path)
        if not match:
            return False
        
        current_id = int(match.group(1))
        
        # 获取该IP最近访问的ID列表
        cache_key = f'access_ids:{ip}'
        recent_ids = safe_cache_get(cache_key, [])
        
        # 检查是否是连续的ID访问
        if len(recent_ids) >= 5:
            # 检查最近5个ID是否连续
            if self.is_consecutive(recent_ids[-5:] + [current_id]):
                return True
        
        # 记录本次访问的ID
        recent_ids.append(current_id)
        # 只保留最近10个
        recent_ids = recent_ids[-10:]
        safe_cache_set(cache_key, recent_ids, 300)  # 5分钟过期
        
        return False
    
    def is_consecutive(self, ids):
        """检查ID列表是否连续"""
        if len(ids) < 2:
            return False
        
        # 检查是否递增或递减
        diffs = [ids[i+1] - ids[i] for i in range(len(ids)-1)]
        
        # 如果差值都是1或-1，说明是连续访问
        return all(d == 1 for d in diffs) or all(d == -1 for d in diffs)
    
    def log_suspicious_activity(self, ip, path):
        """记录可疑活动"""
        message = f'Suspicious sequential access detected: IP={ip}, Path={path}'
        logger.warning(message)
        # 同时打印到控制台以便调试
        print(f"[SECURITY WARNING] {message}")
