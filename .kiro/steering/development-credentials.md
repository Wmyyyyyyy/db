---
inclusion: manual
---

# 开发环境凭据信息

## 数据库密码

### PostgreSQL
- **密码**: `qwe112233`
- **用户**: `postgres`
- **数据库**: `community_blog`
- **主机**: `localhost`
- **端口**: `5432`

### Redis
- **密码**: `qwe112233`
- **主机**: `localhost`
- **端口**: `6379`
- **数据库**: `0`

## 环境变量配置

开发环境已在 `backend/.env.development` 文件中配置：

```bash
# 数据库配置
DB_NAME=community_blog
DB_USER=postgres
DB_PASSWORD=qwe112233
DB_HOST=localhost
DB_PORT=5432

# Redis配置
REDIS_URL=redis://default:qwe112233@localhost:6379/0

# 其他开发配置
DEBUG=True
SECRET_KEY=django-insecure-development-key-change-in-production
JWT_SECRET_KEY=jwt-secret-key-for-development
```

## 开发环境设置

### 1. PostgreSQL 设置

```bash
# 创建数据库
createdb community_blog

# 或使用 psql
psql -U postgres
CREATE DATABASE community_blog;
```

### 2. Redis 设置

```bash
# 启动 Redis 服务器（带密码）
redis-server --requirepass qwe112233

# 或在 redis.conf 中配置
requirepass qwe112233
```

### 3. Django 迁移

```bash
cd backend
python manage.py migrate
python manage.py createsuperuser
```

## Docker 开发环境

如果使用 Docker Compose，相关服务配置：

```yaml
# docker-compose.yml 中的数据库服务
postgres:
  image: postgres:14
  environment:
    POSTGRES_DB: community_blog
    POSTGRES_USER: postgres
    POSTGRES_PASSWORD: qwe112233

redis:
  image: redis:7-alpine
  command: redis-server --requirepass qwe112233
```

## 安全注意事项

### 开发环境安全

1. **仅限本地使用**
   - 这些密码仅用于本地开发环境
   - 不要在生产环境使用相同密码

2. **网络隔离**
   - 确保开发环境数据库不暴露到公网
   - 使用防火墙限制外部访问

3. **测试数据**
   - 不要在开发环境存储真实用户数据
   - 定期清理测试数据

### 生产环境迁移

当部署到生产环境时：

- [ ] 更改所有密码为强密码
- [ ] 使用环境变量或密钥管理服务
- [ ] 启用 SSL/TLS 连接
- [ ] 配置防火墙和网络安全
- [ ] 设置备份和监控

## 常见问题

### 连接问题

1. **PostgreSQL 连接失败**
   ```bash
   # 检查服务状态
   pg_ctl status
   
   # 启动服务
   pg_ctl start
   ```

2. **Redis 连接失败**
   ```bash
   # 测试连接
   redis-cli -a qwe112233 ping
   
   # 应返回 PONG
   ```

3. **Django 数据库错误**
   ```bash
   # 重置迁移
   python manage.py migrate --fake-initial
   
   # 或重新创建数据库
   dropdb community_blog
   createdb community_blog
   python manage.py migrate
   ```

## 开发工具配置

### IDE 数据库连接

在 IDE 中配置数据库连接：

- **主机**: localhost
- **端口**: 5432
- **数据库**: community_blog
- **用户名**: postgres
- **密码**: qwe112233

### Redis 客户端

推荐使用的 Redis 客户端工具：

- Redis Desktop Manager
- RedisInsight
- 命令行: `redis-cli -a qwe112233`

## 快速启动指南

1. **启动数据库服务**
   ```bash
   # PostgreSQL
   pg_ctl start
   
   # Redis
   redis-server --requirepass qwe112233
   ```

2. **启动 Django 开发服务器**
   ```bash
   cd backend
   python manage.py runserver
   ```

3. **启动前端开发服务器**
   ```bash
   cd web-client
   npm run dev
   ```

4. **运行测试**
   ```bash
   # 后端测试
   cd backend
   pytest
   
   # 前端测试
   cd web-client
   npm run test
   ```

5. **其他**
    curl -s 命令 换成：Invoke-WebRequest -Uri;
    严禁使用curl -s 命令