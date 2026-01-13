# 生产环境部署指南

## 📋 目录

- [概述](#概述)
- [服务器要求](#服务器要求)
- [部署前准备](#部署前准备)
- [详细部署步骤](#详细部署步骤)
- [SSL证书配置](#ssl证书配置)
- [环境变量配置](#环境变量配置)
- [数据库初始化](#数据库初始化)
- [服务验证](#服务验证)
- [监控配置](#监控配置)
- [备份策略](#备份策略)
- [安全检查清单](#安全检查清单)
- [故障排查](#故障排查)
- [维护操作](#维护操作)
- [性能优化](#性能优化)

---

## 概述

本指南详细说明如何在Ubuntu Server 24.04生产环境中部署静心启慧社区博客系统。系统采用Docker容器化部署，包含以下服务：

- **Nginx**: 反向代理和静态文件服务
- **Django Backend**: REST API后端服务
- **PostgreSQL**: 关系型数据库
- **Redis**: 缓存和会话存储
- **Prometheus**: 性能监控数据收集
- **Grafana**: 监控数据可视化
- **cAdvisor**: 容器资源监控
- **Node Exporter**: 系统资源监控

### 部署架构

```
Internet
    │
    ├─ HTTPS (443) ──┐
    └─ HTTP (80) ────┤
                     │
                ┌────▼────┐
                │  Nginx  │ (反向代理)
                └────┬────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
   ┌────▼───┐   ┌───▼────┐   ┌──▼──────┐
   │Backend │   │  Web   │   │  Admin  │
   │  API   │   │ Client │   │ Client  │
   └────┬───┘   └────────┘   └─────────┘
        │
   ┌────┼────┐
   │    │    │
┌──▼─┐ ┌▼──┐ ┌▼──────────┐
│ DB │ │Redis│ │Prometheus│
└────┘ └────┘ └───────────┘
```


---

## 服务器要求

### 硬件要求

| 组件 | 最低配置 | 推荐配置 | 说明 |
|------|---------|---------|------|
| CPU | 2核 | 4核或更高 | 支持虚拟化 |
| 内存 | 4GB | 8GB或更高 | 建议16GB用于大流量 |
| 磁盘 | 40GB SSD | 100GB SSD或更高 | 用于系统、Docker镜像和数据 |
| 网络 | 10Mbps | 100Mbps或更高 | 上行和下行带宽 |

### 软件要求

| 软件 | 版本要求 | 说明 |
|------|---------|------|
| 操作系统 | Ubuntu Server 24.04 LTS | 推荐使用LTS版本 |
| Docker | 20.10+ | 容器运行时 |
| Docker Compose | 2.0+ | 容器编排工具 |
| Git | 2.0+ | 代码版本控制 |

### 网络要求

- **域名**: 已注册并配置DNS解析到服务器IP
  - 主域名: `benevolence.com.cn`
  - WWW域名: `www.benevolence.com.cn`
- **端口开放**:
  - 80 (HTTP) - 用于HTTP到HTTPS重定向和Let's Encrypt验证
  - 443 (HTTPS) - HTTPS访问
  - 22 (SSH) - 远程管理（建议修改默认端口）
- **防火墙**: 配置UFW或iptables

### 系统要求

- **时区**: 设置为正确的时区（如Asia/Shanghai）
- **NTP**: 配置时间同步
- **Swap**: 建议配置2GB swap空间
- **文件描述符**: 增加系统文件描述符限制

---

## 部署前准备

### 1. 服务器初始化

#### 1.1 更新系统

```bash
# 更新软件包列表
sudo apt update

# 升级已安装的软件包
sudo apt upgrade -y

# 安装必要的工具
sudo apt install -y curl wget git vim htop net-tools
```

#### 1.2 配置时区和时间同步

```bash
# 设置时区
sudo timedatectl set-timezone Asia/Shanghai

# 安装NTP服务
sudo apt install -y chrony

# 启动并启用NTP服务
sudo systemctl start chrony
sudo systemctl enable chrony
timedatectl status
# 验证时间同步
timedatectl status
```

#### 1.3 配置Swap空间

```bash
# 创建2GB swap文件
sudo fallocate -l 2G /swapfile

# 设置权限
sudo chmod 600 /swapfile

# 格式化为swap
sudo mkswap /swapfile

# 启用swap
sudo swapon /swapfile

# 永久启用（添加到/etc/fstab）
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

# 验证
sudo swapon --show
free -h
```

#### 1.4 增加文件描述符限制

```bash
# 编辑limits.conf
sudo vim /etc/security/limits.conf

# 添加以下行
* soft nofile 65536
* hard nofile 65536
root soft nofile 65536
root hard nofile 65536

# 编辑sysctl.conf
sudo vim /etc/sysctl.conf

# 添加以下行
fs.file-max = 2097152
fs.nr_open = 2097152

# 应用配置
sudo sysctl -p

# 重启后验证
ulimit -n
```

### 2. 安装Docker

#### 2.1 卸载旧版本（如果存在）

```bash
sudo apt remove -y docker docker-engine docker.io containerd runc
```

#### 2.2 安装Docker

```bash
# 安装依赖
sudo apt install -y \
    ca-certificates \
    curl \
    gnupg \
    lsb-release

# 添加Docker官方GPG密钥
sudo mkdir -p /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg

# 添加Docker仓库
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# 更新软件包列表
sudo apt update

# 安装Docker Engine
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# 验证安装
docker --version
docker compose version
```

#### 2.3 配置Docker

```bash
# 将当前用户添加到docker组
sudo usermod -aG docker $USER

# 重新登录以使组权限生效
# 或运行: newgrp docker

# 启动Docker服务
sudo systemctl start docker
sudo systemctl enable docker

# 验证Docker运行
docker ps
```

#### 2.4 配置Docker日志轮转

```bash
# 创建Docker daemon配置
sudo mkdir -p /etc/docker
sudo vim /etc/docker/daemon.json

# 添加以下内容
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "100m",
    "max-file": "10"
  },
  "storage-driver": "overlay2"
}

# 重启Docker
sudo systemctl restart docker
```

### 3. 配置防火墙

#### 3.1 安装和配置UFW

```bash
# 安装UFW
sudo apt install -y ufw

# 允许SSH（重要！先配置SSH以免被锁定）
sudo ufw allow 22/tcp

# 允许HTTP和HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# 启用防火墙
sudo ufw enable

# 查看状态
sudo ufw status verbose
```

#### 3.2 配置Fail2ban（可选但推荐）

```bash
# 安装Fail2ban
sudo apt install -y fail2ban

# 创建本地配置
sudo cp /etc/fail2ban/jail.conf /etc/fail2ban/jail.local

# 编辑配置
sudo vim /etc/fail2ban/jail.local

# 启用SSH保护
[sshd]
enabled = true
port = 22
filter = sshd
logpath = /var/log/auth.log
maxretry = 3
bantime = 3600

# 启动服务
sudo systemctl start fail2ban
sudo systemctl enable fail2ban

# 查看状态
sudo fail2ban-client status
```

### 4. 配置域名DNS

在域名注册商或DNS服务商处配置以下DNS记录：

| 类型 | 主机记录 | 记录值 | TTL |
|------|---------|--------|-----|
| A | @ | 服务器IP地址 | 600 |
| A | www | 服务器IP地址 | 600 |

**验证DNS解析**:

```bash
# 检查主域名
dig benevolence.com.cn +short

# 检查www域名
dig www.benevolence.com.cn +short

# 或使用nslookup
nslookup benevolence.com.cn
nslookup www.benevolence.com.cn
```

等待DNS传播（通常需要几分钟到几小时）。

---

## 详细部署步骤

### 步骤1: 克隆项目代码

```bash
# 创建项目目录
sudo mkdir -p /opt/apps
cd /opt/apps

# 克隆项目（替换为实际仓库地址）
sudo git clone <项目仓库地址> community-blog
cd community-blog

# 设置目录权限
sudo chown -R $USER:$USER /opt/apps/community-blog
```

### 步骤2: 配置环境变量

#### 2.1 生成密钥

```bash
# 生成Django SECRET_KEY
python3 -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"

# 生成JWT SECRET_KEY
openssl rand -base64 32

# 生成数据库密码
openssl rand -base64 24

# 生成Grafana管理员密码
openssl rand -base64 16
```

**⚠️ 重要**: 将生成的密钥保存到安全的地方（如密码管理器）。

#### 2.2 创建根目录环境变量文件

```bash
# 复制示例文件
cp .env.production.example .env.production

# 编辑配置
vim .env.production
```

配置以下关键变量：

```bash
# 环境标识
ENVIRONMENT=production

# 数据库配置
DB_NAME=blog_db
DB_USER=blog_user
DB_PASSWORD=<生成的强密码>
DB_HOST=db
DB_PORT=5432

# Redis配置
REDIS_URL=redis://redis:6379/0

# Django配置
DEBUG=False
SECRET_KEY=<生成的Django密钥>
DJANGO_SETTINGS_MODULE=config.settings.production

# JWT配置
JWT_SECRET_KEY=<生成的JWT密钥>
JWT_EXPIRATION_HOURS=24

# 域名配置
ALLOWED_HOSTS=benevolence.com.cn,www.benevolence.com.cn
CORS_ALLOWED_ORIGINS=https://benevolence.com.cn,https://www.benevolence.com.cn

# 安全配置
SECURE_SSL_REDIRECT=True
SESSION_COOKIE_SECURE=True
CSRF_COOKIE_SECURE=True

# 监控配置
PROMETHEUS_ENABLED=True
GRAFANA_ADMIN_PASSWORD=<生成的Grafana密码>
```

#### 2.3 创建后端环境变量文件

```bash
# 复制示例文件
cp backend/.env.production.example backend/.env.production

# 编辑配置（使用与根目录相同的值）
vim backend/.env.production
```

#### 2.4 创建前端环境变量文件

```bash
# Web客户端
cp web-client/.env.production.example web-client/.env.production
vim web-client/.env.production

# 配置API地址
VITE_API_BASE_URL=https://benevolence.com.cn/api/v1

# 管理后台
cp admin-client/.env.production.example admin-client/.env.production
vim admin-client/.env.production

# 配置API地址
VITE_API_BASE_URL=https://benevolence.com.cn/api/v1
```

### 步骤3: 配置SSL证书

详见 [SSL证书配置](#ssl证书配置) 章节。

### 步骤4: 构建和启动服务

#### 4.1 使用自动化部署脚本（推荐）

```bash
# 给脚本添加执行权限
chmod +x scripts/prod-deploy.sh

# 运行部署脚本
./scripts/prod-deploy.sh
```

部署脚本会自动执行以下操作：
1. 检查Docker环境
2. 验证环境变量配置
3. 停止现有服务
4. 构建生产镜像
5. 执行数据库迁移
6. 收集静态文件
7. 启动所有服务
8. 验证部署

#### 4.2 手动部署步骤

如果需要手动控制部署过程：

```bash
# 1. 停止现有服务（如果有）
docker-compose -f docker-compose.prod.yml down

# 2. 构建镜像
docker-compose -f docker-compose.prod.yml build --no-cache

# 3. 启动数据库和Redis
docker-compose -f docker-compose.prod.yml up -d db redis

# 4. 等待数据库就绪
sleep 15

# 5. 执行数据库迁移
docker-compose -f docker-compose.prod.yml run --rm backend python manage.py migrate

# 6. 收集静态文件
docker-compose -f docker-compose.prod.yml run --rm backend python manage.py collectstatic --noinput

# 7. 启动所有服务
docker-compose -f docker-compose.prod.yml up -d

# 8. 查看服务状态
docker-compose -f docker-compose.prod.yml ps
```

### 步骤5: 初始化数据库

```bash
# 给脚本添加执行权限
chmod +x scripts/init-db.sh

# 运行初始化脚本
./scripts/init-db.sh
```

初始化脚本会：
- 等待数据库就绪
- 执行数据库迁移
- 创建管理员账户（用户名: admin, 密码: admin123）

**⚠️ 重要**: 首次登录后立即修改管理员密码！

### 步骤6: 验证部署

详见 [服务验证](#服务验证) 章节。

---

## SSL证书配置

生产环境必须使用HTTPS。推荐使用Let's Encrypt免费SSL证书。

### 方法1: 使用Certbot（推荐）

#### 1.1 安装Certbot

```bash
# 安装Certbot
sudo apt install -y certbot

# 验证安装
certbot --version
```

#### 1.2 获取SSL证书

**选项A: Standalone模式**（需要临时停止Nginx）

```bash
# 停止Nginx容器（如果正在运行）
docker-compose -f docker-compose.prod.yml stop nginx

# 获取证书
sudo certbot certonly --standalone \
  -d benevolence.com.cn \
  -d www.benevolence.com.cn \
  --email your-email@example.com \
  --agree-tos \
  --no-eff-email

# 证书文件位置
# /etc/letsencrypt/live/benevolence.com.cn/fullchain.pem
# /etc/letsencrypt/live/benevolence.com.cn/privkey.pem
# /etc/letsencrypt/live/benevolence.com.cn/chain.pem
```

**选项B: Webroot模式**（推荐，无需停止服务）

```bash
# 创建webroot目录
sudo mkdir -p /var/www/certbot

# 临时启动Nginx（使用HTTP配置）
# 确保Nginx配置中有以下location块：
# location /.well-known/acme-challenge/ {
#     root /var/www/certbot;
# }

# 获取证书
sudo certbot certonly --webroot \
  --webroot-path=/var/www/certbot \
  -d benevolence.com.cn \
  -d www.benevolence.com.cn \
  --email your-email@example.com \
  --agree-tos \
  --no-eff-email
```

#### 1.3 复制证书到项目目录

```bash
# 创建SSL目录
mkdir -p docker/nginx/ssl

# 复制证书文件
sudo cp /etc/letsencrypt/live/benevolence.com.cn/fullchain.pem docker/nginx/ssl/
sudo cp /etc/letsencrypt/live/benevolence.com.cn/privkey.pem docker/nginx/ssl/
sudo cp /etc/letsencrypt/live/benevolence.com.cn/chain.pem docker/nginx/ssl/

# 设置权限
sudo chmod 644 docker/nginx/ssl/fullchain.pem
sudo chmod 644 docker/nginx/ssl/chain.pem
sudo chmod 600 docker/nginx/ssl/privkey.pem
sudo chown $USER:$USER docker/nginx/ssl/*.pem
```

#### 1.4 配置自动续期

```bash
# 创建续期脚本
vim scripts/renew-ssl.sh
```

添加以下内容：

```bash
#!/bin/bash

# SSL证书续期脚本

# 续期证书
certbot renew --quiet

# 复制新证书
cp /etc/letsencrypt/live/benevolence.com.cn/fullchain.pem /opt/apps/community-blog/docker/nginx/ssl/
cp /etc/letsencrypt/live/benevolence.com.cn/privkey.pem /opt/apps/community-blog/docker/nginx/ssl/
cp /etc/letsencrypt/live/benevolence.com.cn/chain.pem /opt/apps/community-blog/docker/nginx/ssl/

# 重启Nginx容器
cd /opt/apps/community-blog
docker-compose -f docker-compose.prod.yml restart nginx

echo "SSL证书续期完成: $(date)"
```

```bash
# 添加执行权限
chmod +x scripts/renew-ssl.sh

# 添加到crontab（每天凌晨2点检查）
crontab -e

# 添加以下行
0 2 * * * /opt/apps/community-blog/scripts/renew-ssl.sh >> /var/log/ssl-renew.log 2>&1
```

### 方法2: 使用自动化脚本

```bash
# 使用项目提供的脚本
chmod +x scripts/setup-letsencrypt.sh

# 编辑脚本，修改邮箱地址
vim scripts/setup-letsencrypt.sh
# 修改: EMAIL="your-email@example.com"

# 运行脚本
./scripts/setup-letsencrypt.sh
```

### 方法3: 使用自签名证书（仅用于测试）

```bash
# 使用项目提供的脚本
chmod +x scripts/generate-ssl-cert.sh
./scripts/generate-ssl-cert.sh
```

**⚠️ 注意**: 自签名证书会在浏览器中显示安全警告，仅用于测试环境。

### 验证SSL证书

```bash
# 检查证书文件
ls -lh docker/nginx/ssl/

# 查看证书信息
openssl x509 -in docker/nginx/ssl/fullchain.pem -noout -text

# 查看证书到期时间
openssl x509 -in docker/nginx/ssl/fullchain.pem -noout -dates

# 测试SSL连接
openssl s_client -connect benevolence.com.cn:443 -servername benevolence.com.cn
```

---

## 环境变量配置

### 环境变量文件结构

```
项目根目录/
├── .env.production              # 根目录环境变量
├── backend/.env.production      # 后端环境变量
├── web-client/.env.production   # Web客户端环境变量
└── admin-client/.env.production # 管理后台环境变量
```

### 关键环境变量说明

#### 数据库配置

```bash
DB_NAME=blog_db                    # 数据库名称
DB_USER=blog_user                  # 数据库用户
DB_PASSWORD=<强密码>               # 数据库密码（至少16位）
DB_HOST=db                         # Docker服务名
DB_PORT=5432                       # PostgreSQL端口
```

#### Django配置

```bash
DEBUG=False                        # 生产环境必须为False
SECRET_KEY=<随机密钥>              # Django密钥（至少50位）
DJANGO_SETTINGS_MODULE=config.settings.production
```

#### JWT认证配置

```bash
JWT_SECRET_KEY=<随机密钥>          # JWT密钥（至少32位）
JWT_EXPIRATION_HOURS=24            # Token有效期（小时）
JWT_REFRESH_EXPIRATION_DAYS=7      # 刷新Token有效期（天）
```

#### 域名和CORS配置

```bash
ALLOWED_HOSTS=benevolence.com.cn,www.benevolence.com.cn
CORS_ALLOWED_ORIGINS=https://benevolence.com.cn,https://www.benevolence.com.cn
```

#### 安全配置

```bash
SECURE_SSL_REDIRECT=True           # 强制HTTPS重定向
SESSION_COOKIE_SECURE=True         # Session Cookie安全标志
CSRF_COOKIE_SECURE=True            # CSRF Cookie安全标志
```

#### 监控配置

```bash
PROMETHEUS_ENABLED=True            # 启用Prometheus监控
GRAFANA_ADMIN_PASSWORD=<强密码>    # Grafana管理员密码
```

### 环境变量安全最佳实践

1. **使用强随机密钥**
   - Django SECRET_KEY: 至少50位
   - JWT SECRET_KEY: 至少32位
   - 数据库密码: 至少16位，包含大小写字母、数字和特殊字符

2. **不要提交到版本控制**
   - `.env.production` 已在 `.gitignore` 中排除
   - 使用 `.env.production.example` 作为模板

3. **使用密钥管理服务**（可选）
   - AWS Secrets Manager
   - HashiCorp Vault
   - Azure Key Vault

4. **定期轮换密钥**
   - 建议每3-6个月更换一次密钥
   - 更换后需要重启服务

---

## 数据库初始化

### 自动初始化（推荐）

```bash
# 使用初始化脚本
chmod +x scripts/init-db.sh
./scripts/init-db.sh
```

脚本会自动：
1. 等待数据库就绪
2. 执行数据库迁移
3. 创建管理员账户

### 手动初始化

```bash
# 1. 等待数据库就绪
docker-compose -f docker-compose.prod.yml exec db pg_isready -U blog_user

# 2. 执行数据库迁移
docker-compose -f docker-compose.prod.yml exec backend python manage.py migrate

# 3. 创建管理员账户
docker-compose -f docker-compose.prod.yml exec backend python manage.py createsuperuser

# 4. 收集静态文件
docker-compose -f docker-compose.prod.yml exec backend python manage.py collectstatic --noinput
```

### 验证数据库

```bash
# 进入数据库容器
docker-compose -f docker-compose.prod.yml exec db psql -U blog_user -d blog_db

# 查看表
\dt

# 查看用户
SELECT id, username, email, role FROM users_user;

# 退出
\q
```

---

## 服务验证

### 1. 检查容器状态

```bash
# 查看所有容器状态
docker-compose -f docker-compose.prod.yml ps

# 预期输出：所有容器状态为 "Up" 或 "Up (healthy)"
```

预期看到以下容器：
- `community_blog_nginx_prod` - Nginx反向代理
- `community_blog_backend_prod` - Django后端
- `community_blog_db_prod` - PostgreSQL数据库
- `community_blog_redis_prod` - Redis缓存
- `community_blog_prometheus_prod` - Prometheus监控
- `community_blog_grafana_prod` - Grafana可视化
- `community_blog_cadvisor_prod` - 容器监控
- `community_blog_node_exporter_prod` - 系统监控

### 2. 检查服务健康状态

```bash
# 检查后端健康状态
curl -f http://localhost:8000/api/v1/health/

# 预期输出
{
  "status": "healthy",
  "database": "connected",
  "redis": "connected",
  "timestamp": "2026-01-06T10:00:00Z"
}

# 检查Nginx
curl -f http://localhost/health

# 检查Prometheus
curl -f http://localhost:9090/-/healthy

# 检查Grafana
curl -f http://localhost:3000/api/health
```

### 3. 测试HTTPS访问

```bash
# 测试HTTPS连接
curl -I https://benevolence.com.cn

# 预期输出包含
HTTP/2 200
strict-transport-security: max-age=31536000; includeSubDomains

# 测试HTTP到HTTPS重定向
curl -I http://benevolence.com.cn

# 预期输出包含
HTTP/1.1 301 Moved Permanently
Location: https://benevolence.com.cn/
```

### 4. 测试API端点

```bash
# 测试API文档
curl https://benevolence.com.cn/api/docs/

# 测试博客列表API
curl https://benevolence.com.cn/api/v1/blogs/

# 测试用户注册API
curl -X POST https://benevolence.com.cn/api/v1/auth/register/ \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"testpass123"}'
```

### 5. 测试前端应用

在浏览器中访问：

- **主页**: https://benevolence.com.cn
- **管理后台**: https://benevolence.com.cn/admin-panel/
- **API文档**: https://benevolence.com.cn/api/docs/

验证：
- ✅ 页面正常加载
- ✅ HTTPS连接安全（绿色锁图标）
- ✅ 无混合内容警告
- ✅ 可以正常登录和操作

### 6. 查看日志

```bash
# 查看所有服务日志
docker-compose -f docker-compose.prod.yml logs

# 查看特定服务日志
docker-compose -f docker-compose.prod.yml logs backend
docker-compose -f docker-compose.prod.yml logs nginx

# 实时查看日志
docker-compose -f docker-compose.prod.yml logs -f backend

# 查看最近100行日志
docker-compose -f docker-compose.prod.yml logs --tail=100 backend
```

### 7. 使用在线工具验证

- **SSL Labs**: https://www.ssllabs.com/ssltest/
  - 输入域名进行SSL配置测试
  - 目标评级: A或A+

- **Security Headers**: https://securityheaders.com/
  - 检查安全头配置
  - 目标评级: A或A+

---

## 监控配置

### 1. Prometheus配置

Prometheus已在 `docker-compose.prod.yml` 中配置，监控以下指标：

- **应用指标**: Django应用性能
- **容器指标**: cAdvisor收集的容器资源使用
- **系统指标**: Node Exporter收集的系统资源

#### 访问Prometheus

```bash
# 通过SSH隧道访问（推荐）
ssh -L 9090:localhost:9090 user@server-ip

# 然后在本地浏览器访问
http://localhost:9090
```

#### 常用查询

```promql
# CPU使用率
rate(container_cpu_usage_seconds_total[5m])

# 内存使用率
container_memory_usage_bytes / container_spec_memory_limit_bytes * 100

# HTTP请求速率
rate(django_http_requests_total[5m])

# HTTP响应时间
histogram_quantile(0.95, rate(django_http_request_duration_seconds_bucket[5m]))
```

### 2. Grafana配置

#### 首次登录

```bash
# 访问Grafana（通过SSH隧道）
ssh -L 3000:localhost:3000 user@server-ip

# 在浏览器访问
http://localhost:3000

# 登录信息
用户名: admin
密码: <GRAFANA_ADMIN_PASSWORD环境变量中设置的密码>
```

#### 配置数据源

1. 登录Grafana
2. 点击左侧菜单 "Configuration" → "Data Sources"
3. 点击 "Add data source"
4. 选择 "Prometheus"
5. 配置URL: `http://prometheus:9090`
6. 点击 "Save & Test"

#### 导入仪表板

推荐导入以下仪表板：

1. **Docker容器监控**
   - Dashboard ID: 193
   - 名称: Docker Monitoring

2. **Node Exporter**
   - Dashboard ID: 1860
   - 名称: Node Exporter Full

3. **Django应用监控**
   - 使用项目提供的自定义仪表板
   - 位置: `docker/grafana/provisioning/dashboards/`

### 3. 配置告警

#### Prometheus告警规则

告警规则已在 `docker/prometheus/alerts/` 目录中配置：

- `general.yml`: 通用告警（CPU、内存、磁盘）
- `application.yml`: 应用告警（HTTP错误率、响应时间）

#### 配置告警通知

编辑 `docker/prometheus/alertmanager.yml`（如果使用Alertmanager）：

```yaml
global:
  resolve_timeout: 5m

route:
  group_by: ['alertname']
  group_wait: 10s
  group_interval: 10s
  repeat_interval: 1h
  receiver: 'email'

receivers:
  - name: 'email'
    email_configs:
      - to: 'admin@example.com'
        from: 'alertmanager@example.com'
        smarthost: 'smtp.gmail.com:587'
        auth_username: 'your-email@gmail.com'
        auth_password: 'your-app-password'
```

详细配置请参考：[Prometheus告警配置](../../docker/prometheus/ALERTING.md)
