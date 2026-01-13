# 生产环境部署指南

## 概述

本文档描述如何使用Docker Compose在Ubuntu Server上部署社区博客系统的生产环境。

## 系统要求

### 硬件要求
- CPU: 4核心或以上
- 内存: 8GB或以上
- 磁盘: 50GB或以上可用空间
- 网络: 稳定的互联网连接

### 软件要求
- 操作系统: Ubuntu Server 24.04 LTS
- Docker: 20.10或以上
- Docker Compose: 2.0或以上

## 架构说明

生产环境包含以下服务：

| 服务 | 说明 | 端口 | 资源限制 |
|------|------|------|----------|
| nginx | 反向代理和静态文件服务 | 80, 443 | CPU: 0.5核, 内存: 512MB |
| backend | Django后端API | 8000 (内部) | CPU: 1核, 内存: 1GB |
| db | PostgreSQL数据库 | 5432 (内部) | CPU: 1核, 内存: 1GB |
| redis | Redis缓存 | 6379 (内部) | CPU: 0.5核, 内存: 512MB |
| prometheus | 性能监控 | 9090 (内部) | CPU: 0.5核, 内存: 1GB |
| grafana | 监控可视化 | 3000 (内部) | CPU: 0.5核, 内存: 512MB |

## 网络架构

```
Internet
    │
    ├─ 80/443 (HTTP/HTTPS)
    │
    ▼
┌─────────────────────────────────────────┐
│  frontend 网络 (172.20.0.0/16)          │
│  ┌──────────┐  ┌─────────┐             │
│  │  nginx   │  │ backend │             │
│  └──────────┘  └─────────┘             │
└─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────┐
│  backend 网络 (172.21.0.0/16) - 内部    │
│  ┌─────┐  ┌───────┐  ┌──────────────┐  │
│  │ db  │  │ redis │  │ prometheus   │  │
│  └─────┘  └───────┘  │ grafana      │  │
│                      └──────────────┘  │
└─────────────────────────────────────────┘
```

## 部署步骤

### 1. 准备服务器

```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# 安装Docker Compose
sudo apt install docker-compose-plugin -y

# 验证安装
docker --version
docker compose version
```

### 2. 配置防火墙

```bash
# 允许HTTP和HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# 允许SSH（如果还没有）
sudo ufw allow 22/tcp

# 启用防火墙
sudo ufw enable
```

### 3. 克隆项目代码

```bash
# 克隆仓库
git clone <repository-url> /opt/community-blog
cd /opt/community-blog

# 切换到生产分支
git checkout main
```

### 4. 配置环境变量

```bash
# 复制环境变量模板
cp .env.production.example .env.production

# 编辑环境变量（使用你喜欢的编辑器）
nano .env.production
```

**必须修改的配置项**：
- `DJANGO_SECRET_KEY`: Django密钥
- `JWT_SECRET_KEY`: JWT密钥
- `DB_PASSWORD`: 数据库密码
- `GRAFANA_ADMIN_PASSWORD`: Grafana管理员密码
- `ALLOWED_HOSTS`: 你的域名
- `CORS_ALLOWED_ORIGINS`: 你的域名（HTTPS）

**生成随机密钥**：
```bash
# 生成Django密钥
python3 -c "import secrets; print(secrets.token_urlsafe(50))"

# 或使用OpenSSL
openssl rand -base64 50
```

### 5. 配置SSL证书

#### 使用Let's Encrypt（推荐）

```bash
# 安装Certbot
sudo apt install certbot -y

# 获取证书
sudo certbot certonly --standalone -d benevolence.com.cn -d www.benevolence.com.cn

# 复制证书到项目目录
sudo cp /etc/letsencrypt/live/benevolence.com.cn/fullchain.pem docker/nginx/ssl/
sudo cp /etc/letsencrypt/live/benevolence.com.cn/privkey.pem docker/nginx/ssl/

# 设置权限
sudo chmod 644 docker/nginx/ssl/fullchain.pem
sudo chmod 600 docker/nginx/ssl/privkey.pem
```

#### 使用自签名证书（仅用于测试）

```bash
# 生成自签名证书
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout docker/nginx/ssl/privkey.pem \
  -out docker/nginx/ssl/fullchain.pem \
  -subj "/C=CN/ST=Beijing/L=Beijing/O=Community/CN=benevolence.com.cn"
```

