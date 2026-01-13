# Redis Docker配置

## 概述

本目录包含Redis缓存服务的Docker配置文件。

## 文件说明

### redis.conf

开发环境Redis配置文件。

**特点**:
- 启用AOF持久化
- 内存限制：256MB
- 保护模式关闭（便于开发）
- 无密码认证

### redis.prod.conf

生产环境Redis配置文件。

**特点**:
- 启用AOF持久化
- 内存限制：2GB
- 保护模式启用
- 必须设置密码
- 禁用危险命令
- 启用IO线程优化

## 使用方法

### Docker Compose配置

**开发环境**:
```yaml
services:
  redis:
    image: redis:7-alpine
    command: redis-server /usr/local/etc/redis/redis.conf
    volumes:
      - redis_data:/data
      - ./docker/redis/redis.conf:/usr/local/etc/redis/redis.conf
    ports:
      - "6379:6379"
```

**生产环境**:
```yaml
services:
  redis:
    image: redis:7-alpine
    command: redis-server /usr/local/etc/redis/redis.conf --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
      - ./docker/redis/redis.prod.conf:/usr/local/etc/redis/redis.conf
    environment:
      - REDIS_PASSWORD=${REDIS_PASSWORD}
    restart: always
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 30s
      timeout: 10s
      retries: 3
```

### 环境变量

**开发环境** (.env.development):
```bash
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_DB=0
REDIS_URL=redis://redis:6379/0
```

**生产环境** (.env.production):
```bash
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_DB=0
REDIS_PASSWORD=<strong_password>
REDIS_URL=redis://:${REDIS_PASSWORD}@redis:6379/0
```

## 持久化策略

### RDB快照

**触发条件**:
- 15分钟内至少1个key变化
- 5分钟内至少10个key变化
- 1分钟内至少10000个key变化

**优点**:
- 文件小，恢复快
- 对性能影响小

**缺点**:
- 可能丢失最后一次快照后的数据

### AOF日志

**同步策略**: `everysec`（每秒同步）

**优点**:
- 数据安全性高
- 最多丢失1秒数据

**缺点**:
- 文件较大
- 恢复较慢

### 混合持久化

Redis 4.0+支持RDB-AOF混合持久化：
- AOF重写时使用RDB格式
- 兼顾恢复速度和数据安全

## 内存管理

### 内存限制

- **开发环境**: 256MB
- **生产环境**: 2GB（根据实际需求调整）

### 淘汰策略

使用 `allkeys-lru` 策略：
- 在所有key中使用LRU算法删除
- 适合缓存场景
- 自动清理最少使用的数据

### 内存优化建议

1. **合理设置过期时间**
   ```python
   # Django缓存配置
   CACHES = {
       'default': {
           'TIMEOUT': 300,  # 5分钟
       }
   }
   ```

2. **使用合适的数据结构**
   - 小数据使用ziplist
   - 大数据使用hashtable

3. **监控内存使用**
   ```bash
   redis-cli INFO memory
   ```

## 安全配置

### 密码认证

**生产环境必须设置密码**:

```bash
# 通过环境变量设置
REDIS_PASSWORD=your_strong_password

# 或在配置文件中设置
requirepass your_strong_password
```

**Django配置**:
```python
CACHES = {
    'default': {
        'BACKEND': 'django_redis.cache.RedisCache',
        'LOCATION': f'redis://:{REDIS_PASSWORD}@redis:6379/0',
    }
}
```

### 禁用危险命令

生产环境已禁用以下命令：
- `FLUSHDB`: 清空当前数据库
- `FLUSHALL`: 清空所有数据库
- `KEYS`: 遍历所有key（性能杀手）
- `CONFIG`: 重命名为 `CONFIG_ADMIN_ONLY`

### 网络安全

- 不要暴露6379端口到公网
- 使用Docker内部网络
- 启用保护模式

## 性能优化

### IO线程

Redis 6.0+支持多线程IO：

```conf
io-threads 4
io-threads-do-reads yes
```

**建议**:
- CPU核心数 < 4: 设置为2
- CPU核心数 >= 4: 设置为4
- 不要超过CPU核心数

### 慢查询监控

**查看慢查询**:
```bash
redis-cli SLOWLOG GET 10
```

**优化建议**:
- 避免使用KEYS命令
- 使用SCAN代替KEYS
- 合理使用pipeline
- 避免大key

### 连接池配置

**Django配置**:
```python
CACHES = {
    'default': {
        'OPTIONS': {
            'CONNECTION_POOL_KWARGS': {
                'max_connections': 50,
                'retry_on_timeout': True,
            }
        }
    }
}
```

## 监控和维护

### 查看信息

```bash
# 进入容器
docker-compose exec redis redis-cli

# 查看服务器信息
INFO

# 查看内存信息
INFO memory

# 查看持久化信息
INFO persistence

# 查看客户端连接
CLIENT LIST

# 查看慢查询
SLOWLOG GET 10
```

### 备份数据

```bash
# 手动触发RDB快照
docker-compose exec redis redis-cli BGSAVE

# 复制RDB文件
docker cp <container_id>:/data/dump.rdb ./backup/

# 复制AOF文件
docker cp <container_id>:/data/appendonly.aof ./backup/
```

### 恢复数据

```bash
# 停止Redis
docker-compose stop redis

# 复制备份文件到数据卷
docker cp ./backup/dump.rdb <container_id>:/data/
docker cp ./backup/appendonly.aof <container_id>:/data/

# 启动Redis
docker-compose start redis
```

### 查看日志

```bash
docker-compose logs redis
docker-compose logs -f redis  # 实时查看
```

## 故障排查

### 连接失败

**症状**: Django无法连接Redis

**检查**:
```bash
# 测试连接
docker-compose exec redis redis-cli ping

# 检查端口
docker-compose exec redis netstat -tlnp | grep 6379

# 检查配置
docker-compose exec redis redis-cli CONFIG GET bind
```

### 内存不足

**症状**: 写入失败，返回OOM错误

**解决方案**:
1. 增加maxmemory限制
2. 检查淘汰策略
3. 清理过期数据
4. 优化数据结构

### AOF损坏

**症状**: Redis启动失败，AOF文件损坏

**修复**:
```bash
# 使用redis-check-aof修复
docker-compose exec redis redis-check-aof --fix /data/appendonly.aof

# 重启Redis
docker-compose restart redis
```

### 性能下降

**检查项**:
1. 慢查询日志
2. 内存使用率
3. 客户端连接数
4. 持久化配置

## 最佳实践

### 开发环境

1. 使用默认配置即可
2. 可以关闭持久化提升性能
3. 不需要密码认证
4. 可以暴露端口便于调试

### 生产环境

1. 必须启用AOF持久化
2. 必须设置强密码
3. 禁用危险命令
4. 不要暴露端口
5. 定期备份数据
6. 监控内存和性能
7. 设置合理的内存限制
8. 使用连接池

### 缓存策略

1. **会话缓存**: 30分钟过期
2. **页面缓存**: 5-10分钟过期
3. **API缓存**: 1-5分钟过期
4. **静态数据**: 1小时以上过期

### 数据结构选择

1. **String**: 简单键值对
2. **Hash**: 对象存储
3. **List**: 队列、时间线
4. **Set**: 去重、交集
5. **Sorted Set**: 排行榜、优先队列

## 参考资源

- [Redis官方文档](https://redis.io/documentation)
- [Redis配置详解](https://redis.io/topics/config)
- [Redis持久化](https://redis.io/topics/persistence)
- [Django Redis](https://github.com/jazzband/django-redis)
