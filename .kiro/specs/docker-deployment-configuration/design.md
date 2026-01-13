# Design Document - Docker部署配置

## Overview

本设计文档详细描述了社区博客系统的Docker容器化部署方案。系统采用微服务架构，包含后端API服务、两个前端应用（Web客户端和管理后台）、PostgreSQL数据库、Redis缓存和Nginx反向代理。设计支持Windows 10本地开发环境和Ubuntu Server生产环境的无缝切换。

### 核心设计目标

1. **环境一致性**: 开发、测试、生产环境使用相同的容器配置
2. **快速启动**: 一键启动完整的开发或生产环境
3. **数据持久化**: 确保数据库和文件不因容器重启而丢失
4. **性能监控**: 集成Prometheus和Grafana监控系统性能
5. **安全性**: 生产环境使用HTTPS，敏感信息通过环境变量管理
6. **可维护性**: 清晰的目录结构和配置文件组织

## Architecture

### 系统架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                         Internet                                 │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ HTTPS (443) / HTTP (80)
                             │
                    ┌────────▼────────┐
                    │  Nginx Proxy    │
                    │  (反向代理)      │
                    └────────┬────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
        │                    │                    │
┌───────▼────────┐  ┌───────▼────────┐  ┌───────▼────────┐
│  Web Client    │  │ Admin Client   │  │  Backend API   │
│  (Vue3 + Vite) │  │ (Vue3 + Vite)  │  │ (Django + DRF) │
│  Port: 5173    │  │  Port: 5174    │  │  Port: 8000    │
└────────────────┘  └────────────────┘  └───────┬────────┘
                                                 │
                                    ┌────────────┼────────────┐
                                    │            │            │
                            ┌───────▼──────┐ ┌──▼──────┐ ┌──▼──────────┐
                            │ PostgreSQL   │ │  Redis  │ │ Prometheus  │
                            │   Database   │ │  Cache  │ │  Monitoring │
                            │  Port: 5432  │ │Port:6379│ │ Port: 9090  │
                            └──────────────┘ └─────────┘ └─────────────┘
```

### 服务组件说明


| 服务名称 | 技术栈 | 端口 | 说明 |
|---------|--------|------|------|
| nginx | Nginx 1.25 | 80, 443 | 反向代理和静态文件服务 |
| backend | Django 3.2 + Python 3.10 | 8000 | REST API后端服务 |
| web-client | Vue 3 + Vite | 5173 | 用户端前端应用 |
| admin-client | Vue 3 + Vite | 5174 | 管理后台前端应用 |
| db | PostgreSQL 14 | 5432 | 关系型数据库 |
| redis | Redis 7 | 6379 | 缓存和会话存储 |
| prometheus | Prometheus | 9090 | 性能监控数据收集 |
| grafana | Grafana | 3000 | 监控数据可视化 |

## Components and Interfaces

### 1. Docker Compose配置

#### 1.1 开发环境配置 (docker-compose.dev.yml)

**设计原则**:
- 使用卷挂载实现代码热更新
- 暴露所有服务端口便于调试
- 使用开发环境配置文件
- 启用详细日志输出

**关键配置**:
```yaml
services:
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile.dev
    volumes:
      - ./backend:/app  # 代码热更新
    environment:
      - DEBUG=True
    ports:
      - "8000:8000"  # 直接暴露端口
```

#### 1.2 生产环境配置 (docker-compose.prod.yml)

**设计原则**:
- 使用优化的生产镜像
- 限制容器资源使用
- 只暴露必要端口
- 配置自动重启策略
- 集成监控服务

**关键配置**:
```yaml
services:
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile.prod
    deploy:
      resources:
        limits:
          cpus: '1.0'
          memory: 1G
    restart: always
```

### 2. Dockerfile设计

#### 2.1 后端Dockerfile (多阶段构建)

**开发环境 (Dockerfile.dev)**:
```dockerfile
FROM python:3.10-slim

WORKDIR /app

# 安装系统依赖
RUN apt-get update && apt-get install -y \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# 安装Python依赖
COPY requirements/development.txt .
RUN pip install --no-cache-dir -r development.txt

# 复制代码（开发环境通过卷挂载）
COPY . .

# 暴露端口
EXPOSE 8000

# 启动命令（使用Django开发服务器）
CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]
```

**生产环境 (Dockerfile.prod)**:
```dockerfile
# 构建阶段
FROM python:3.10-slim as builder

WORKDIR /app

# 安装构建依赖
RUN apt-get update && apt-get install -y \
    gcc \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# 安装Python依赖
COPY requirements/production.txt .
RUN pip install --no-cache-dir --user -r production.txt

