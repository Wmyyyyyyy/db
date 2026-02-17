# 社区博客系统 (Community Blog System)

一个功能完整的社区博客系统，支持博客发布、问答、专栏、评论、收藏、关注等功能。提供Web端、后台管理端和微信小程序端三种访问方式。

## 技术栈

### 后端
- Django 3.2
- Django REST Framework
- PostgreSQL 14
- Redis 7
- JWT认证
- bleach (HTML清理)
- Pillow (图片处理)

### 前端
- Vue 3
- Vite
- Vue Router
- Pinia
- Element Plus
- Axios
- Vditor (Markdown编辑器)
- DOMPurify (XSS防护)

### 小程序
- 微信小程序原生开发

### 部署
- Docker
- Docker Compose
- Nginx

## 项目结构

```
community-blog-system/
├── backend/                 # Django后端
│   ├── apps/               # 应用模块
│   ├── config/             # 配置文件
│   ├── media/              # 媒体文件
│   ├── requirements/       # 依赖管理
│   └── manage.py
├── web-client/             # Web前端
│   ├── src/
│   ├── public/
│   └── package.json
├── admin-client/           # 后台管理端
│   ├── src/
│   ├── public/
│   └── package.json
├── mini-program/           # 微信小程序
│   ├── pages/
│   ├── utils/
│   ├── config/
│   └── app.json
├── docker-compose.yml      # Docker编排配置
├── .env.example           # 环境变量示例
└── README.md
```

## 快速开始

### 前置要求

- Docker Desktop (Windows 10+)
- Git

### 安装步骤

1. 克隆项目
```bash
git clone https://gitee.com/do-first_admin/blog.git
cd blog
```

2. 配置环境变量
```bash
cp .env.example .env
# 编辑 .env 文件，根据需要修改配置
```

3. 启动服务
```bash
docker compose up -d
```

4. 等待服务启动完成后，访问：
- Web端: https://benevolence.com.cn
- 后台管理: https://benevolence.com.cn/admin/
- API文档: https://benevolence.com.cn/api/

5. 创建超级管理员（首次运行）
```bash
docker compose exec backend python manage.py createsuperuser
```

## 功能特性

### 用户功能
- ✅ 用户注册、登录、登出
- ✅ 个人信息管理
- ✅ 头像上传
- ✅ 关注/取消关注用户

### 博客功能
- ✅ 创建、编辑、发布、删除博客
- ✅ Markdown编辑器支持
- ✅ 博客列表、详情查看
- ✅ 博客搜索、标签过滤
- ✅ 浏览计数

### 搜索功能
- ✅ 智能搜索建议（实时、防抖优化）
- ✅ 搜索历史管理（本地存储）
- ✅ 热门搜索展示（前10个热词）
- ✅ 关键词高亮（渐变背景效果）
- ✅ 键盘导航（↑↓ Enter Esc）
- ✅ 移动端优化（完全响应式）

### 专栏功能
- ✅ 创建、管理专栏
- ✅ 订阅/取消订阅专栏
- ✅ 专栏文章管理

### 交互功能
- ✅ 评论（支持嵌套回复）
- ✅ 收藏文章
- ✅ 用户动态流

### 后台管理
- ✅ 用户管理
- ✅ 内容管理
- ✅ 专栏管理
- ✅ 标签管理
- ✅ 系统配置
- ✅ 操作日志
- ✅ 公告管理
- ✅ 举报处理
- ✅ 数据统计

## 安全特性

- JWT令牌认证
- 密码bcrypt加密
- XSS防护（bleach + DOMPurify）
- SQL注入防护
- CORS配置
- CSP头配置
- 速率限制

## 部署

### 服务器信息

| 项目 | 值 |
|------|-----|
| 服务器 IP | 62.234.12.156 |
| 域名 | benevolence.com.cn, www.benevolence.com.cn |

---

### 方式一：一键部署脚本（推荐）

#### 1. 下载并运行部署脚本

```bash
# 下载部署脚本
wget https://gitee.com/do-first_admin/blog/raw/master/deploy.sh

# 添加执行权限
chmod +x deploy.sh

# 以 root 用户运行
sudo ./deploy.sh
```

#### 2. 脚本会自动完成以下操作

- ✅ 安装 Docker 和 Docker Compose
- ✅ 配置防火墙（开放 22, 80, 443 端口）
- ✅ 克隆代码仓库
- ✅ 配置环境变量
- ✅ 获取 SSL 证书（Let's Encrypt）
- ✅ 构建并启动 Docker 容器
- ✅ 初始化数据库
- ✅ 创建管理员账户
- ✅ 配置自动备份（每天凌晨 2 点）
- ✅ 配置 SSL 证书自动续期

