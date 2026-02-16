"""
Celery定时任务模块

提供后台定时任务，包括：
- 点赞数同步任务
- 热门内容更新任务
- 缓存清理任务
"""

import logging
from celery import shared_task
from django.utils import timezone
from .cache_manager import LikeCountCache

logger = logging.getLogger(__name__)


@shared_task(bind=True, name='apps.realtime.tasks.sync_like_counts_to_db')
def sync_like_counts_to_db(self):
    """
    同步点赞数从Redis到数据库
    
    定时任务，每5分钟执行一次，将Redis中缓存的点赞数同步到数据库。
    这样可以减少数据库写入压力，同时保证数据最终一致性。
    
    Returns:
        dict: 同步统计信息 {'success': int, 'failed': int, 'total': int}
    """
    try:
        logger.info('开始同步点赞数到数据库')
        start_time = timezone.now()
        
        # 调用 LikeCountCache 的批量同步方法
        stats = LikeCountCache.sync_all_to_db()
        
        # 计算耗时
        elapsed = (timezone.now() - start_time).total_seconds()
        
        # 记录统计信息
        logger.info(
            f'点赞数同步完成: '
            f'成功={stats["success"]}, '
            f'失败={stats["failed"]}, '
            f'总数={stats["total"]}, '
            f'耗时={elapsed:.2f}秒'
        )
        
        # 如果有失败的，记录警告
        if stats['failed'] > 0:
            logger.warning(
                f'点赞数同步有 {stats["failed"]} 个失败，'
                f'失败率={stats["failed"]/stats["total"]*100:.2f}%'
            )
        
        return stats
        
    except Exception as e:
        logger.error(f'点赞数同步任务失败: {e}', exc_info=True)
        # 重试任务（最多3次，每次延迟60秒）
        raise self.retry(exc=e, countdown=60, max_retries=3)


@shared_task(name='apps.realtime.tasks.cleanup_expired_cache')
def cleanup_expired_cache():
    """
    清理过期缓存
    
    定时任务，每小时执行一次，清理已过期但未被自动删除的缓存。
    
    Returns:
        dict: 清理统计信息 {'cleaned': int}
    """
    try:
        logger.info('开始清理过期缓存')
        
        # 这里可以添加具体的清理逻辑
        # 例如：清理超过7天未访问的缓存键
        
        cleaned_count = 0
        
        logger.info(f'过期缓存清理完成: 清理数量={cleaned_count}')
        
        return {'cleaned': cleaned_count}
        
    except Exception as e:
        logger.error(f'清理过期缓存任务失败: {e}', exc_info=True)
        return {'cleaned': 0, 'error': str(e)}


@shared_task(name='apps.realtime.tasks.verify_cache_consistency')
def verify_cache_consistency():
    """
    验证缓存数据一致性
    
    定时任务，每天执行一次，检查Redis缓存与数据库数据的一致性。
    如果发现不一致，自动修复（以数据库为准）。
    
    Returns:
        dict: 验证统计信息 {'checked': int, 'inconsistent': int, 'fixed': int}
    """
    try:
        logger.info('开始验证缓存数据一致性')
        
        stats = {
            'checked': 0,
            'inconsistent': 0,
            'fixed': 0
        }
        
        # 检查博客点赞数
        from apps.blogs.models import BlogPost
        
        # 只检查最近更新的100篇博客
        blogs = BlogPost.objects.filter(
            status='published'
        ).order_by('-updated_at')[:100]
        
        for blog in blogs:
            stats['checked'] += 1
            
            # 获取缓存中的点赞数
            cache_count = LikeCountCache.get_count('blog', blog.id)
            
            # 获取数据库中的点赞数
            db_count = blog.like_count
            
            # 如果不一致，修复
            if cache_count != db_count:
                stats['inconsistent'] += 1
                logger.warning(
                    f'发现数据不一致: blog_id={blog.id}, '
                    f'cache={cache_count}, db={db_count}'
                )
                
                # 以数据库为准，更新缓存
                if LikeCountCache.set_count('blog', blog.id, db_count):
                    stats['fixed'] += 1
                    logger.info(f'已修复: blog_id={blog.id}, 设置为 {db_count}')
        
        logger.info(
            f'缓存一致性验证完成: '
            f'检查={stats["checked"]}, '
            f'不一致={stats["inconsistent"]}, '
            f'已修复={stats["fixed"]}'
        )
        
        return stats
        
    except Exception as e:
        logger.error(f'验证缓存一致性任务失败: {e}', exc_info=True)
        return {'checked': 0, 'inconsistent': 0, 'fixed': 0, 'error': str(e)}


