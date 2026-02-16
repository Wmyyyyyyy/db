# 开发环境Docker部署指南

## 前置要求

- Docker Desktop (Windows/Mac) 或 Docker Engine (Linux)
- Docker Compose V2
- 至少 4GB 可用内存
- 至少 10GB 可用磁盘空间

## 快速开始

### 1. 启动所有服务

```bash
# 在项目根目录执行
docker-compose -f docker-compose.dev.yml up -d
```

### 2. 查看服务状态

```bash
docker-compose -f docker-compose.dev.yml ps
```

### 3. 查看日志

```bash
# 查看所有服务日志
docker-compose -f docker-compose.dev.yml logs -f

# 查看特定服务日志
docker-compose -f docker-compose.dev.yml logs -f backend
docker-compose -f docker-compose.dev.yml logs -f web-client
docker-compose -f docker-compose.dev.yml logs -f admin-client
```

### 4. 停止服务

```bash
docker-compose -f docker-compose.dev.yml down
```

### 5. 停止服务并删除数据卷

```bash
docker-compose -f docker-compose.dev.yml down -v
```

## 服务访问地址

- **后端API**: http://localhost:8000
- **Web客户端**: http://localhost:5173
- **管理后台**: http://localhost:5174
- **PostgreSQL**: localhost:5432
- **Redis**: localhost:6379

## 初始化数据库

首次启动后，需要执行数据库迁移：

```bash
# 进入后端容器
docker-compose -f docker-compose.dev.yml exec backend bash

# 执行迁移
python manage.py migrate

# 创建超级用户（可选）
python manage.py createsuperuser

# 退出容器
exit
```

## 热更新说明

### 后端热更新

- 修改Python代码后，Django开发服务器会自动重载
- 无需重启容器

### 前端热更新

- 修改Vue代码后，Vite会自动热更新
- 浏览器会自动刷新
- 无需重启容器

## 常见问题

### 1. 端口被占用

如果端口被占用，可以修改 `docker-compose.dev.yml` 中的端口映射：

```yaml
ports:
  - "8001:8000"  # 将主机端口改为8001
```

### 2. 数据库连接失败

确保数据库服务已启动并健康：

```bash
docker-compose -f docker-compose.dev.yml ps db
```

如果状态不是 `healthy`，查看日志：

```bash
docker-compose -f docker-compose.dev.yml logs db
```

### 3. 前端依赖安装失败

删除 node_modules 卷并重新构建：

```bash
docker-compose -f docker-compose.dev.yml down
docker volume rm community_blog_web_node_modules_dev
docker-compose -f docker-compose.dev.yml up -d --build web-client
```

### 4. 清理所有数据

```bash
# 停止所有服务
docker-compose -f docker-compose.dev.yml down

# 删除所有数据卷
docker volume rm community_blog_postgres_data_dev
docker volume rm community_blog_redis_data_dev
docker volume rm community_blog_media_files_dev
docker volume rm community_blog_backend_logs_dev

# 重新启动
docker-compose -f docker-compose.dev.yml up -d
```

## 开发工作流

### 1. 启动开发环境

```bash
docker-compose -f docker-compose.dev.yml up -d
```

### 2. 开发代码

- 后端代码：修改 `backend/` 目录下的文件
- Web客户端：修改 `web-client/` 目录下的文件
- 管理后台：修改 `admin-client/` 目录下的文件

### 3. 查看日志调试

```bash
docker-compose -f docker-compose.dev.yml logs -f backend
```

### 4. 执行管理命令

```bash
# 进入后端容器
docker-compose -f docker-compose.dev.yml exec backend bash

# 执行Django管理命令
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
python manage.py collectstatic
```

### 5. 停止开发环境

```bash
docker-compose -f docker-compose.dev.yml down
```

## 网络架构

```
┌─────────────────────────────────────────────────────────┐
│                    Host Machine                          │
│                                                          │
│  ┌────────────────────────────────────────────────┐    │
│  │         Frontend Network (Bridge)              │    │
│  │                                                 │    │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐    │    │
│  │  │ Backend  │  │   Web    │  │  Admin   │    │    │
│  │  │  :8000   │  │  :5173   │  │  :5174   │    │    │
│  │  └──────────┘  └──────────┘  └──────────┘    │    │
│  └────────────────────────────────────────────────┘    │
│                                                          │
│  ┌────────────────────────────────────────────────┐    │
│  │         Backend Network (Bridge)               │    │
│  │                                                 │    │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐    │    │
│  │  │ Backend  │  │    DB    │  │  Redis   │    │    │
│  │  │          │  │  :5432   │  │  :6379   │    │    │
│  │  └──────────┘  └──────────┘  └──────────┘    │    │
│  └────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────┘
```

## 数据持久化

以下数据会持久化保存：

- **postgres_data_dev**: PostgreSQL数据库数据
- **redis_data_dev**: Redis缓存数据
- **media_files_dev**: 用户上传的媒体文件
- **backend_logs_dev**: 后端日志文件

即使删除容器，这些数据也会保留。

## 性能优化建议

### Windows用户

1. 使用WSL2后端（推荐）
2. 将项目放在WSL2文件系统中（而不是Windows文件系统）
3. 在Docker Desktop设置中分配足够的资源

### Mac用户

1. 使用VirtioFS文件共享（Docker Desktop 4.6+）
2. 在Docker Desktop设置中分配足够的资源

### Linux用户

1. 确保Docker守护进程有足够的资源
2. 考虑使用overlay2存储驱动

## 故障排查

### 查看容器状态

```bash
docker-compose -f docker-compose.dev.yml ps
```

### 查看容器资源使用

```bash
docker stats
```

### 重新构建服务

```bash
docker-compose -f docker-compose.dev.yml up -d --build
```

### 进入容器调试

```bash
# 进入后端容器
docker-compose -f docker-compose.dev.yml exec backend bash

# 进入数据库容器
docker-compose -f docker-compose.dev.yml exec db psql -U postgres -d community_blog

# 进入Redis容器
docker-compose -f docker-compose.dev.yml exec redis redis-cli
```

## 下一步

- 查看 [生产环境部署指南](./README.prod.md)
- 查看 [故障排查指南](./TROUBLESHOOTING.md)
- 查看 [性能优化指南](./PERFORMANCE.md)