#### 3. 部署完成后访问

- **网站**: https://benevolence.com.cn
- **管理后台**: https://benevolence.com.cn/admin-panel/
- **API**: https://benevolence.com.cn/api/

---

### 方式二：手动部署

#### 1. 安装 Docker

```bash
# 安装 Docker
curl -fsSL https://get.docker.com | sh

# 启动 Docker
sudo systemctl start docker
sudo systemctl enable docker
```

#### 2. 克隆代码

```bash
git clone https://gitee.com/do-first_admin/blog.git /opt/myblog
cd /opt/myblog
```

#### 3. 配置环境变量

```bash
# 复制环境变量模板
cp .env.example .env

# 编辑环境变量
nano .env
```

**重要配置项：**

```bash
# 数据库配置
POSTGRES_USER=myblog_user
POSTGRES_PASSWORD=你的数据库密码
POSTGRES_DB=myblog_db

# Django 密钥（注意：$ 符号需要写成 $$）
SECRET_KEY=你的Django密钥
JWT_SECRET=你的JWT密钥

# 域名配置
SITE_DOMAIN=benevolence.com.cn
ALLOWED_HOSTS=benevolence.com.cn,www.benevolence.com.cn,62.234.12.156
```

#### 4. 获取 SSL 证书

```bash
# 使用 Certbot 获取证书
sudo apt install certbot
sudo certbot certonly --standalone \
    --email your-email@example.com \
    --agree-tos \
    -d benevolence.com.cn \
    -d www.benevolence.com.cn

# 创建证书软链接
sudo ln -sf /etc/letsencrypt/live/benevolence.com.cn/fullchain.pem /opt/myblog/docker/nginx/ssl/fullchain.pem
sudo ln -sf /etc/letsencrypt/live/benevolence.com.cn/privkey.pem /opt/myblog/docker/nginx/ssl/privkey.pem
```

#### 5. 启动服务

```bash
# 构建并启动容器
sudo docker compose up -d --build

# 查看容器状态
sudo docker compose ps
```

#### 6. 初始化数据库

```bash
# 运行数据库迁移
sudo docker compose exec backend python manage.py migrate --noinput

# 收集静态文件
sudo docker compose exec backend python manage.py collectstatic --noinput

# 创建管理员账户
sudo docker compose exec backend python manage.py createsuperuser
```

---

### 环境变量配置说明

| 变量名 | 说明 | 示例 |
|--------|------|------|
| `POSTGRES_USER` | 数据库用户名 | `myblog_user` |
| `POSTGRES_PASSWORD` | 数据库密码 | `MyBlog@2024#Secure` |
| `POSTGRES_DB` | 数据库名称 | `myblog_db` |
| `SECRET_KEY` | Django 密钥 | `随机字符串（$ 符号需写成 $$）` |
| `JWT_SECRET` | JWT 密钥 | `随机字符串（$ 符号需写成 $$）` |
| `SITE_DOMAIN` | 网站域名 | `benevolence.com.cn` |
| `ALLOWED_HOSTS` | 允许的主机 | `域名,IP,localhost` |
| `EMAIL_HOST` | 邮件服务器 | `smtp.qq.com` |
| `EMAIL_HOST_USER` | 邮箱账号 | `your@qq.com` |
| `EMAIL_HOST_PASSWORD` | 邮箱授权码 | `授权码` |

---

### 常用运维命令

```bash
# 进入项目目录
cd /opt/myblog

# 查看容器状态
sudo docker compose ps

# 查看日志
sudo docker compose logs -f [服务名]

# 重启服务
sudo docker compose restart [服务名]

# 停止服务
sudo docker compose down

# 启动服务
sudo docker compose up -d

# 手动备份数据库
/opt/backups/myblog/backup.sh
```

---

### 常见问题

#### 1. 权限问题

```bash
# 使用 sudo 运行命令
sudo docker compose up -d
```

#### 2. 端口被占用

```bash
# 查看端口占用
sudo netstat -tlnp | grep :80

# 停止占用端口的服务
sudo systemctl stop nginx
```

#### 3. SSL 证书问题

```bash
# 检查证书状态
sudo certbot certificates

# 手动续期
sudo certbot renew
```

#### 4. 容器无法启动

```bash
# 查看详细日志
sudo docker compose logs backend

# 重新构建
sudo docker compose build --no-cache
sudo docker compose up -d
```

## 许可证

本项目采用 MIT 许可证。

## 联系方式

- 邮箱: 1701684737@qq.com
- 网站: https://benevolence.com.cn
