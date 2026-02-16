# Prometheus监控配置

## 概述

Prometheus是一个开源的监控和告警系统，用于收集和存储时间序列数据。本配置为社区博客系统提供全面的性能监控。

## 目录结构

```
docker/prometheus/
├── prometheus.yml          # Prometheus主配置文件
├── alerts/                 # 告警规则目录
│   ├── general.yml        # 通用系统告警规则
│   └── application.yml    # 应用级别告警规则
└── README.md              # 本文档
```

## 监控目标

### 1. 应用服务
- **Django后端**: 监控HTTP请求、响应时间、错误率、数据库连接池
- **Nginx代理**: 监控连接数、请求量、错误率

### 2. 基础设施
- **PostgreSQL**: 监控连接数、查询性能、死锁、复制延迟
- **Redis**: 监控内存使用、连接数、命令执行、持久化状态

### 3. 系统资源
- **Node Exporter**: 监控CPU、内存、磁盘、网络
- **cAdvisor**: 监控容器资源使用情况

## 配置说明

### 数据采集间隔
- **scrape_interval**: 15秒（默认采集间隔）
- **evaluation_interval**: 15秒（告警规则评估间隔）

### 数据保留策略
- **retention.time**: 30天
- **retention.size**: 50GB
- **wal_compression**: 启用（减少磁盘使用）

## 告警规则

### 系统级别告警

#### 可用性
- **InstanceDown**: 实例宕机超过5分钟
- **InstanceRestarting**: 实例在15分钟内重启超过2次

#### CPU
- **HighCPUUsage**: CPU使用率 > 80%，持续10分钟（警告）
- **CriticalCPUUsage**: CPU使用率 > 95%，持续5分钟（严重）

#### 内存
- **HighMemoryUsage**: 内存使用率 > 80%，持续10分钟（警告）
- **CriticalMemoryUsage**: 内存使用率 > 95%，持续5分钟（严重）

#### 磁盘
- **LowDiskSpace**: 磁盘剩余空间 < 20%，持续10分钟（警告）
- **CriticalDiskSpace**: 磁盘剩余空间 < 10%，持续5分钟（严重）
- **DiskWillFillIn4Hours**: 预测4小时内磁盘空间耗尽（警告）

#### 网络
- **HighNetworkReceiveErrors**: 网络接收错误率 > 100错误/秒
- **HighNetworkTransmitErrors**: 网络发送错误率 > 100错误/秒

### 应用级别告警

#### Django
- **HighHTTPErrorRate**: 5xx错误率 > 5%，持续5分钟
- **SlowHTTPRequests**: 95%分位响应时间 > 2秒，持续10分钟
- **DatabaseConnectionPoolExhausted**: 数据库连接池使用率 > 90%

#### PostgreSQL
- **TooManyDatabaseConnections**: 活跃连接数 > 80
- **DatabaseDeadlocks**: 检测到死锁
- **LongRunningQueries**: 查询运行时间 > 5分钟
- **DatabaseReplicationLag**: 复制延迟 > 30秒

#### Redis
- **HighRedisMemoryUsage**: 内存使用率 > 80%，持续10分钟
- **TooManyRedisConnections**: 连接数 > 100
- **SlowRedisCommands**: 慢查询日志长度 > 10
- **RedisPersistenceFailure**: 超过1小时未成功保存

#### Nginx
- **TooManyNginxConnections**: 活跃连接数 > 1000
- **HighNginxErrorRate**: 5xx错误率 > 5%

#### 容器
- **HighContainerCPU**: 容器CPU使用率 > 80%，持续10分钟
- **HighContainerMemory**: 容器内存使用率 > 80%，持续10分钟
- **ContainerRestarted**: 容器在过去5分钟内重启

## 访问Prometheus

### Web UI
- **URL**: http://localhost:9090
- **生产环境**: 通过Nginx反向代理访问（需要配置）

### 常用查询

