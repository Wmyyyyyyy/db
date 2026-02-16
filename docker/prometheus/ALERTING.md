# Prometheus告警配置指南

## 概述

本文档详细说明Prometheus告警系统的配置、规则和最佳实践。

## 告警架构

```
┌─────────────┐
│ Prometheus  │
│   (监控)    │
└──────┬──────┘
       │ 评估告警规则
       │
       ▼
┌─────────────┐
│ Alert Rules │
│  (告警规则)  │
└──────┬──────┘
       │ 触发告警
       │
       ▼
┌─────────────┐
│ Alertmanager│  (可选)
│ (告警管理器) │
└──────┬──────┘
       │ 发送通知
       │
       ▼
┌─────────────┐
│  Grafana    │
│   (可视化)   │
└─────────────┘
```

## 告警规则文件

### 1. 通用系统告警 (alerts/general.yml)

#### 实例可用性告警

**InstanceDown** - 实例宕机
- **条件**: `up == 0`
- **持续时间**: 5分钟
- **严重程度**: critical
- **说明**: 监控目标无法访问

**InstanceRestarting** - 实例频繁重启
- **条件**: `changes(process_start_time_seconds[15m]) > 2`
- **持续时间**: 5分钟
- **严重程度**: warning
- **说明**: 15分钟内重启超过2次

#### CPU告警

**HighCPUUsage** - CPU使用率过高（警告）
- **条件**: CPU使用率 > 80%
- **持续时间**: 10分钟
- **严重程度**: warning
- **阈值**: 80%

**CriticalCPUUsage** - CPU使用率严重过高（严重）
- **条件**: CPU使用率 > 95%
- **持续时间**: 5分钟
- **严重程度**: critical
- **阈值**: 95%

#### 内存告警

**HighMemoryUsage** - 内存使用率过高（警告）
- **条件**: 内存使用率 > 80%
- **持续时间**: 10分钟
- **严重程度**: warning
- **阈值**: 80%

**CriticalMemoryUsage** - 内存使用率严重过高（严重）
- **条件**: 内存使用率 > 95%
- **持续时间**: 5分钟
- **严重程度**: critical
- **阈值**: 95%

#### 磁盘告警

**LowDiskSpace** - 磁盘空间不足（警告）
- **条件**: 磁盘剩余空间 < 20%
- **持续时间**: 10分钟
- **严重程度**: warning
- **阈值**: 20%

**CriticalDiskSpace** - 磁盘空间严重不足（严重）
- **条件**: 磁盘剩余空间 < 10%
- **持续时间**: 5分钟
- **严重程度**: critical
- **阈值**: 10%

**DiskWillFillIn4Hours** - 磁盘空间预计4小时内耗尽
- **条件**: 基于线性预测
- **持续时间**: 5分钟
- **严重程度**: warning
- **说明**: 预测性告警

#### 网络告警

**HighNetworkReceiveErrors** - 网络接收错误率过高
- **条件**: 接收错误率 > 100错误/秒
- **持续时间**: 5分钟
- **严重程度**: warning

**HighNetworkTransmitErrors** - 网络发送错误率过高
- **条件**: 发送错误率 > 100错误/秒
- **持续时间**: 5分钟
- **严重程度**: warning

### 2. 应用级别告警 (alerts/application.yml)

#### Django应用告警

**HighHTTPErrorRate** - HTTP 5xx错误率过高
- **条件**: 5xx错误率 > 5%
- **持续时间**: 5分钟
- **严重程度**: warning
- **阈值**: 5%

**SlowHTTPRequests** - HTTP请求响应时间过长
- **条件**: 95%分位响应时间 > 2秒
- **持续时间**: 10分钟
- **严重程度**: warning
- **阈值**: 2秒

**DatabaseConnectionPoolExhausted** - 数据库连接池接近耗尽
- **条件**: 连接数 >= 最大连接数 * 90%
- **持续时间**: 5分钟
- **严重程度**: critical
- **阈值**: 90%

#### PostgreSQL告警

**TooManyDatabaseConnections** - 数据库连接数过多
- **条件**: 活跃连接数 > 80
- **持续时间**: 5分钟
- **严重程度**: warning
- **阈值**: 80

**DatabaseDeadlocks** - 数据库死锁
- **条件**: 死锁速率 > 0
- **持续时间**: 1分钟
- **严重程度**: warning

**LongRunningQueries** - 长时间运行的查询
- **条件**: 查询运行时间 > 300秒
- **持续时间**: 5分钟
- **严重程度**: warning
- **阈值**: 5分钟

**DatabaseReplicationLag** - 数据库复制延迟
- **条件**: 复制延迟 > 30秒
- **持续时间**: 5分钟
- **严重程度**: warning
- **阈值**: 30秒

#### Redis告警

**HighRedisMemoryUsage** - Redis内存使用率过高
- **条件**: 内存使用率 > 80%
- **持续时间**: 10分钟
- **严重程度**: warning
- **阈值**: 80%

**TooManyRedisConnections** - Redis连接数过多
- **条件**: 连接数 > 100
- **持续时间**: 5分钟
- **严重程度**: warning
- **阈值**: 100