# 运行阶段
FROM python:3.10-slim

WORKDIR /app

# 只复制必要的运行时依赖
COPY --from=builder /root/.local /root/.local
ENV PATH=/root/.local/bin:$PATH

# 安装运行时依赖
RUN apt-get update && apt-get install -y \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# 复制应用代码
COPY . .

# 创建非root用户
RUN useradd -m -u 1000 appuser && \
    chown -R appuser:appuser /app
USER appuser

# 暴露端口
EXPOSE 8000

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD python -c "import requests; requests.get('http://localhost:8000/api/v1/health/')"

# 启动命令（使用Gunicorn）
CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "4"]
```

#### 2.2 前端Dockerfile (多阶段构建)

**Web客户端和管理后台共用相同的构建模式**:

```dockerfile
# 构建阶段
FROM node:18-alpine as builder

WORKDIR /app

# 复制package文件
COPY package*.json ./

# 安装依赖
RUN npm ci

# 复制源代码
COPY . .

# 构建生产版本
RUN npm run build

# 运行阶段
FROM nginx:1.25-alpine

# 复制构建产物
COPY --from=builder /app/dist /usr/share/nginx/html

# 复制Nginx配置
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 暴露端口
EXPOSE 80

# 健康检查
HEALTHCHECK --interval=30s --timeout=3s \
    CMD wget --quiet --tries=1 --spider http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
```

### 3. Nginx配置

#### 3.1 开发环境Nginx配置

**功能**:
- 反向代理到各个服务
- 简单的HTTP配置
- CORS支持

```nginx
upstream backend {
    server backend:8000;
}

upstream web_client {
    server web-client:5173;
}

upstream admin_client {
    server admin-client:5174;
}