@shared_task(name='apps.realtime.tasks.update_cache_stats')
def update_cache_stats():
    """
    更新缓存统计信息
    
    定时任务，每10分钟执行一次，收集和记录缓存使用统计。
    
    Returns:
        dict: 缓存统计信息
    """
    try:
        from .cache_manager import CacheStats
        
        logger.info('开始更新缓存统计信息')
        
        # 获取缓存统计
        stats = CacheStats.get_info()
        
        # 检查健康状态
        is_healthy = CacheStats.check_health()
        stats['is_healthy'] = is_healthy
        
        if not is_healthy:
            logger.error('Redis缓存健康检查失败')
        else:
            logger.info(
                f'缓存统计: '
                f'内存使用={stats.get("used_memory", "N/A")}, '
                f'命中率={stats.get("hit_rate", 0):.2%}, '
                f'连接数={stats.get("connected_clients", 0)}'
            )
        
        return stats
        
    except Exception as e:
        logger.error(f'更新缓存统计任务失败: {e}', exc_info=True)
        return {'error': str(e), 'is_healthy': False}



@shared_task(bind=True, name='apps.realtime.tasks.verify_data_consistency')
def verify_data_consistency(self):
    """
    验证数据一致性任务
    
    定期检查Redis缓存和数据库之间的数据一致性，
    发现不一致时自动修复。
    
    Returns:
        dict: 校验结果统计
    """
    try:
        logger.info('开始验证数据一致性')
        from .fault_tolerance import DataConsistencyChecker
        
        # 校验博客点赞数
        blog_result = DataConsistencyChecker.batch_verify_consistency('blog', limit=100)
        logger.info(f'博客点赞数校验结果: {blog_result}')
        
        # 校验问答点赞数
        question_result = DataConsistencyChecker.batch_verify_consistency('question', limit=100)
        logger.info(f'问答点赞数校验结果: {question_result}')
        
        # 汇总结果
        total_result = {
            'blog': blog_result,
            'question': question_result,
            'checked_at': timezone.now().isoformat(),
        }
        
        logger.info('数据一致性验证完成')
        return total_result
        
    except Exception as e:
        logger.error(f'验证数据一致性失败: {e}')
        raise self.retry(exc=e, countdown=300, max_retries=3)


@shared_task(bind=True, name='apps.realtime.tasks.warm_cache')
def warm_cache(self):
    """
    缓存预热任务
    
    在系统启动或低峰期预先加载热门内容到缓存，
    提升用户访问速度。
    
    Returns:
        dict: 预热结果
    """
    try:
        logger.info('开始缓存预热')
        from .optimization import CacheWarmer
        
        # 预热热门内容
        hot_content_success = CacheWarmer.warm_hot_content()
        
        # 预热点赞计数
        like_counts_success = CacheWarmer.warm_like_counts()
        
        result = {
            'hot_content': 'success' if hot_content_success else 'failed',
            'like_counts': 'success' if like_counts_success else 'failed',
            'warmed_at': timezone.now().isoformat(),
        }
        
        logger.info(f'缓存预热完成: {result}')
        return result
        
    except Exception as e:
        logger.error(f'缓存预热失败: {e}')
        raise self.retry(exc=e, countdown=300, max_retries=3)


@shared_task(bind=True, name='apps.realtime.tasks.check_redis_health')
def check_redis_health(self):
    """
    Redis健康检查任务
    
    定期检查Redis服务状态，发现异常时发送告警。
    
    Returns:
        dict: 健康检查结果
    """
    try:
        from .monitoring import RedisMonitor
        
        health_status = RedisMonitor.get_health_status()
        
        # 如果状态异常，记录错误
        if health_status['status'] == 'error':
            logger.error(f'Redis健康检查失败: {health_status}')
        elif health_status['status'] == 'warning':
            logger.warning(f'Redis健康检查警告: {health_status}')
        else:
            logger.info('Redis健康检查正常')
        
        return health_status
        
    except Exception as e:
        logger.error(f'Redis健康检查失败: {e}')
        raise self.retry(exc=e, countdown=60, max_retries=3)


@shared_task(bind=True, name='apps.realtime.tasks.cleanup_expired_cache')
def cleanup_expired_cache(self):
    """
    清理过期缓存任务
    
    定期清理长时间未使用的缓存键，释放内存。
    
    Returns:
        dict: 清理结果
    """
    try:
        logger.info('开始清理过期缓存')
        from django.core.cache import cache
        
        # 获取Redis客户端
        redis_client = cache.client.get_client()
        
        # 清理策略：删除超过7天未访问的键
        # 注意：这需要Redis配置了maxmemory-policy
        
        # 获取所有键
        all_keys = redis_client.keys('*')
        cleaned_count = 0
        
        for key in all_keys:
            try:
                # 获取键的空闲时间（秒）
                idle_time = redis_client.object('idletime', key)
                
                # 如果超过7天未访问，删除
                if idle_time and idle_time > 7 * 24 * 3600:
                    redis_client.delete(key)
                    cleaned_count += 1
                    
            except Exception as e:
                # 某些键可能无法获取空闲时间，跳过
                continue
        
        result = {
            'cleaned_count': cleaned_count,
            'total_keys': len(all_keys),
            'cleaned_at': timezone.now().isoformat(),
        }
        
        logger.info(f'清理过期缓存完成: {result}')
        return result
        
    except Exception as e:
        logger.error(f'清理过期缓存失败: {e}')
        raise self.retry(exc=e, countdown=300, max_retries=3)
