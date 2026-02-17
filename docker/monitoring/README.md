# 容器资源监控配置

## 概述

本文档说明如何使用cAdvisor和Node Exporter监控Docker容器和系统资源。

## 监控组件

### 1. cAdvisor (Container Advisor)

**功能**: 监控容器资源使用情况

**监控指标**:
- 容器CPU使用率
- 容器内存使用量
- 容器网络流量
- 容器磁盘I/O
- 容器文件系统使用

**访问地址**: http://localhost:8080

**Prometheus端点**: http://cadvisor:8080/metrics

### 2. Node Exporter

**功能**: 监控主机系统资源

**监控指标**:
- 系统CPU使用率
- 系统内存使用量
- 磁盘空间和I/O
- 网络流量和错误
- 系统负载
- 文件系统统计

**Prometheus端点**: http://node-exporter:9100/metrics

## Docker Compose配置

### cAdvisor配置

```yaml
cadvisor:
  image: gcr.io/cadvisor/cadvisor:latest
  privileged: true
  devices:
    - /dev/kmsg
  volumes:
    - /:/rootfs:ro
    - /var/run:/var/run:ro
    - /sys:/sys:ro
    - /var/lib/docker/:/var/lib/docker:ro
    - /dev/disk/:/dev/disk:ro
  networks:
    - backend
  restart: always
```

**重要配置说明**:
- `privileged: true`: 需要特权模式访问系统信息
- `/:/rootfs:ro`: 挂载根文件系统（只读）
- `/var/run:/var/run:ro`: 访问Docker socket
- `/sys:/sys:ro`: 访问系统信息
- `/var/lib/docker/`: 访问Docker数据目录

### Node Exporter配置

```yaml
node-exporter:
  image: prom/node-exporter:latest
  command:
    - '--path.procfs=/host/proc'
    - '--path.sysfs=/host/sys'
    - '--path.rootfs=/rootfs'
    - '--collector.filesystem.mount-points-exclude=^/(sys|proc|dev|host|etc)($$|/)'
  volumes:
    - /proc:/host/proc:ro
    - /sys:/host/sys:ro
    - /:/rootfs:ro
  networks:
    - backend
  restart: always
```

**重要配置说明**:
- `--path.procfs=/host/proc`: 指定proc文件系统路径
- `--path.sysfs=/host/sys`: 指定sys文件系统路径
- `--path.rootfs=/rootfs`: 指定根文件系统路径
- `--collector.filesystem.mount-points-exclude`: 排除不需要监控的挂载点

## Prometheus集成

在 `docker/prometheus/prometheus.yml` 中已配置：

```yaml
scrape_configs:
  # 容器资源监控（cAdvisor）
  - job_name: 'cadvisor'
    static_configs:
      - targets: ['cadvisor:8080']
        labels:
          service: 'container-metrics'

  # 系统资源监控（Node Exporter）
  - job_name: 'node-exporter'
    static_configs:
      - targets: ['node-exporter:9100']
        labels:
          service: 'system-metrics'
```

## 监控指标说明

### cAdvisor指标

#### CPU指标
```promql
# 容器CPU使用率
rate(container_cpu_usage_seconds_total{name!=""}[5m]) * 100

# 容器CPU限制
container_spec_cpu_quota{name!=""} / container_spec_cpu_period{name!=""}
```

#### 内存指标
```promql
# 容器内存使用量
container_memory_usage_bytes{name!=""}

# 容器内存使用率
(container_memory_usage_bytes{name!=""} / container_spec_memory_limit_bytes{name!=""}) * 100

# 容器内存限制
container_spec_memory_limit_bytes{name!=""}
```

#### 网络指标
```promql
# 容器网络接收速率
rate(container_network_receive_bytes_total{name!=""}[5m])

# 容器网络发送速率
rate(container_network_transmit_bytes_total{name!=""}[5m])

# 容器网络错误
rate(container_network_receive_errors_total{name!=""}[5m])
rate(container_network_transmit_errors_total{name!=""}[5m])
```

#### 磁盘I/O指标
```promql
# 容器磁盘读取速率
rate(container_fs_reads_bytes_total{name!=""}[5m])

# 容器磁盘写入速率
rate(container_fs_writes_bytes_total{name!=""}[5m])

# 容器文件系统使用率
(container_fs_usage_bytes{name!=""} / container_fs_limit_bytes{name!=""}) * 100
```

### Node Exporter指标

#### CPU指标
```promql
# 系统CPU使用率
100 - (avg by(instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)

# 各模式CPU使用率
rate(node_cpu_seconds_total[5m])

# 系统负载
node_load1
node_load5
node_load15
```

#### 内存指标
```promql
# 系统内存使用率
(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100

# 可用内存
node_memory_MemAvailable_bytes

# 总内存
node_memory_MemTotal_bytes

# 缓存和缓冲区
node_memory_Cached_bytes
node_memory_Buffers_bytes
```

#### 磁盘指标
```promql
# 磁盘使用率
(1 - (node_filesystem_avail_bytes / node_filesystem_size_bytes)) * 100

# 磁盘读取速率
rate(node_disk_read_bytes_total[5m])

# 磁盘写入速率
rate(node_disk_written_bytes_total[5m])

# 磁盘I/O时间
rate(node_disk_io_time_seconds_total[5m])
```

