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
git clone <repository-url>
cd community-blog-system
```

2. 配置环境变量
```bash
copy .env.example .env
# 编辑 .env 文件，根据需要修改配置
```

3. 启动服务
```bash
docker-compose up -d
```

4. 等待服务启动完成后，访问：
- Web端: http://localhost:5173
- 后台管理: http://localhost:5174
- API文档: http://localhost:8000/api/v1/

5. 创建超级管理员（首次运行）
```bash
docker-compose exec backend python manage.py createsuperuser
```

### 开发环境

#### 后端开发

```bash
cd backend

# 创建虚拟环境
python -m venv .venv

# 激活虚拟环境 (Windows)
venv\Scripts\activate

# 安装依赖
pip install -r requirements\development.txt

python manage.py makemigrations users blogs columns qa comments interactions dynamics admin_panel common

# 运行迁移
python manage.py migrate

# 启动开发服务器
python manage.py runserver
```

#### 前端开发

```bash
cd web-client

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

#### 后台管理端开发

```bash
cd admin-client

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

#### 小程序开发

1. 使用微信开发者工具打开 `mini-program` 目录
2. 配置 AppID
3. 修改 `config/index.js` 中的 API 地址
4. 开始开发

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

### 搜索功能 🔍 (新增)
- ✅ 智能搜索建议（实时、防抖优化）
- ✅ 搜索历史管理（本地存储）
- ✅ 热门搜索展示（前10个热词）
- ✅ 关键词高亮（渐变背景效果）
- ✅ 键盘导航（↑↓ Enter Esc）
- ✅ 移动端优化（完全响应式）
- ✅ 多类型搜索（博客、问答、用户）

### 专栏功能
- ✅ 创建、管理专栏
- ✅ 订阅/取消订阅专栏
- ✅ 专栏文章管理

### 问答功能
- ✅ 提问、回答
- ✅ 采纳答案
- ✅ 问题搜索

### 交互功能
- ✅ 评论（支持嵌套回复）
- ✅ 收藏文章/问题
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

## API文档

API遵循RESTful设计规范，详细文档请参考：
- 开发环境: http://localhost:8000/api/docs
- 生产环境: https://api.yourdomain.com/api/docs

## 测试

### 后端测试
```bash
cd backend
pytest
```

### 前端测试
```bash
cd web-client
npm run test
```

## 部署

### 🚀 生产环境部署（Linux服务器）

#### 方式一：一键部署（推荐）

```bash
# 在服务器上执行一键部署脚本
wget https://raw.githubusercontent.com/your-username/community-blog-system/main/deploy.sh
chmod +x deploy.sh
sudo ./deploy.sh
```

脚本会自动完成：
- ✅ 安装Docker和Docker Compose
- ✅ 配置防火墙
- ✅ 创建项目目录
- ✅ 配置环境变量
- ✅ 启动所有服务
- ✅ 初始化数据库
- ✅ 创建备份和监控脚本

#### 方式二：手动部署

**详细部署文档**：
- 📖 [开发环境部署指南](DEPLOYMENT_GUIDE.md) - Windows开发环境详细步骤
- 🐧 [生产环境部署指南](PRODUCTION_DEPLOYMENT.md) - Linux生产环境完整指南
- ✅ [部署检查清单](DEPLOYMENT_CHECKLIST.md) - 确保不遗漏任何步骤

**服务器要求**：
- **最低配置**: 2核2G，20GB硬盘
- **推荐配置**: 4核4G，50GB SSD
- **操作系统**: Ubuntu 20.04+ / CentOS 7+ / Debian 10+
- **网络**: 公网IP，开放80和443端口
- **域名**: 已备案域名（可选但推荐）

**核心步骤**：
1. 安装Docker和Docker Compose
2. 克隆项目并配置环境变量
3. 构建并上传前端文件
4. 启动Docker容器
5. 初始化数据库
6. 配置域名和SSL证书

**运维工具**：
- `/usr/local/bin/blog-backup.sh` - 数据备份（每天凌晨2点自动执行）
- `/usr/local/bin/blog-monitor.sh` - 系统监控
- `docker-compose -f docker-compose.prod.yml` - 服务管理

**常用命令**：
```bash
# 查看服务状态
docker-compose -f docker-compose.prod.yml ps

# 查看日志
docker-compose -f docker-compose.prod.yml logs -f

# 重启服务
docker-compose -f docker-compose.prod.yml restart

# 备份数据
/usr/local/bin/blog-backup.sh

# 监控系统
/usr/local/bin/blog-monitor.sh
```

### 性能优化（2核2G服务器）

系统已针对2核2G服务器进行优化：
- PostgreSQL内存限制: 512MB
- Redis内存限制: 256MB
- Gunicorn workers: 2
- Nginx资源限制: 128MB
- 启用Swap: 2GB（推荐）

**预期性能**：
- 并发用户: 50-100
- 响应时间: < 500ms
- QPS: 100-200
- 内存使用: 约1.5GB
- CPU使用: 30-50%

## 最新更新 🎉

### 搜索功能增强 (2026-01-06)

完成了完整的搜索功能增强，包括：
- 🔍 智能搜索建议（实时、防抖优化）
- 📜 搜索历史管理（最多50条）
- 🔥 热门搜索展示（前10个热词）
- 🎨 关键词高亮（渐变背景效果）
- ⌨️ 键盘导航（↑↓ Enter Esc）
- 📱 移动端优化（完全响应式）

**详细文档**:
- [项目完成报告](SEARCH_PROJECT_COMPLETE.md)
- [项目状态报告](SEARCH_FEATURE_STATUS.md)
- [快速开始指南](web-client/docs/SEARCH_QUICK_START.md)
- [功能规范](.kiro/steering/search-feature-specification.md)

**性能指标**:
- 搜索建议响应: ~200ms (目标 < 300ms) ✅
- 热门搜索响应: ~100ms (目标 < 200ms) ✅
- 搜索结果响应: ~400ms (目标 < 500ms) ✅

## 贡献指南

欢迎贡献代码！请遵循以下步骤：

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 许可证

本项目采用 MIT 许可证。详见 [LICENSE](LICENSE) 文件。

## 联系方式

如有问题或建议，请通过以下方式联系：

- 提交 Issue
- 发送邮件至: [your-email@example.com]

## 致谢

感谢所有为本项目做出贡献的开发者！
