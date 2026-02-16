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

详细部署文档请参考 [SERVER_DEPLOYMENT.md](SERVER_DEPLOYMENT.md)

### 服务器信息

| 项目 | 值 |
|------|-----|
| 服务器 IP | 62.234.12.156 |
| 域名 | benevolence.com.cn, www.benevolence.com.cn |

### 快速部署

```bash
# 1. 安装 Docker
curl -fsSL https://get.docker.com | sh

# 2. 克隆代码
git clone https://gitee.com/do-first_admin/blog.git /opt/myblog
cd /opt/myblog

# 3. 启动服务
docker compose up -d --build

# 4. 初始化数据库
docker compose exec backend python manage.py migrate
docker compose exec backend python manage.py createsuperuser
```

## 许可证

本项目采用 MIT 许可证。

## 联系方式

- 邮箱: 1701684737@qq.com
- 网站: https://benevolence.com.cn