server {
    listen 80;
    server_name localhost;

    # API代理
    location /api/ {
        proxy_pass http://backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # Web客户端
    location / {
        proxy_pass http://web_client;
        proxy_set_header Host $host;
    }

    # 管理后台
    location /admin-panel/ {
        proxy_pass http://admin_client;
        proxy_set_header Host $host;
    }
}
```

#### 3.2 生产环境Nginx配置

**功能**:
- HTTPS配置
- HTTP到HTTPS重定向
- 静态文件缓存
- Gzip压缩
- 安全头设置

```nginx
# HTTP重定向到HTTPS
server {
    listen 80;
    server_name benevolence.com.cn www.benevolence.com.cn;
    return 301 https://$server_name$request_uri;
}

# HTTPS配置
server {
    listen 443 ssl http2;
    server_name benevolence.com.cn www.benevolence.com.cn;

    # SSL证书配置
    ssl_certificate /etc/nginx/ssl/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # 安全头
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Gzip压缩
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript 
               application/x-javascript application/xml+rss 
               application/json application/javascript;

    # API代理
    location /api/ {
        proxy_pass http://backend:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # 静态文件
    location /static/ {
        alias /app/static/;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    # 媒体文件
    location /media/ {
        alias /app/media/;
        expires 7d;
        add_header Cache-Control "public";
    }

    # Web客户端
    location / {
        root /usr/share/nginx/html/web;
        try_files $uri $uri/ /index.html;
        expires 1h;
    }

    # 管理后台
    location /admin-panel/ {
        root /usr/share/nginx/html/admin;
        try_files $uri $uri/ /admin-panel/index.html;
        expires 1h;
    }
}
```

## Data Models

### 1. Docker卷设计

**持久化数据卷**:

| 卷名称 | 挂载路径 | 用途 | 备份策略 |
|--------|---------|------|---------|
| postgres_data | /var/lib/postgresql/data | 数据库数据 | 每日备份 |
| redis_data | /data | Redis持久化数据 | 每日备份 |
| media_files | /app/media | 用户上传文件 | 实时同步 |
| static_files | /app/static | 静态文件 | 构建时生成 |
| prometheus_data | /prometheus | 监控数据 | 每周备份 |
| grafana_data | /var/lib/grafana | Grafana配置 | 每周备份 |
| nginx_logs | /var/log/nginx | Nginx日志 | 日志轮转 |

### 2. 环境变量设计

#### 2.1 开发环境变量 (.env.development)

```bash
# 环境标识
ENVIRONMENT=development

# Django配置
DEBUG=True
SECRET_KEY=dev-secret-key-change-in-production
DJANGO_SETTINGS_MODULE=config.settings.development

# 数据库配置
DB_NAME=community_blog
DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=db
DB_PORT=5432

# Redis配置
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_DB=0
REDIS_URL=redis://redis:6379/0

# JWT配置
JWT_SECRET_KEY=dev-jwt-secret
JWT_EXPIRATION_HOURS=24

# CORS配置
ALLOWED_HOSTS=localhost,127.0.0.1,backend
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174,http://localhost

# 前端API地址
VITE_API_BASE_URL=http://localhost/api/v1
```

#### 2.2 生产环境变量 (.env.production)

```bash
# 环境标识
ENVIRONMENT=production

# Django配置
DEBUG=False
SECRET_KEY=${DJANGO_SECRET_KEY}  # 从外部注入
DJANGO_SETTINGS_MODULE=config.settings.production

# 数据库配置
DB_NAME=blog_db
DB_USER=blog_user
DB_PASSWORD=${DB_PASSWORD}  # 从外部注入
DB_HOST=db
DB_PORT=5432

# Redis配置
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_DB=0
REDIS_URL=redis://redis:6379/0

# JWT配置
JWT_SECRET_KEY=${JWT_SECRET_KEY}  # 从外部注入
JWT_EXPIRATION_HOURS=24

# 域名配置
ALLOWED_HOSTS=benevolence.com.cn,www.benevolence.com.cn
CORS_ALLOWED_ORIGINS=https://benevolence.com.cn,https://www.benevolence.com.cn

# 前端API地址
VITE_API_BASE_URL=https://benevolence.com.cn/api/v1

# 安全配置
SECURE_SSL_REDIRECT=True
SESSION_COOKIE_SECURE=True
CSRF_COOKIE_SECURE=True

# 监控配置
PROMETHEUS_ENABLED=True
GRAFANA_ADMIN_PASSWORD=${GRAFANA_PASSWORD}  # 从外部注入
```

### 3. 网络设计

**Docker网络配置**:

```yaml
networks:
  frontend:
    driver: bridge
    ipam:
      config:
        - subnet: 172.20.0.0/16
  backend:
    driver: bridge
    internal: true  # 内部网络，不对外
    ipam:
      config:
        - subnet: 172.21.0.0/16
```

**网络隔离策略**:
- `frontend`网络: Nginx、前端应用、后端API
- `backend`网络: 后端API、数据库、Redis、监控服务
- 数据库和Redis只在backend网络中，不直接暴露

## Correctness Properties

*属性是系统应该在所有有效执行中保持为真的特征或行为——本质上是关于系统应该做什么的形式化陈述。属性作为人类可读规范和机器可验证正确性保证之间的桥梁。*

### Property 1: 服务启动完整性
*对于任何*环境（开发或生产），当执行docker-compose up命令时，所有定义的服务容器应该成功启动并达到健康状态。
**Validates: Requirements 1.1, 2.1**

### Property 2: 数据持久化一致性
*对于任何*数据写入操作（数据库记录或文件上传），在容器重启后，数据应该保持完整且可访问。
**Validates: Requirements 1.4, 5.1, 5.2, 5.3, 5.5**

### Property 3: 环境配置隔离性
*对于任何*环境切换操作，系统应该加载对应环境的配置文件，且不同环境的配置不应相互影响。
**Validates: Requirements 3.1, 3.3, 3.4**

### Property 4: 服务健康检查有效性
*对于任何*运行中的服务，健康检查应该能够正确识别服务状态，不健康的服务应该被自动重启。
**Validates: Requirements 4.1, 4.2, 4.3**

### Property 5: 网络通信安全性
*对于任何*服务间通信，应该通过Docker内部网络进行，且只有Nginx代理端口对外暴露。
**Validates: Requirements 6.1, 6.2, 6.3, 6.4**

### Property 6: 构建缓存优化
*对于任何*镜像构建操作，当依赖未变化时，应该使用缓存层加速构建过程。
**Validates: Requirements 7.2**

### Property 7: 日志输出规范性
*对于任何*服务运行时，应该输出结构化日志，且生产环境不应输出DEBUG级别日志。
**Validates: Requirements 8.1, 8.5**

### Property 8: HTTPS重定向正确性
*对于任何*生产环境的HTTP请求，应该被自动重定向到对应的HTTPS地址。
**Validates: Requirements 9.2**

### Property 9: 依赖版本固定性
*对于任何*生产环境构建，应该安装固定版本的依赖包（包括psycopg2-binary==2.9.9）。
**Validates: Requirements 13.1, 13.2**

### Property 10: 监控数据收集完整性
*对于任何*生产环境运行时，监控服务应该持续收集CPU、内存、磁盘使用率和容器资源使用情况。
**Validates: Requirements 14.1, 14.2**

## Error Handling

### 1. 容器启动失败

**场景**: 容器因配置错误或依赖问题无法启动

**处理策略**:
```yaml
# docker-compose配置
services:
  backend:
    restart: on-failure:3  # 失败后重试3次
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy
```

**日志记录**:
- 记录启动失败原因
- 输出依赖服务状态
- 提供故障排查建议

### 2. 健康检查失败

**场景**: 服务运行但健康检查持续失败

**处理策略**:
```dockerfile
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:8000/health/ || exit 1
```

**自动恢复**:
- 3次健康检查失败后自动重启容器
- 记录失败日志
- 发送告警通知（生产环境）

### 3. 数据库连接失败

**场景**: 后端无法连接到数据库

**处理策略**:
```python
# Django settings
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'CONN_MAX_AGE': 600,  # 连接池
        'OPTIONS': {
            'connect_timeout': 10,
            'options': '-c statement_timeout=30000'
        }
    }
}
```

**重试机制**:
- 启动时等待数据库就绪（depends_on + healthcheck）
- 连接失败时自动重试
- 记录连接错误日志

### 4. 磁盘空间不足

**场景**: 卷空间耗尽导致服务异常

**监控和告警**:
```yaml
# Prometheus告警规则
- alert: DiskSpaceWarning
  expr: (node_filesystem_avail_bytes / node_filesystem_size_bytes) < 0.2
  for: 5m
  annotations:
    summary: "磁盘空间不足警告"
```

**处理策略**:
- 配置日志轮转
- 定期清理临时文件
- 监控磁盘使用率

### 5. 内存溢出

**场景**: 容器内存使用超过限制

**资源限制**:
```yaml
services:
  backend:
    deploy:
      resources:
        limits:
          memory: 1G
        reservations:
          memory: 512M
```

**处理策略**:
- 设置合理的内存限制
- 监控内存使用趋势
- OOM时自动重启容器

## Testing Strategy

### 1. 单元测试

**测试范围**:
- Docker Compose配置文件语法验证
- Dockerfile构建测试
- 环境变量加载测试

**测试工具**:
- `docker-compose config`: 验证配置文件
- `hadolint`: Dockerfile最佳实践检查
- `shellcheck`: Shell脚本检查

**测试示例**:
```bash
# 验证docker-compose配置
docker-compose -f docker-compose.dev.yml config

# 检查Dockerfile
hadolint backend/Dockerfile.prod

# 测试镜像构建
docker build -t test-backend -f backend/Dockerfile.prod backend/
```

### 2. 集成测试

**测试场景**:
- 完整环境启动测试
- 服务间通信测试
- 数据持久化测试
- 健康检查测试

**测试脚本**:
```bash
#!/bin/bash
# test-integration.sh

# 启动服务
docker-compose -f docker-compose.dev.yml up -d

# 等待服务就绪
sleep 30

# 测试后端API
curl -f http://localhost/api/v1/health/ || exit 1

# 测试前端
curl -f http://localhost/ || exit 1

# 测试数据库连接
docker-compose exec backend python manage.py check --database default || exit 1

# 清理
docker-compose -f docker-compose.dev.yml down
```

### 3. 性能测试

**测试指标**:
- 容器启动时间
- 镜像大小
- 内存使用
- 响应时间

**测试工具**:
- `docker stats`: 监控容器资源使用
- `ab` (Apache Bench): HTTP性能测试
- `docker images`: 检查镜像大小

### 4. 安全测试

**测试项目**:
- 镜像漏洞扫描
- 端口暴露检查
- 权限配置验证
- SSL配置测试

**测试工具**:
```bash
# 扫描镜像漏洞
docker scan backend:latest

# 检查运行中的容器
docker ps --format "table {{.Names}}\t{{.Ports}}"

# 测试SSL配置
testssl.sh https://benevolence.com.cn
```

### 5. 部署测试

**测试流程**:
1. 本地构建和测试
2. 推送到测试环境
3. 执行自动化测试
4. 部署到生产环境
5. 验证生产环境

**部署验证脚本**:
```bash
#!/bin/bash
# verify-deployment.sh

# 检查所有容器状态
docker-compose ps | grep -q "Up" || exit 1

# 检查健康状态
docker-compose ps | grep -q "healthy" || exit 1

# 测试API响应
curl -f https://benevolence.com.cn/api/v1/health/ || exit 1

# 检查监控服务
curl -f http://localhost:9090/-/healthy || exit 1

echo "部署验证成功"
```

---

**设计文档完成**

本设计提供了完整的Docker容器化部署方案，包括：
- 清晰的架构设计
- 详细的组件配置
- 完善的错误处理
- 全面的测试策略

下一步将创建实施任务列表（tasks.md）。