### 6. 构建前端应用

```bash
# 构建Web客户端
cd web-client
npm install
npm run build
cd ..

# 构建管理后台
cd admin-client
npm install
npm run build
cd ..

# 复制构建产物到数据卷
# 这将在首次启动时自动完成
```

### 7. 启动服务

```bash
# 加载环境变量
export $(cat .env.production | xargs)

# 构建镜像
docker compose -f docker-compose.prod.yml build

# 启动服务
docker compose -f docker-compose.prod.yml up -d

# 查看服务状态
docker compose -f docker-compose.prod.yml ps

# 查看日志
docker compose -f docker-compose.prod.yml logs -f
```

### 8. 初始化数据库

```bash
# 执行数据库迁移
docker compose -f docker-compose.prod.yml exec backend python manage.py migrate

# 创建超级用户
docker compose -f docker-compose.prod.yml exec backend python manage.py createsuperuser

# 收集静态文件
docker compose -f docker-compose.prod.yml exec backend python manage.py collectstatic --noinput
```

### 9. 验证部署

```bash
# 检查所有容器是否健康
docker compose -f docker-compose.prod.yml ps

# 测试API
curl -f https://benevolence.com.cn/api/v1/health/

# 测试前端
curl -f https://benevolence.com.cn/

# 检查Prometheus
curl -f http://localhost:9090/-/healthy

# 检查Grafana
curl -f http://localhost:3000/api/health
```

## 服务管理

### 启动服务
```bash
docker compose -f docker-compose.prod.yml up -d
```

### 停止服务
```bash
docker compose -f docker-compose.prod.yml stop
```

### 重启服务
```bash
docker compose -f docker-compose.prod.yml restart
```

### 查看日志
```bash
# 查看所有服务日志
docker compose -f docker-compose.prod.yml logs -f

# 查看特定服务日志
docker compose -f docker-compose.prod.yml logs -f backend
docker compose -f docker-compose.prod.yml logs -f nginx
```

### 更新服务
```bash
# 拉取最新代码
git pull

# 重新构建镜像
docker compose -f docker-compose.prod.yml build

# 重启服务
docker compose -f docker-compose.prod.yml up -d

# 执行数据库迁移（如果有）
docker compose -f docker-compose.prod.yml exec backend python manage.py migrate
```

## 数据备份

### 备份数据库

```bash
# 创建备份目录
mkdir -p /opt/backups/database

# 备份数据库
docker compose -f docker-compose.prod.yml exec -T db pg_dump -U blog_user blog_db > /opt/backups/database/backup_$(date +%Y%m%d_%H%M%S).sql

# 压缩备份
gzip /opt/backups/database/backup_*.sql
```

### 备份媒体文件

```bash
# 创建备份目录
mkdir -p /opt/backups/media

# 备份媒体文件
docker run --rm -v community_blog_media_files_prod:/data -v /opt/backups/media:/backup alpine tar czf /backup/media_$(date +%Y%m%d_%H%M%S).tar.gz -C /data .
```

### 自动备份脚本

创建 `/opt/scripts/backup.sh`:

```bash
#!/bin/bash

BACKUP_DIR="/opt/backups"
DATE=$(date +%Y%m%d_%H%M%S)

# 备份数据库
docker compose -f /opt/community-blog/docker-compose.prod.yml exec -T db pg_dump -U blog_user blog_db | gzip > $BACKUP_DIR/database/backup_$DATE.sql.gz

# 备份媒体文件
docker run --rm -v community_blog_media_files_prod:/data -v $BACKUP_DIR/media:/backup alpine tar czf /backup/media_$DATE.tar.gz -C /data .

# 删除30天前的备份
find $BACKUP_DIR/database -name "*.sql.gz" -mtime +30 -delete
find $BACKUP_DIR/media -name "*.tar.gz" -mtime +30 -delete

echo "Backup completed: $DATE"
```

添加到crontab（每天凌晨2点执行）:
```bash
chmod +x /opt/scripts/backup.sh
crontab -e
# 添加以下行
0 2 * * * /opt/scripts/backup.sh >> /var/log/backup.log 2>&1
```

## 数据恢复

### 恢复数据库

```bash
# 解压备份
gunzip backup_20260106_020000.sql.gz

# 恢复数据库
docker compose -f docker-compose.prod.yml exec -T db psql -U blog_user blog_db < backup_20260106_020000.sql
```