**SlowRedisCommands** - Redis慢查询
- **条件**: 慢查询日志长度 > 10
- **持续时间**: 5分钟
- **严重程度**: warning
- **阈值**: 10

**RedisPersistenceFailure** - Redis持久化失败
- **条件**: 最后保存时间 > 1小时前
- **持续时间**: 5分钟
- **严重程度**: critical
- **阈值**: 1小时

#### Nginx告警

**TooManyNginxConnections** - Nginx活跃连接数过多
- **条件**: 活跃连接数 > 1000
- **持续时间**: 5分钟
- **严重程度**: warning
- **阈值**: 1000

**HighNginxErrorRate** - Nginx 5xx错误率过高
- **条件**: 5xx错误率 > 5%
- **持续时间**: 5分钟
- **严重程度**: warning
- **阈值**: 5%

#### 容器告警

**HighContainerCPU** - 容器CPU使用率过高
- **条件**: CPU使用率 > 80%
- **持续时间**: 10分钟
- **严重程度**: warning
- **阈值**: 80%

**HighContainerMemory** - 容器内存使用率过高
- **条件**: 内存使用率 > 80%
- **持续时间**: 10分钟
- **严重程度**: warning
- **阈值**: 80%

**ContainerRestarted** - 容器重启
- **条件**: 容器在过去5分钟内重启
- **持续时间**: 1分钟
- **严重程度**: warning

## 告警严重程度

### Critical (严重)
- 服务完全不可用
- 数据丢失风险
- 需要立即处理

**示例**:
- 实例宕机
- CPU使用率 > 95%
- 内存使用率 > 95%
- 磁盘空间 < 10%
- 数据库连接池耗尽
- Redis持久化失败

### Warning (警告)
- 服务性能下降
- 资源使用接近限制
- 需要关注和计划处理

**示例**:
- CPU使用率 > 80%
- 内存使用率 > 80%
- 磁盘空间 < 20%
- HTTP错误率 > 5%
- 响应时间过长

### Info (信息)
- 正常事件通知
- 不需要立即处理

**示例**:
- 服务启动
- 配置更新
- 定期维护

## 告警标签

### 标准标签

```yaml
labels:
  severity: critical|warning|info
  category: availability|performance|storage|network|database|cache|proxy|container|application
  service: backend|database|cache|proxy
  environment: production|staging|development
```

### 标签用途

- **severity**: 告警严重程度，用于路由和优先级
- **category**: 告警类别，用于分组和过滤
- **service**: 受影响的服务，用于责任分配
- **environment**: 环境标识，用于区分不同环境

## 告警注释

### 标准注释

```yaml
annotations:
  summary: "简短的告警摘要"
  description: "详细的告警描述，包含变量值"
  runbook_url: "https://wiki.example.com/runbook/alert-name"
  dashboard_url: "https://grafana.example.com/d/dashboard-id"
```

### 变量使用

```yaml
annotations:
  summary: "实例 {{ $labels.instance }} CPU使用率过高"
  description: "CPU使用率为 {{ $value | humanize }}%，已持续10分钟"
```

### 可用函数

- `humanize`: 格式化数值
- `humanizeDuration`: 格式化时间
- `humanizePercentage`: 格式化百分比
- `humanizeTimestamp`: 格式化时间戳

## 告警配置

### Prometheus配置

在 `prometheus.yml` 中配置告警规则文件：

```yaml
rule_files:
  - '/etc/prometheus/alerts/*.yml'

alerting:
  alertmanagers:
    - static_configs:
        - targets:
          # - 'alertmanager:9093'  # 如果使用Alertmanager
```

### 重新加载配置

```bash
# 发送SIGHUP信号重新加载配置
docker-compose exec prometheus kill -HUP 1

# 或者重启Prometheus
docker-compose restart prometheus
```

### 验证告警规则

```bash
# 检查告警规则语法
docker-compose exec prometheus promtool check rules /etc/prometheus/alerts/*.yml

# 查看活跃告警
curl http://localhost:9090/api/v1/alerts
```

## Alertmanager集成（可选）

### 安装Alertmanager

在 `docker-compose.prod.yml` 中添加：

```yaml
alertmanager:
  image: prom/alertmanager:latest
  container_name: community_blog_alertmanager_prod
  command:
    - '--config.file=/etc/alertmanager/alertmanager.yml'
    - '--storage.path=/alertmanager'
  volumes:
    - ./docker/alertmanager/alertmanager.yml:/etc/alertmanager/alertmanager.yml:ro
    - alertmanager_data_prod:/alertmanager
  networks:
    - backend
  restart: always
```

### Alertmanager配置

创建 `docker/alertmanager/alertmanager.yml`：

