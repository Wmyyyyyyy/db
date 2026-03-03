"""
Realtime application tests.
"""

import pytest
from django.core.cache import cache
from django.urls import reverse
from rest_framework import status


@pytest.mark.django_db
class TestRedisHealthCheck:
    """Redis 健康检查测试"""
    
    def test_redis_health_check_success(self, admin_client):
        """测试 Redis 健康检查成功"""
        url = reverse('realtime:redis-health')
        response = admin_client.get(url)
        
        assert response.status_code == status.HTTP_200_OK
        assert response.data['code'] == 200
        assert response.data['data']['status'] == 'healthy'
    
    def test_redis_health_check_requires_admin(self, api_client):
        """测试 Redis 健康检查需要管理员权限"""
        url = reverse('realtime:redis-health')
        response = api_client.get(url)
        
        assert response.status_code == status.HTTP_403_FORBIDDEN


@pytest.mark.django_db
class TestRedisStats:
    """Redis 统计信息测试"""
    
    def test_get_redis_stats(self, admin_client):
        """测试获取 Redis 统计信息"""
        url = reverse('realtime:redis-stats')
        response = admin_client.get(url)
        
        assert response.status_code == status.HTTP_200_OK
        assert response.data['code'] == 200
        assert 'used_memory' in response.data['data']
        assert 'connected_clients' in response.data['data']
        assert 'hit_rate' in response.data['data']


@pytest.mark.django_db
class TestClearCache:
    """清除缓存测试"""
    
    def test_clear_cache_with_pattern(self, admin_client):
        """测试按模式清除缓存"""
        # 设置测试缓存
        cache.set('test:key1', 'value1')
        cache.set('test:key2', 'value2')
        cache.set('other:key', 'value')
        
        url = reverse('realtime:clear-cache')
        response = admin_client.post(url, {'pattern': 'test:*'})
        
        assert response.status_code == status.HTTP_200_OK
        assert response.data['code'] == 200
        
        # 验证缓存已清除
        assert cache.get('test:key1') is None
        assert cache.get('test:key2') is None
        assert cache.get('other:key') is not None
    
    def test_clear_all_cache(self, admin_client):
        """测试清除所有缓存"""
        # 设置测试缓存
        cache.set('key1', 'value1')
        cache.set('key2', 'value2')
        
        url = reverse('realtime:clear-cache')
        response = admin_client.post(url)
        
        assert response.status_code == status.HTTP_200_OK
        assert response.data['code'] == 200
        
        # 验证所有缓存已清除
        assert cache.get('key1') is None
        assert cache.get('key2') is None


class TestCacheBasics:
    """缓存基础功能测试"""
    
    def test_cache_set_and_get(self):
        """测试缓存设置和获取"""
        cache.set('test_key', 'test_value', 60)
        value = cache.get('test_key')
        assert value == 'test_value'
    
    def test_cache_delete(self):
        """测试缓存删除"""
        cache.set('test_key', 'test_value')
        cache.delete('test_key')
        value = cache.get('test_key')
        assert value is None
    
    def test_cache_expiry(self):
        """测试缓存过期"""
        import time
        cache.set('test_key', 'test_value', 1)  # 1秒过期
        time.sleep(2)
        value = cache.get('test_key')
        assert value is None