#### 网络指标
```promql
# 网络接收速率
rate(node_network_receive_bytes_total[5m])

# 网络发送速率
rate(node_network_transmit_bytes_total[5m])

# 网络错误
rate(node_network_receive_errs_total[5m])
rate(node_network_transmit_errs_total[5m])
```

## Grafana仪表板

### 容器监控仪表板

创建 `docker/grafana/provisioning/dashboards/container-monitoring.json`：

```json
{
  "dashboard": {
    "title": "容器资源监控",
    "panels": [
      {
        "title": "容器CPU使用率",
        "targets": [
          {
            "expr": "rate(container_cpu_usage_seconds_total{name!=\"\"}[5m]) * 100"
          }
        ]
      },
      {
        "title": "容器内存使用",
        "targets": [
          {
            "expr": "container_memory_usage_bytes{name!=\"\"}"
          }
        ]
      }
    ]
  }
}
```

### 系统监控仪表板

已包含在 `system-overview.json` 中。

## 告警规则

在 `docker/prometheus/alerts/application.yml` 中已配置容器告警：

```yaml
groups:
  - name: container_alerts
    rules:
      # 容器CPU使用率过高
      - alert: HighContainerCPU
        expr: rate(container_cpu_usage_seconds_total{name!=""}[5m]) * 100 > 80
        for: 10m
        labels:
          severity: warning
        annotations:
          summary: "容器 {{ $labels.name }} CPU使用率过高"

      # 容器内存使用率过高
      - alert: HighContainerMemory
        expr: (container_memory_usage_bytes{name!=""} / container_spec_memory_limit_bytes{name!=""}) * 100 > 80
        for: 10m
        labels:
          severity: warning
        annotations:
          summary: "容器 {{ $labels.name }} 内存使用率过高"
```

## 使用场景

### 1. 监控容器资源使用

**场景**: 查看各个容器的资源使用情况

**查询**:
```promql
# 按容器名称查看CPU使用率
rate(container_cpu_usage_seconds_total{name="community_blog_backend_prod"}[5m]) * 100

# 按容器名称查看内存使用
container_memory_usage_bytes{name="community_blog_backend_prod"}
```

### 2. 识别资源瓶颈

**场景**: 找出资源使用最高的容器

**查询**:
```promql
# CPU使用率最高的5个容器
topk(5, rate(container_cpu_usage_seconds_total{name!=""}[5m]) * 100)

# 内存使用最高的5个容器
topk(5, container_memory_usage_bytes{name!=""})
```

### 3. 容量规划

**场景**: 评估是否需要增加资源

**查询**:
```promql
# 容器内存使用率趋势
(container_memory_usage_bytes{name!=""} / container_spec_memory_limit_bytes{name!=""}) * 100

# 预测未来资源需求
predict_linear(container_memory_usage_bytes{name="community_blog_backend_prod"}[1h], 3600)
```

### 4. 性能优化

**场景**: 识别性能问题

**查询**:
```promql
# 磁盘I/O等待时间
rate(container_fs_io_time_seconds_total{name!=""}[5m])

# 网络延迟
rate(container_network_transmit_packets_dropped_total{name!=""}[5m])
```

## 故障排查

### 问题1: cAdvisor无法启动

**错误**: `Error response from daemon: linux runtime spec devices: error gathering device information while adding custom device "/dev/kmsg"`

**解决方案**:
```yaml
# 移除devices配置（某些系统不支持）
cadvisor:
  # devices:
  #   - /dev/kmsg
```

### 问题2: Node Exporter权限错误

**错误**: `permission denied` 访问 `/proc` 或 `/sys`

**解决方案**:
```yaml
# 确保卷挂载为只读
volumes:
  - /proc:/host/proc:ro
  - /sys:/host/sys:ro
```

### 问题3: 指标数据不完整

**原因**: 卷挂载不正确

**解决方案**:
```bash
# 检查卷挂载
docker-compose exec cadvisor ls -la /rootfs
docker-compose exec node-exporter ls -la /host/proc
```

### 问题4: Prometheus无法抓取数据

**原因**: 网络配置问题

**解决方案**:
```bash
# 检查网络连接
docker-compose exec prometheus wget -O- http://cadvisor:8080/metrics
docker-compose exec prometheus wget -O- http://node-exporter:9100/metrics
```

## 性能影响

### cAdvisor
- **CPU开销**: 1-2%
- **内存开销**: 50-100MB
- **磁盘I/O**: 最小

### Node Exporter
- **CPU开销**: < 1%
- **内存开销**: 20-50MB
- **磁盘I/O**: 最小

## 最佳实践

1. **资源限制**: 为监控服务设置合理的资源限制
2. **数据保留**: 根据需求调整Prometheus数据保留时间
3. **告警阈值**: 根据实际情况调整告警阈值
4. **定期审查**: 定期审查监控数据，优化资源配置
5. **备份配置**: 定期备份Prometheus和Grafana配置

## 安全考虑

1. **网络隔离**: 监控服务应在内部网络中
2. **访问控制**: 限制对监控UI的访问
3. **敏感数据**: 注意不要在指标中暴露敏感信息
4. **特权模式**: cAdvisor需要特权模式，注意安全风险

## 相关资源

- [cAdvisor文档](https://github.com/google/cadvisor)
- [Node Exporter文档](https://github.com/prometheus/node_exporter)
- [Prometheus监控最佳实践](https://prometheus.io/docs/practices/)
- [Docker监控指南](https://docs.docker.com/config/daemon/prometheus/)