```yaml
global:
  resolve_timeout: 5m
  smtp_smarthost: 'smtp.gmail.com:587'
  smtp_from: 'alerts@example.com'
  smtp_auth_username: 'alerts@example.com'
  smtp_auth_password: 'your-password'

route:
  group_by: ['alertname', 'cluster', 'service']
  group_wait: 10s
  group_interval: 10s
  repeat_interval: 12h
  receiver: 'default'
  routes:
    - match:
        severity: critical
      receiver: 'critical'
      continue: true
    - match:
        severity: warning
      receiver: 'warning'

receivers:
  - name: 'default'
    email_configs:
      - to: 'team@example.com'
  
  - name: 'critical'
    email_configs:
      - to: 'oncall@example.com'
        headers:
          Subject: '[CRITICAL] {{ .GroupLabels.alertname }}'
  
  - name: 'warning'
    email_configs:
      - to: 'team@example.com'
        headers:
          Subject: '[WARNING] {{ .GroupLabels.alertname }}'

inhibit_rules:
  - source_match:
      severity: 'critical'
    target_match:
      severity: 'warning'
    equal: ['alertname', 'instance']
```

## Grafana告警集成

### 配置Grafana告警

1. 登录Grafana
2. 进入 "Alerting" → "Alert rules"
3. 创建新的告警规则
4. 配置通知渠道

### 通知渠道配置

在 `docker/grafana/provisioning/notifiers/default.yml` 中配置：

```yaml
notifiers:
  - name: Email
    type: email
    settings:
      addresses: admin@example.com
  
  - name: Slack
    type: slack
    settings:
      url: https://hooks.slack.com/services/YOUR/SLACK/WEBHOOK
      recipient: '#alerts'
```

## 告警最佳实践

### 1. 设置合理的阈值

- **避免过于敏感**: 不要设置过低的阈值，导致告警疲劳
- **考虑业务特点**: 根据实际业务情况调整阈值
- **使用百分比**: 相对值比绝对值更有意义

### 2. 设置适当的持续时间

- **避免瞬时波动**: 设置足够的持续时间过滤短暂波动
- **平衡响应速度**: 不要设置过长的持续时间，延误问题处理

### 3. 使用有意义的标签

- **标准化标签**: 使用统一的标签命名规范
- **便于路由**: 标签应该便于告警路由和分组
- **包含上下文**: 标签应该包含足够的上下文信息

### 4. 编写清晰的注释

- **简洁的摘要**: 摘要应该简洁明了
- **详细的描述**: 描述应该包含足够的信息用于诊断
- **包含变量**: 使用变量显示实际值
- **提供链接**: 提供runbook和dashboard链接

### 5. 分级告警

- **Critical**: 需要立即处理的严重问题
- **Warning**: 需要关注但不紧急的问题
- **Info**: 信息性通知

### 6. 避免告警疲劳

- **减少噪音**: 删除不必要的告警
- **合并相关告警**: 使用告警分组
- **设置抑制规则**: 避免重复告警

### 7. 定期审查

- **审查告警规则**: 定期审查和更新告警规则
- **分析告警历史**: 分析哪些告警有用，哪些是噪音
- **优化阈值**: 根据历史数据优化阈值

## 告警响应流程

### 1. 接收告警

- 通过邮件、Slack等渠道接收告警
- 查看告警摘要和严重程度

### 2. 评估影响

- 检查受影响的服务和用户
- 评估问题的严重程度和紧急程度

### 3. 诊断问题

- 查看Grafana仪表板
- 查看Prometheus指标
- 查看应用日志
- 使用runbook指导

### 4. 采取行动

- 根据runbook执行修复步骤
- 如果需要，升级到更高级别
- 记录采取的行动

### 5. 验证修复

- 确认告警已解除
- 验证服务恢复正常
- 监控一段时间确保稳定

### 6. 事后分析

- 记录事件详情
- 分析根本原因
- 更新runbook和告警规则
- 实施预防措施

## 告警测试

### 手动触发告警

```bash
# 模拟高CPU使用率
stress --cpu 8 --timeout 600s

# 模拟高内存使用
stress --vm 2 --vm-bytes 1G --timeout 600s

# 模拟磁盘空间不足
dd if=/dev/zero of=/tmp/testfile bs=1M count=10000
```

### 验证告警触发

```bash
# 查看活跃告警
curl http://localhost:9090/api/v1/alerts | jq '.data.alerts[] | select(.state=="firing")'

# 在Grafana中查看告警
# 访问 http://localhost:3000/alerting/list
```

## 故障排查

### 问题1: 告警规则不生效

**检查步骤**:
```bash
# 检查规则文件语法
docker-compose exec prometheus promtool check rules /etc/prometheus/alerts/*.yml

# 查看Prometheus日志
docker-compose logs prometheus | grep -i error

# 检查规则是否加载
curl http://localhost:9090/api/v1/rules
```

### 问题2: 告警不触发

**检查步骤**:
- 检查告警条件是否满足
- 检查持续时间是否足够
- 检查指标数据是否存在
- 查看Prometheus UI中的告警状态

### 问题3: 告警通知未收到

**检查步骤**:
- 检查Alertmanager配置
- 检查通知渠道配置
- 查看Alertmanager日志
- 测试通知渠道连接

## 相关资源

- [Prometheus告警文档](https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/)
- [Alertmanager文档](https://prometheus.io/docs/alerting/latest/alertmanager/)
- [Grafana告警文档](https://grafana.com/docs/grafana/latest/alerting/)
- [告警最佳实践](https://prometheus.io/docs/practices/alerting/)
