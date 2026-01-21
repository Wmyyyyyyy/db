# Realtime Application

## 概述

`apps/realtime` 应用负责系统的实时通信和缓存功能，包括：

- **Redis 缓存管理**: 提供高性能的数据缓存服务
- **WebSocket 实时通信**: 支持实时通知推送和互动反馈
- **Celery 异步任务**: 处理后台任务和定时任务

## 目录结构

```
apps/realtime/
├── __init__.py           # 应用初始化
├── apps.py               # 应用配置
├── models.py             # 数据模型（暂无）
├── views.py              # API 视图
├── urls.py               # URL 路由
├── admin.py              # 管理后台（暂无）
├── tests.py              # 单元测试
├── consumers.py          # WebSocket Consumers
├── routing.py            # WebSocket 路由
├── cache_manager.py      # 缓存管理器（待实现）
├── services.py           # 实时服务（待实现）
├── tasks.py              # Celery 任务（待实现）
└── README.md             # 本文档
```

## 功能模块

### 1. Redis 缓存管理

提供统一的缓存接口和管理功能：

- **缓存键管理**: 统一的键命名规范
- **缓存策略**: 支持多种缓存策略（LRU、TTL等）
- **缓存监控**: 提供缓存使用情况和性能指标

**API 接口**:
- `GET /api/v1/realtime/redis/health/` - Redis 健康检查
- `GET /api/v1/realtime/redis/stats/` - Redis 统计信息
- `POST /api/v1/realtime/redis/clear/` - 清除缓存

### 2. WebSocket 实时通信

支持实时消息推送和双向通信：

- **通知推送**: 实时推送系统通知给用户
- **互动更新**: 实时更新点赞、评论等互动数据
- **在线状态**: 管理用户在线状态

**WebSocket 端点**:
- `ws://localhost:8000/ws/notifications/` - 用户通知频道
- `ws://localhost:8000/ws/content/<type>/<id>/` - 内容互动频道

### 3. Celery 异步任务

处理后台任务和定时任务：

- **缓存同步**: 定期同步 Redis 缓存到数据库
- **热门内容更新**: 定期更新热门内容排行
- **会话清理**: 清理过期的用户会话

## 配置说明

### Redis 配置

在 `config/settings/base.py` 中配置：

```python
CACHES = {
    'default': {
        'BACKEND': 'django_redis.cache.RedisCache',
        'LOCATION': 'redis://redis:6379/1',
        'OPTIONS': {
            'CLIENT_CLASS': 'django_redis.client.DefaultClient',
        }
    }
}
```

### Channels 配置

```python
ASGI_APPLICATION = 'config.asgi.application'

CHANNEL_LAYERS = {
    'default': {
        'BACKEND': 'channels_redis.core.RedisChannelLayer',
        'CONFIG': {
            'hosts': [('redis', 6379)],
        },
    },
}
```

### Celery 配置

```python
CELERY_BROKER_URL = 'redis://redis:6379/0'
CELERY_RESULT_BACKEND = 'redis://redis:6379/0'

CELERY_BEAT_SCHEDULE = {
    'sync-like-counts': {
        'task': 'apps.realtime.tasks.sync_like_counts',
        'schedule': 300.0,  # 每5分钟
    },
}
```

## 使用示例

### 缓存使用

```python
from django.core.cache import cache

# 设置缓存
cache.set('key', 'value', timeout=3600)

# 获取缓存
value = cache.get('key')

# 删除缓存
cache.delete('key')
```

### WebSocket 连接

```javascript
// 前端连接示例
const ws = new WebSocket('ws://localhost:8000/ws/notifications/?token=YOUR_JWT_TOKEN')

ws.onopen = () => {
  console.log('WebSocket 连接成功')
}

ws.onmessage = (event) => {
  const message = JSON.parse(event.data)
  console.log('收到消息:', message)
}
```

### 发送实时通知

```python
from apps.realtime.services import RealtimeService

# 发送通知给用户
RealtimeService.send_notification(
    user_id=123,
    notification_data={
        'id': 1,
        'title': '新通知',
        'content': '您有一条新消息'
    }
)
```

## 测试

运行测试：

```bash
# 运行所有测试
pytest apps/realtime/tests.py

# 运行特定测试类
pytest apps/realtime/tests.py::TestRedisHealthCheck

# 运行特定测试方法
pytest apps/realtime/tests.py::TestRedisHealthCheck::test_redis_health_check_success
```

## 开发计划

### 已完成
- ✅ 应用基础结构创建
- ✅ Redis 配置和连接测试
- ✅ WebSocket Consumer 基础实现
- ✅ Celery 配置

### 进行中
- 🔄 缓存管理器实现
- 🔄 实时服务实现
- 🔄 Celery 任务实现

### 待开发
- ⏳ 前端 WebSocket 客户端集成
- ⏳ 缓存监控和告警
- ⏳ 性能优化和压力测试

## 注意事项

1. **认证**: 所有 WebSocket 连接必须提供有效的 JWT token
2. **权限**: Redis 管理接口仅限管理员访问
3. **性能**: 合理设置缓存过期时间，避免内存溢出
4. **监控**: 定期检查 Redis 使用情况和性能指标
5. **容错**: 实现缓存降级策略，确保 Redis 故障时系统可用

## 相关文档

- [Redis和WebSocket集成设计文档](../../../.kiro/specs/redis-websocket-integration/design.md)
- [任务列表](../../../.kiro/specs/redis-websocket-integration/tasks.md)
- [实施进度](../../../.kiro/specs/redis-websocket-integration/IMPLEMENTATION_PROGRESS.md)

## 维护者

- 后端开发团队
- 最后更新: 2026-01-21
