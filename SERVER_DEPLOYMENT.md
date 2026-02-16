# 服务器部署指南

## 服务器信息

| 项目 | 值 |
|------|-----|
| 服务器 IP | 62.234.12.156 |
| 域名 | benevolence.com.cn, www.benevolence.com.cn |
| 操作系统 | Ubuntu 22.04 LTS |

## 密码信息

| 项目 | 密码 |
|------|------|
| 数据库 (PostgreSQL) | `MyBlog@2024#Secure` |
| Django SECRET_KEY | `Benevolence2024SecretKey#Random$tring@Least50Chars!Secure` |
| JWT Secret | `JwtBenevolence2024#Secret$Key@SecureToken!` |
| Grafana 管理员 | `Grafana@2024#Admin` |
| 邮箱授权码 | `fdzcigdcyrzucgja` |

---

## 第一步：服务器环境准备

### 1.1 SSH 登录服务器

```bash
ssh root@62.234.12.156
```

### 1.2 更新系统

```bash
apt update && apt upgrade -y
```

### 1.3 安装 Docker 和 Docker Compose

```bash
# 安装 Docker
curl -fsSL https://get.docker.com | sh

# 启动 Docker
systemctl start docker
systemctl enable docker

# 安装 Docker Compose
apt install docker-compose-plugin -y

# 验证安装
docker --version
docker compose version
```

### 1.4 安装 Git

```bash
apt install git -y
```

### 1.5 配置防火墙

```bash
# 开放必要端口
ufw allow 22      # SSH
ufw allow 80      # HTTP
ufw allow 443     # HTTPS
ufw enable
```

---

## 第二步：克隆代码

```bash
# 创建项目目录
mkdir -p /opt/myblog
cd /opt/myblog

# 克隆代码（使用 SSH 或 HTTPS）
git clone https://gitee.com/do-first_admin/blog.git .

# 或者使用 SSH
# git clone git@gitee.com:do-first_admin/blog.git .
```

---

## 第三步：配置环境变量

`.env` 文件已包含在仓库中，包含以下配置：

- 数据库密码
- Django 密钥
- JWT 密钥
- 邮箱配置
- 域名配置

---

## 第四步：部署服务

```bash
cd /opt/myblog

# 添加执行权限
chmod +x deploy.sh

# 构建并启动
docker compose up -d --build
```

### 查看服务状态

```bash
docker compose ps
docker compose logs -f
```

---

## 第五步：初始化数据库

```bash
# 运行数据库迁移
docker compose exec backend python manage.py migrate

# 收集静态文件
docker compose exec backend python manage.py collectstatic --noinput

# 创建超级管理员
docker compose exec backend python manage.py createsuperuser
```

---

## 第六步：配置域名和 SSL

### 6.1 域名解析

在域名服务商处添加 A 记录：

| 主机记录 | 记录类型 | 记录值 |
|----------|----------|--------|
| @ | A | 62.234.12.156 |
| www | A | 62.234.12.156 |

### 6.2 申请 SSL 证书

```bash
# 安装 certbot
apt install certbot -y

# 申请证书（先停止 nginx 容器）
docker compose stop nginx

# 申请证书
certbot certonly --standalone -d benevolence.com.cn -d www.benevolence.com.cn

# 证书位置
# /etc/letsencrypt/live/benevolence.com.cn/fullchain.pem
# /etc/letsencrypt/live/benevolence.com.cn/privkey.pem
```

### 6.3 配置 Nginx SSL

```bash
# 复制证书到项目目录
mkdir -p docker/nginx/ssl
cp /etc/letsencrypt/live/benevolence.com.cn/fullchain.pem docker/nginx/ssl/
cp /etc/letsencrypt/live/benevolence.com.cn/privkey.pem docker/nginx/ssl/

# 重启服务
docker compose up -d
```

---

## 第七步：验证部署

### 访问测试

- 前端：https://benevolence.com.cn
- 后端 API：https://benevolence.com.cn/api/
- 管理后台：https://benevolence.com.cn/admin/
- Grafana：http://62.234.12.156:3000

### 健康检查

```bash
curl https://benevolence.com.cn/api/health/
```

---

## 常用命令

```bash
# 查看日志
docker compose logs -f backend
docker compose logs -f nginx

# 重启服务
docker compose restart

# 停止服务
docker compose down

# 更新代码
git pull
docker compose up -d --build

# 备份数据库
docker compose exec postgres pg_dump -U myblog_user myblog_db > backup.sql

# 进入容器
docker compose exec backend bash
```

---

## 自动更新 SSL 证书

```bash
# 添加定时任务
crontab -e

# 添加以下行（每月 1 号凌晨 3 点更新）
0 3 1 * * certbot renew --quiet && cp /etc/letsencrypt/live/benevolence.com.cn/*.pem /opt/myblog/docker/nginx/ssl/ && cd /opt/myblog && docker compose restart nginx
```

---

## 故障排查

### 服务无法启动

```bash
# 检查端口占用
netstat -tlnp | grep -E '80|443|8000'

# 检查 Docker 日志
docker compose logs
```

### 数据库连接失败

```bash
# 检查数据库容器状态
docker compose ps postgres

# 测试数据库连接
docker compose exec postgres psql -U myblog_user -d myblog_db
```

### 前端无法访问后端

```bash
# 检查 CORS 配置
# 检查 Nginx 配置
docker compose exec nginx cat /etc/nginx/conf.d/default.conf
```
