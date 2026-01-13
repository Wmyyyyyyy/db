# Grafana可视化配置

## 概述

Grafana是一个开源的数据可视化和监控平台，用于展示Prometheus收集的监控数据。本配置为社区博客系统提供直观的性能监控仪表板。

## 目录结构

```
docker/grafana/
├── provisioning/              # 自动配置目录
│   ├── datasources/          # 数据源配置
│   │   └── prometheus.yml    # Prometheus数据源
│   ├── dashboards/           # 仪表板配置
│   │   ├── default.yml       # 仪表板提供者配置
│   │   ├── system-overview.json           # 系统概览仪表板
│   │   └── application-performance.json   # 应用性能仪表板
│   └── notifiers/            # 告警通知配置
│       └── default.yml       # 默认通知渠道
└── README.md                 # 本文档
```

## 功能特性

### 自动配置
- **数据源**: 自动配置Prometheus作为数据源
- **仪表板**: 自动加载预设仪表板
- **告警通知**: 自动配置告警通知渠道

### 预设仪表板

#### 1. 系统概览 (system-overview.json)
监控系统级别的资源使用情况：
- **CPU使用率**: 实时显示各实例的CPU使用情况
- **内存使用率**: 监控内存使用趋势
- **磁盘使用率**: 跟踪磁盘空间使用
- **网络流量**: 显示网络接收和发送速率

#### 2. 应用性能监控 (application-performance.json)
监控应用级别的性能指标：
- **HTTP请求速率**: 按方法和处理器分类的请求速率
- **HTTP响应状态码**: 2xx、4xx、5xx状态码分布
- **响应时间**: 95%分位的请求响应时间
- **数据库连接池**: 当前连接数和最大连接数
- **数据库查询**: 事务提交和回滚速率
- **Redis内存**: 内存使用情况和限制

## 访问Grafana

### 默认凭据
- **URL**: http://localhost:3000
- **用户名**: admin
- **密码**: admin（首次登录后需要修改）

### 生产环境
- 通过Nginx反向代理访问
- 配置强密码
- 启用HTTPS

## 配置说明

### 数据源配置

Prometheus数据源已自动配置，位于 `provisioning/datasources/prometheus.yml`：

```yaml
datasources:
  - name: Prometheus
    type: prometheus
    url: http://prometheus:9090
    isDefault: true
```

### 仪表板配置

仪表板自动加载配置位于 `provisioning/dashboards/default.yml`：

```yaml
providers:
  - name: 'Default'
    folder: ''
    type: file
    options:
      path: /etc/grafana/provisioning/dashboards
```

### 告警通知配置

告警通知渠道配置位于 `provisioning/notifiers/default.yml`。

#### 配置邮件通知

1. 编辑 `grafana.ini` 或设置环境变量：

```ini
[smtp]
enabled = true
host = smtp.gmail.com:587
user = your-email@gmail.com
password = your-app-password
from_address = your-email@gmail.com
from_name = Grafana
```

2. 更新 `notifiers/default.yml` 中的邮件地址：

```yaml
notifiers:
  - name: Email
    type: email
    settings:
      addresses: admin@example.com
```

#### 配置Slack通知

1. 创建Slack Webhook URL
2. 在 `notifiers/default.yml` 中添加：

```yaml
notifiers:
  - name: Slack
    type: slack
    settings:
      url: https://hooks.slack.com/services/YOUR/SLACK/WEBHOOK
      recipient: '#alerts'
```

## 创建自定义仪表板

### 方法1: 通过UI创建

1. 登录Grafana
2. 点击 "+" → "Dashboard"
3. 添加面板并配置查询
4. 保存仪表板

### 方法2: 导入JSON

1. 创建仪表板JSON文件
2. 放置在 `provisioning/dashboards/` 目录
3. 重启Grafana容器

### 仪表板JSON结构

```json
{
  "dashboard": {
    "title": "我的仪表板",
    "tags": ["custom"],
    "panels": [
      {
        "id": 1,
        "title": "面板标题",
        "type": "graph",
        "targets": [
          {
            "expr": "your_promql_query",
            "legendFormat": "{{label}}"
          }
        ]
      }
    ]
  }
}
```

## 常用PromQL查询

### 系统资源

```promql
# CPU使用率
100 - (avg by(instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)

# 内存使用率
(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100

# 磁盘使用率
(1 - (node_filesystem_avail_bytes / node_filesystem_size_bytes)) * 100

# 网络流量
rate(node_network_receive_bytes_total[5m])
rate(node_network_transmit_bytes_total[5m])
```

### 应用性能

```promql
# HTTP请求速率
rate(django_http_requests_total[5m])

# HTTP错误率
rate(django_http_responses_total_by_status_total{status=~"5.."}[5m]) / rate(django_http_responses_total_by_status_total[5m])

# 响应时间（95%分位）
histogram_quantile(0.95, rate(django_http_request_duration_seconds_bucket[5m]))

# 数据库连接数
django_db_connections_total
```

