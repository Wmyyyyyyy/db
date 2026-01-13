# 告警快速参考指南

## 告警级别速查表

| 告警名称 | 严重程度 | 阈值 | 持续时间 | 说明 |
|---------|---------|------|---------|------|
| **系统资源** |
| InstanceDown | Critical | up == 0 | 5分钟 | 实例宕机 |
| CriticalCPUUsage | Critical | > 95% | 5分钟 | CPU严重过高 |
| HighCPUUsage | Warning | > 80% | 10分钟 | CPU使用率高 |
| CriticalMemoryUsage | Critical | > 95% | 5分钟 | 内存严重不足 |
| HighMemoryUsage | Warning | > 80% | 10分钟 | 内存使用率高 |
| CriticalDiskSpace | Critical | < 10% | 5分钟 | 磁盘空间严重不足 |
| LowDiskSpace | Warning | < 20% | 10分钟 | 磁盘空间不足 |
| **应用性能** |
| HighHTTPErrorRate | Warning | > 5% | 5分钟 | HTTP 5xx错误率高 |
| SlowHTTPRequests | Warning | > 2秒 | 10分钟 | 响应时间过长 |
| DatabaseConnectionPoolExhausted | Critical | > 90% | 5分钟 | 数据库连接池耗尽 |
| **数据库** |
| TooManyDatabaseConnections | Warning | > 80 | 5分钟 | 数据库连接数过多 |
| DatabaseDeadlocks | Warning | > 0 | 1分钟 | 数据库死锁 |
| LongRunningQueries | Warning | > 5分钟 | 5分钟 | 长时间运行的查询 |
| **缓存** |
| HighRedisMemoryUsage | Warning | > 80% | 10分钟 | Redis内存使用率高 |
| RedisPersistenceFailure | Critical | > 1小时 | 5分钟 | Redis持久化失败 |
| **容器** |
| HighContainerCPU | Warning | > 80% | 10分钟 | 容器CPU使用率高 |
| HighContainerMemory | Warning | > 80% | 10分钟 | 容器内存使用率高 |
| ContainerRestarted | Warning | - | 1分钟 | 容器重启 |

## 常用PromQL查询

### 系统资源

```promql
# CPU使用率
100 - (avg by(instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)

# 内存使用率
(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100

# 磁盘使用率
(1 - (node_filesystem_avail_bytes / node_filesystem_size_bytes)) * 100
```

### 应用性能

```promql
# HTTP请求速率
rate(django_http_requests_total[5m])

# HTTP错误率
rate(django_http_responses_total_by_status_total{status=~"5.."}[5m]) / rate(django_http_responses_total_by_status_total[5m])

# 响应时间（95%分位）
histogram_quantile(0.95, rate(django_http_request_duration_seconds_bucket[5m]))
```

### 数据库

```promql
# 数据库连接数
sum(pg_stat_activity_count)

# 查询速率
rate(pg_stat_database_xact_commit[5m])
```

### 容器

```promql
# 容器CPU使用率
rate(container_cpu_usage_seconds_total{name!=""}[5m]) * 100

# 容器内存使用率
(container_memory_usage_bytes{name!=""} / container_spec_memory_limit_bytes{name!=""}) * 100
```

## 告警响应检查清单

### Critical告警响应

- [ ] 立即查看告警详情
- [ ] 检查受影响的服务和用户
- [ ] 查看Grafana仪表板
- [ ] 查看应用日志
- [ ] 执行紧急修复措施
- [ ] 通知相关人员
- [ ] 持续监控直到问题解决
- [ ] 记录事件详情
- [ ] 进行事后分析

### Warning告警响应

- [ ] 查看告警详情
- [ ] 评估影响范围
- [ ] 查看趋势图
- [ ] 计划修复时间
- [ ] 执行修复措施
- [ ] 验证问题解决
- [ ] 更新文档

## 常见问题快速修复

### CPU使用率过高

1. 查看进程CPU使用情况
   ```bash
   docker-compose exec backend top
   ```

2. 检查是否有慢查询
   ```bash
   docker-compose exec db psql -U blog_user -d blog_db -c "SELECT * FROM pg_stat_activity WHERE state = 'active';"
   ```

3. 重启服务（如果必要）
   ```bash
   docker-compose restart backend
   ```

### 内存使用率过高

1. 查看内存使用情况
   ```bash
   docker stats
   ```

2. 检查是否有内存泄漏
   ```bash
   docker-compose logs backend | grep -i "memory"
   ```

3. 清理缓存
   ```bash
   docker-compose exec redis redis-cli FLUSHDB
   ```

### 磁盘空间不足

1. 查看磁盘使用情况
   ```bash
   df -h
   ```

2. 清理Docker资源
   ```bash
   docker system prune -a --volumes
   ```

3. 清理日志文件
   ```bash
   find /var/log -name "*.log" -mtime +30 -delete
   ```

### 数据库连接数过多

1. 查看当前连接
   ```bash
   docker-compose exec db psql -U blog_user -d blog_db -c "SELECT count(*) FROM pg_stat_activity;"
   ```

2. 终止空闲连接
   ```bash
   docker-compose exec db psql -U blog_user -d blog_db -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'idle' AND state_change < now() - interval '10 minutes';"
   ```

3. 重启应用
   ```bash
   docker-compose restart backend
   ```

### Redis内存使用率过高

1. 查看内存使用
   ```bash
   docker-compose exec redis redis-cli INFO memory
   ```

2. 清理过期键
   ```bash
   docker-compose exec redis redis-cli --scan --pattern "*" | xargs docker-compose exec redis redis-cli DEL
   ```

3. 调整内存限制
   ```bash
   # 编辑 docker/redis/redis.prod.conf
   maxmemory 512mb
   ```

## 联系方式

### 紧急联系

- **运维团队**: oncall@example.com
- **开发团队**: dev@example.com
- **值班电话**: +86-xxx-xxxx-xxxx

### 升级路径

1. **Level 1**: 运维工程师（首次响应）
2. **Level 2**: 高级运维工程师
3. **Level 3**: 系统架构师
4. **Level 4**: CTO

## 有用的链接

- **Prometheus UI**: http://localhost:9090
- **Grafana**: http://localhost:3000
- **文档**: https://wiki.example.com/monitoring
- **Runbook**: https://wiki.example.com/runbook
- **事件记录**: https://jira.example.com/incidents

## 告警静默

### 临时静默告警

```bash
# 使用Prometheus UI
# 访问 http://localhost:9090/alerts
# 点击 "Silence" 按钮

# 或使用API
curl -X POST http://localhost:9090/api/v1/alerts \
  -d '{"matchers":[{"name":"alertname","value":"HighCPUUsage"}],"startsAt":"2024-01-01T00:00:00Z","endsAt":"2024-01-01T01:00:00Z","comment":"Planned maintenance"}'
```

### 计划维护

1. 提前通知团队
2. 在Prometheus中静默相关告警
3. 执行维护操作
4. 验证服务恢复
5. 取消告警静默

## 监控健康检查

### 每日检查

- [ ] 检查所有监控目标是否正常
- [ ] 检查是否有活跃告警
- [ ] 检查Prometheus数据采集是否正常
- [ ] 检查Grafana仪表板是否正常

### 每周检查

- [ ] 审查告警历史
- [ ] 检查磁盘空间使用趋势
- [ ] 检查资源使用趋势
- [ ] 更新告警阈值（如果需要）

### 每月检查

- [ ] 审查和优化告警规则
- [ ] 清理过期的监控数据
- [ ] 更新监控文档
- [ ] 进行监控系统备份