### 恢复媒体文件

```bash
# 恢复媒体文件
docker run --rm -v community_blog_media_files_prod:/data -v /opt/backups/media:/backup alpine tar xzf /backup/media_20260106_020000.tar.gz -C /data
```

## 监控和告警

### 访问Prometheus

Prometheus运行在内部网络，需要通过SSH隧道访问：

```bash
# 在本地机器上执行
ssh -L 9090:localhost:9090 user@your-server-ip
```

然后在浏览器访问: http://localhost:9090

### 访问Grafana

Grafana也运行在内部网络，需要通过SSH隧道访问：

```bash
# 在本地机器上执行
ssh -L 3000:localhost:3000 user@your-server-ip
```

然后在浏览器访问: http://localhost:3000

默认登录信息：
- 用户名: admin
- 密码: 在 `.env.production` 中配置的 `GRAFANA_ADMIN_PASSWORD`

## 性能优化

### 数据库优化

```bash
# 进入数据库容器
docker compose -f docker-compose.prod.yml exec db psql -U blog_user blog_db

# 分析表
ANALYZE;

# 重建索引
REINDEX DATABASE blog_db;
```

### 清理Docker资源

```bash
# 清理未使用的镜像
docker image prune -a

# 清理未使用的卷
docker volume prune

# 清理未使用的网络
docker network prune

# 清理所有未使用的资源
docker system prune -a
```

## 故障排查

### 容器无法启动

```bash
# 查看容器状态
docker compose -f docker-compose.prod.yml ps

# 查看容器日志
docker compose -f docker-compose.prod.yml logs <service-name>

# 检查容器健康状态
docker inspect <container-name> | grep -A 10 Health
```

### 数据库连接失败

```bash
# 检查数据库容器是否运行
docker compose -f docker-compose.prod.yml ps db

# 测试数据库连接
docker compose -f docker-compose.prod.yml exec db psql -U blog_user -d blog_db -c "SELECT 1;"

# 检查环境变量
docker compose -f docker-compose.prod.yml exec backend env | grep DB_
```

### Nginx 502错误

```bash
# 检查后端服务是否运行
docker compose -f docker-compose.prod.yml ps backend

# 检查后端健康状态
docker compose -f docker-compose.prod.yml exec backend curl http://localhost:8000/api/v1/health/

# 查看Nginx日志
docker compose -f docker-compose.prod.yml logs nginx
```

### SSL证书问题

```bash
# 检查证书文件
ls -la docker/nginx/ssl/

# 测试SSL配置
openssl s_client -connect benevolence.com.cn:443 -servername benevolence.com.cn

# 查看证书信息
openssl x509 -in docker/nginx/ssl/fullchain.pem -text -noout
```

## 安全建议

1. **定期更新系统和Docker**
   ```bash
   sudo apt update && sudo apt upgrade -y
   ```

2. **使用强密码**
   - 所有密码至少20个字符
   - 包含大小写字母、数字和特殊字符

3. **限制SSH访问**
   - 禁用root登录
   - 使用SSH密钥认证
   - 更改默认SSH端口

4. **配置防火墙**
   - 只开放必要的端口（80, 443, 22）
   - 使用fail2ban防止暴力破解

5. **定期备份**
   - 每天自动备份数据库和媒体文件
   - 将备份存储在不同的位置

6. **监控日志**
   - 定期检查应用日志
   - 设置告警规则

7. **SSL证书自动续期**
   ```bash
   # 添加到crontab
   0 0 1 * * certbot renew --quiet && docker compose -f /opt/community-blog/docker-compose.prod.yml restart nginx
   ```

## 常见问题

### Q: 如何更改域名？

A: 修改 `.env.production` 中的 `ALLOWED_HOSTS` 和 `CORS_ALLOWED_ORIGINS`，然后重启服务。

### Q: 如何扩展资源限制？

A: 修改 `docker-compose.prod.yml` 中的 `deploy.resources` 配置，然后重启服务。

### Q: 如何添加更多的worker进程？

A: 修改后端Dockerfile中的Gunicorn workers参数，然后重新构建镜像。

### Q: 如何查看实时资源使用情况？

A: 使用 `docker stats` 命令查看所有容器的资源使用情况。

## 联系支持

如有问题，请查看项目文档或提交Issue。

---

**最后更新**: 2026-01-06
**版本**: 1.0.0