### 数据库

```promql
# PostgreSQL连接数
sum(pg_stat_activity_count)

# 查询速率
rate(pg_stat_database_xact_commit[5m])

# 缓存命中率
pg_stat_database_blks_hit / (pg_stat_database_blks_hit + pg_stat_database_blks_read)
```

### Redis

```promql
# 内存使用率
(redis_memory_used_bytes / redis_memory_max_bytes) * 100

# 命令执行速率
rate(redis_commands_processed_total[5m])

# 缓存命中率
rate(redis_keyspace_hits_total[5m]) / (rate(redis_keyspace_hits_total[5m]) + rate(redis_keyspace_misses_total[5m]))
```

## 告警配置

### 创建告警规则

1. 打开仪表板面板
2. 点击面板标题 → "Edit"
3. 切换到 "Alert" 标签
4. 配置告警条件和通知渠道

### 告警示例

```json
{
  "conditions": [
    {
      "evaluator": {
        "params": [80],
        "type": "gt"
      },
      "operator": {
        "type": "and"
      },
      "query": {
        "params": ["A", "5m", "now"]
      },
      "reducer": {
        "params": [],
        "type": "avg"
      },
      "type": "query"
    }
  ],
  "executionErrorState": "alerting",
  "frequency": "1m",
  "handler": 1,
  "name": "CPU使用率过高",
  "noDataState": "no_data",
  "notifications": [
    {
      "uid": "email-notifier"
    }
  ]
}
```

## 插件管理

### 安装插件

```bash
# 通过环境变量安装插件
GF_INSTALL_PLUGINS=grafana-clock-panel,grafana-simple-json-datasource

# 或在docker-compose.yml中配置
environment:
  - GF_INSTALL_PLUGINS=grafana-clock-panel,grafana-simple-json-datasource
```

### 常用插件

- **grafana-clock-panel**: 时钟面板
- **grafana-piechart-panel**: 饼图面板
- **grafana-worldmap-panel**: 世界地图面板
- **grafana-simple-json-datasource**: JSON数据源

## 数据备份

### 备份Grafana数据

```bash
# 备份Grafana数据库和配置
docker run --rm \
  -v grafana_data:/var/lib/grafana \
  -v $(pwd)/backup:/backup \
  alpine tar czf /backup/grafana-$(date +%Y%m%d).tar.gz /var/lib/grafana
```

### 导出仪表板

1. 打开仪表板
2. 点击设置图标 → "JSON Model"
3. 复制JSON内容
4. 保存到文件

## 故障排查

### 检查Grafana状态

```bash
# 查看Grafana日志
docker-compose logs grafana

# 检查Grafana配置
docker-compose exec grafana grafana-cli admin reset-admin-password newpassword
```

### 常见问题

1. **无法连接Prometheus**
   - 检查Prometheus是否运行
   - 检查数据源URL配置
   - 检查网络连接

2. **仪表板不显示数据**
   - 检查时间范围设置
   - 检查PromQL查询语法
   - 检查Prometheus是否有数据

3. **告警不触发**
   - 检查告警规则配置
   - 检查通知渠道配置
   - 查看Grafana日志

## 性能优化

### 查询优化
- 使用合适的时间范围
- 避免过于复杂的PromQL查询
- 使用Prometheus记录规则预聚合数据

### 仪表板优化
- 减少面板数量
- 增加刷新间隔
- 使用变量简化查询

## 安全建议

1. **修改默认密码**
   ```bash
   docker-compose exec grafana grafana-cli admin reset-admin-password <new-password>
   ```

2. **启用HTTPS**
   - 通过Nginx反向代理
   - 配置SSL证书

3. **访问控制**
   - 创建不同权限的用户
   - 使用组织和团队管理权限

4. **匿名访问**
   - 生产环境禁用匿名访问
   - 配置 `GF_AUTH_ANONYMOUS_ENABLED=false`

## 环境变量配置

常用环境变量：

```bash
# 管理员密码
GF_SECURITY_ADMIN_PASSWORD=your-secure-password

# 禁用注册
GF_USERS_ALLOW_SIGN_UP=false

# 禁用匿名访问
GF_AUTH_ANONYMOUS_ENABLED=false

# 安装插件
GF_INSTALL_PLUGINS=plugin1,plugin2

# SMTP配置
GF_SMTP_ENABLED=true
GF_SMTP_HOST=smtp.gmail.com:587
GF_SMTP_USER=your-email@gmail.com
GF_SMTP_PASSWORD=your-password
```

## 相关资源

- [Grafana官方文档](https://grafana.com/docs/grafana/latest/)
- [Grafana仪表板库](https://grafana.com/grafana/dashboards/)
- [PromQL查询语言](https://prometheus.io/docs/prometheus/latest/querying/basics/)
- [Grafana告警配置](https://grafana.com/docs/grafana/latest/alerting/)
