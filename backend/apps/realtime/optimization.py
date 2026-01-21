"""
性能优化模块

提供缓存预热、消息批量发送等性能优化功能
"""

import logging
from typing import List, Dict, Any
from django.core.cache import cache
from django.db.models import F, Q
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
from .cache_manager import LikeCountCache, HotContentCache

logger = logging.getLogger(__name__)


class CacheWarmer:
    """缓存预热器"""
    
    @staticmethod
    def warm_hot_content():
        """
        预热热门内容缓存
        
        在系统启动或低峰期预先加载热门内容到缓存
        """
        try:
            logger.info("开始预热热门内容缓存")
            
            # 预热热门博客
            HotContentCache.update_hot_blogs()
            logger.info("热门博客缓存预热完成")
            
            # 预热热门问答
            HotContentCache.update_hot_questions()
            logger.info("热门问答缓存预热完成")
            
            # 预热热门标签
            HotContentCache.update_hot_tags()
            logger.info("热门标签缓存预热完成")
            
            logger.info("热门内容缓存预热完成")
            return True
            
        except Exception as e:
            logger.error(f"预热热门内容缓存失败: {e}")
            return False
    
    @staticmethod
    def warm_like_counts():
        """
        预热点赞计数缓存
        
        加载最近活跃内容的点赞数到缓存
        """
        try:
            logger.info("开始预热点赞计数缓存")
            
            from apps.blogs.models import BlogPost
            from apps.qa.models import Question
            from django.utils import timezone
            from datetime import timedelta
            
            # 获取最近7天的活跃博客
            recent_date = timezone.now() - timedelta(days=7)
            recent_blogs = BlogPost.objects.filter(
                created_at__gte=recent_date,
                status='published'
            ).values_list('id', 'like_count')
            
            # 预热博客点赞数
            for blog_id, like_count in recent_blogs:
                key = LikeCountCache.get_key('blog', blog_id)
                cache.hset(key, 'count', like_count)
                cache.expire(key, 86400)
            
            logger.info(f"预热了 {len(recent_blogs)} 个博客的点赞数")
            
            # 获取最近7天的活跃问答
            recent_questions = Question.objects.filter(
                created_at__gte=recent_date,
                status='active'
            ).values_list('id', 'like_count')
            
            # 预热问答点赞数
            for question_id, like_count in recent_questions:
                key = LikeCountCache.get_key('question', question_id)
                cache.hset(key, 'count', like_count)
                cache.expire(key, 86400)
            
            logger.info(f"预热了 {len(recent_questions)} 个问答的点赞数")
            logger.info("点赞计数缓存预热完成")
            return True
            
        except Exception as e:
            logger.error(f"预热点赞计数缓存失败: {e}")
            return False



class MessageBatcher:
    """消息批量发送器"""
    
    def __init__(self, batch_size: int = 100, flush_interval: float = 1.0):
        """
        初始化批量发送器
        
        Args:
            batch_size: 批量大小
            flush_interval: 刷新间隔（秒）
        """
        self.batch_size = batch_size
        self.flush_interval = flush_interval
        self.messages = []
        self.last_flush_time = None
    
    def add_message(self, channel: str, message: Dict[str, Any]):
        """
        添加消息到批次
        
        Args:
            channel: 频道名称
            message: 消息内容
        """
        import time
        
        self.messages.append({
            'channel': channel,
            'message': message,
        })
        
        # 检查是否需要刷新
        current_time = time.time()
        
        if self.last_flush_time is None:
            self.last_flush_time = current_time
        
        should_flush = (
            len(self.messages) >= self.batch_size or
            (current_time - self.last_flush_time) >= self.flush_interval
        )
        
        if should_flush:
            self.flush()
    
    def flush(self):
        """刷新批次，发送所有消息"""
        if not self.messages:
            return
        
        try:
            import time
            channel_layer = get_channel_layer()
            
            # 按频道分组
            grouped_messages = {}
            for item in self.messages:
                channel = item['channel']
                if channel not in grouped_messages:
                    grouped_messages[channel] = []
                grouped_messages[channel].append(item['message'])
            
            # 批量发送
            for channel, messages in grouped_messages.items():
                for message in messages:
                    async_to_sync(channel_layer.group_send)(channel, message)
            
            logger.info(f"批量发送了 {len(self.messages)} 条消息到 {len(grouped_messages)} 个频道")
            
            # 清空批次
            self.messages = []
            self.last_flush_time = time.time()
            
        except Exception as e:
            logger.error(f"批量发送消息失败: {e}")


