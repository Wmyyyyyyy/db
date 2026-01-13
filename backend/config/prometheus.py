# Django Prometheus配置
# 配置django-prometheus监控指标

from django.conf import settings

# Prometheus配置
PROMETHEUS_ENABLED = getattr(settings, 'PROMETHEUS_ENABLED', False)

# 导出的指标配置
PROMETHEUS_EXPORT_MIGRATIONS = True

# 自定义指标标签
PROMETHEUS_METRICS_EXPORT_PORT = 8000
PROMETHEUS_METRICS_EXPORT_ADDRESS = ''

# 监控的中间件
PROMETHEUS_LATENCY_BUCKETS = (
    0.01, 0.025, 0.05, 0.075, 0.1, 0.25, 0.5, 0.75, 1.0, 2.5, 5.0, 7.5, 10.0, 25.0, 50.0, 75.0, float("inf")
)
