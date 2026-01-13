"""
IP地址获取工具
"""


def get_client_ip(request):
    """
    获取客户端真实IP地址
    
    优先级：
    1. X-Forwarded-For (代理/负载均衡)
    2. X-Real-IP (Nginx)
    3. REMOTE_ADDR (直连)
    """
    # 从X-Forwarded-For获取（可能包含多个IP，取第一个）
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        ip = x_forwarded_for.split(',')[0].strip()
        return ip
    
    # 从X-Real-IP获取
    x_real_ip = request.META.get('HTTP_X_REAL_IP')
    if x_real_ip:
        return x_real_ip.strip()
    
    # 从REMOTE_ADDR获取
    remote_addr = request.META.get('REMOTE_ADDR')
    if remote_addr:
        return remote_addr.strip()
    
    return '0.0.0.0'