class CacheKeyOptimizer:
    """缓存键优化器"""
    
    @staticmethod
    def get_optimized_key(app: str, model: str, action: str, id: Any = None, **params) -> str:
        """
        生成优化的缓存键
        
        使用短键名和哈希值减少内存占用
        
        Args:
            app: 应用名称
            model: 模型名称
            action: 操作名称
            id: 对象ID
            **params: 额外参数
        
        Returns:
            str: 优化的缓存键
        """
        # 使用短键名映射
        app_map = {
            'blogs': 'b',
            'qa': 'q',
            'users': 'u',
            'interactions': 'i',
            'notifications': 'n',
        }
        
        action_map = {
            'likes': 'l',
            'views': 'v',
            'comments': 'c',
            'hot': 'h',
            'list': 'ls',
            'detail': 'd',
        }
        
        # 构建短键名
        app_short = app_map.get(app, app[:2])
        action_short = action_map.get(action, action[:2])
        
        parts = [app_short, model[:2], action_short]
        
        if id is not None:
            parts.append(str(id))
        
        # 添加参数哈希
        if params:
            import hashlib
            param_str = ':'.join(f"{k}={v}" for k, v in sorted(params.items()))
            param_hash = hashlib.md5(param_str.encode()).hexdigest()[:8]
            parts.append(param_hash)
        
        return ':'.join(parts)
    
    @staticmethod
    def analyze_key_usage():
        """
        分析缓存键使用情况
        
        Returns:
            dict: 键使用统计
        """
        try:
            redis_client = cache.client.get_client()
            
            # 获取所有键
            all_keys = redis_client.keys('*')
            
            # 按前缀分组统计
            prefix_stats = {}
            total_memory = 0
            
            for key in all_keys:
                # 获取键的内存占用
                memory = redis_client.memory_usage(key) or 0
                total_memory += memory
                
                # 提取前缀
                prefix = key.decode().split(':')[0] if isinstance(key, bytes) else key.split(':')[0]
                
                if prefix not in prefix_stats:
                    prefix_stats[prefix] = {
                        'count': 0,
                        'memory': 0,
                    }
                
                prefix_stats[prefix]['count'] += 1
                prefix_stats[prefix]['memory'] += memory
            
            # 计算百分比
            for prefix, stats in prefix_stats.items():
                stats['memory_percent'] = (stats['memory'] / total_memory * 100) if total_memory > 0 else 0
                stats['memory_human'] = f"{stats['memory'] / 1024:.2f} KB"
            
            return {
                'total_keys': len(all_keys),
                'total_memory': total_memory,
                'total_memory_human': f"{total_memory / 1024 / 1024:.2f} MB",
                'prefix_stats': prefix_stats,
            }
            
        except Exception as e:
            logger.error(f"分析缓存键使用情况失败: {e}")
            return {}


class MessageOptimizer:
    """WebSocket消息优化器"""
    
    @staticmethod
    def compress_message(message: Dict[str, Any]) -> Dict[str, Any]:
        """
        压缩消息内容
        
        移除不必要的字段，使用短键名
        
        Args:
            message: 原始消息
        
        Returns:
            dict: 压缩后的消息
        """
        # 字段映射
        field_map = {
            'type': 't',
            'data': 'd',
            'user_id': 'uid',
            'content_id': 'cid',
            'content_type': 'ct',
            'like_count': 'lc',
            'comment_count': 'cc',
            'view_count': 'vc',
            'created_at': 'ca',
            'updated_at': 'ua',
        }
        
        compressed = {}
        
        for key, value in message.items():
            # 使用短键名
            short_key = field_map.get(key, key)
            
            # 递归压缩嵌套字典
            if isinstance(value, dict):
                compressed[short_key] = MessageOptimizer.compress_message(value)
            else:
                compressed[short_key] = value
        
        return compressed
    
    @staticmethod
    def decompress_message(message: Dict[str, Any]) -> Dict[str, Any]:
        """
        解压缩消息内容
        
        Args:
            message: 压缩的消息
        
        Returns:
            dict: 解压后的消息
        """
        # 反向映射
        field_map = {
            't': 'type',
            'd': 'data',
            'uid': 'user_id',
            'cid': 'content_id',
            'ct': 'content_type',
            'lc': 'like_count',
            'cc': 'comment_count',
            'vc': 'view_count',
            'ca': 'created_at',
            'ua': 'updated_at',
        }
        
        decompressed = {}
        
        for key, value in message.items():
            # 使用完整键名
            full_key = field_map.get(key, key)
            
            # 递归解压嵌套字典
            if isinstance(value, dict):
                decompressed[full_key] = MessageOptimizer.decompress_message(value)
            else:
                decompressed[full_key] = value
        
        return decompressed