#### 系统资源
```promql
# CPU使用率
100 - (avg by(instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)

# 内存使用率
(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100

# 磁盘使用率
(1 - (node_filesystem_avail_bytes / node_filesystem_size_bytes)) * 100
```

#### 应用性能
```promql
# HTTP请求速率
rate(django_http_requests_total[5m])

# HTTP错误率
rate(django_http_responses_total_by_status_total{status=~"5.."}[5m]) / rate(django_http_responses_total_by_status_total[5m])

# 响应时间（95%分位）
histogram_quantile(0.95, rate(django_http_request_duration_seconds_bucket[5m]))
```

#### 数据库
```promql
# 数据库连接数
sum(pg_stat_activity_count)

# 查询速率
rate(pg_stat_database_xact_commit[5m])

# 缓存命中率
pg_stat_database_blks_hit / (pg_stat_database_blks_hit + pg_stat_database_blks_read)
```

#### Redis
```promql
# 内存使用率
(redis_memory_used_bytes / redis_memory_max_bytes) * 100

# 命令执行速率
rate(redis_commands_processed_total[5m])

# 缓存命中率
rate(redis_keyspace_hits_total[5m]) / (rate(redis_keyspace_hits_total[5m]) + rate(redis_keyspace_misses_total[5m]))
```

## 配置修改

### 添加新的监控目标

编辑 `prometheus.yml`，在 `scrape_configs` 中添加：

```yaml
- job_name: 'my-service'
  static_configs:
    - targets: ['my-service:port']
      labels:
        service: 'my-service'
```

### 添加新的告警规则

在 `alerts/` 目录下创建新的YAML文件，或编辑现有文件：

```yaml
groups:
  - name: my_alerts
    interval: 30s
    rules:
      - alert: MyAlert
        expr: my_metric > threshold
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "告警摘要"
          description: "告警详细描述"
```

### 重新加载配置

```bash
# 发送SIGHUP信号重新加载配置
docker-compose exec prometheus kill -HUP 1

# 或者重启Prometheus容器
docker-compose restart prometheus
```

## 数据备份

Prometheus数据存储在Docker卷中，建议定期备份：

```bash
# 备份Prometheus数据
docker run --rm \
  -v prometheus_data:/data \
  -v $(pwd)/backup:/backup \
  alpine tar czf /backup/prometheus-$(date +%Y%m%d).tar.gz /data
```

## 故障排查

### 检查Prometheus状态
```bash
# 查看Prometheus日志
docker-compose logs prometheus

# 检查配置是否有效
docker-compose exec prometheus promtool check config /etc/prometheus/prometheus.yml

# 检查告警规则是否有效
docker-compose exec prometheus promtool check rules /etc/prometheus/alerts/*.yml
```

### 常见问题

1. **目标无法访问**
   - 检查目标服务是否运行
   - 检查网络连接
   - 检查防火墙规则

2. **数据采集失败**
   - 检查metrics端点是否正确
   - 检查认证配置
   - 查看Prometheus日志

3. **告警不触发**
   - 检查告警规则语法
   - 检查告警条件是否满足
   - 检查Alertmanager配置

## 性能优化

### 减少数据量
- 调整采集间隔（增加 `scrape_interval`）
- 减少保留时间（减少 `retention.time`）
- 使用记录规则预聚合数据

### 提高查询性能
- 使用记录规则缓存常用查询
- 优化PromQL查询
- 增加Prometheus资源限制

## 安全建议

1. **访问控制**
   - 使用Nginx反向代理添加认证
   - 限制Prometheus Web UI的访问

2. **网络隔离**
   - Prometheus应在内部网络中
   - 只暴露必要的端口

3. **数据保护**
   - 定期备份Prometheus数据
   - 加密敏感指标

## 相关资源

- [Prometheus官方文档](https://prometheus.io/docs/)
- [PromQL查询语言](https://prometheus.io/docs/prometheus/latest/querying/basics/)
- [告警规则编写](https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/)
- [Grafana集成](https://grafana.com/docs/grafana/latest/datasources/prometheus/)
