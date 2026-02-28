# 社区博客系统 (Community Blog System)

一个功能完整的社区博客系统，支持博客发布、问答、专栏、评论、收藏、关注等功能。提供Web端、后台管理端和微信小程序端三种访问方式。

## 目录

- [技术栈](#技术栈)
- [项目结构](#项目结构)
- [快速开始](#快速开始)
- [功能特性](#功能特性)
- [安全特性](#安全特性)
- [开发指南](#开发指南)
- [测试](#测试)
- [API文档](#api文档)
- [贡献指南](#贡献指南)
- [部署](#部署)
- [许可证](#许可证)
- [支持与反馈](#支持与反馈)

## 技术栈

### 后端
- **框架**: Django 3.2 + Django REST Framework
- **数据库**: PostgreSQL 14 (生产), SQLite (开发)
- **缓存**: Redis 7
- **认证**: JWT (JSON Web Tokens)
- **安全**: bleach (HTML清理), bcrypt (密码加密)
- **图片处理**: Pillow
- **异步任务**: Celery
- **实时通信**: Django Channels + WebSocket
- **监控**: Prometheus metrics

### 前端（Web客户端）
- **框架**: Vue 3 (Composition API)
- **构建工具**: Vite
- **路由**: Vue Router 4
- **状态管理**: Pinia
- **UI库**: Element Plus
- **HTTP客户端**: Axios
- **Markdown编辑器**: Vditor
- **XSS防护**: DOMPurify
- **样式**: Tailwind CSS, Sass
- **测试**: Vitest, Vue Test Utils

### 前端（管理客户端）
- **框架**: Vue 3 (Composition API)
- **构建工具**: Vite
- **路由**: Vue Router 4
- **状态管理**: Pinia
- **UI库**: Element Plus
- **图表**: ECharts
- **HTTP客户端**: Axios
- **测试**: Vitest, Vue Test Utils

### 小程序
- **平台**: 微信小程序原生开发

### 部署与运维
- **容器化**: Docker, Docker Compose
- **Web服务器**: Nginx
- **SSL证书**: Let's Encrypt (自动续期)
- **部署脚本**: Ubuntu Server 一键部署
- **备份**: 自动化数据库备份
- **监控**: 日志管理, 系统指标收集

## 项目结构

```
myblog/
├── backend/                 # Django后端
│   ├── apps/               # Django应用模块
│   │   ├── admin_panel/    # 后台管理API
│   │   ├── blogs/          # 博客管理
│   │   ├── columns/        # 专栏管理
│   │   ├── comments/       # 评论系统
│   │   ├── common/         # 公共工具
│   │   └── realtime/       # 实时通信与缓存
│   ├── config/             # Django配置
│   │   └── settings/       # 环境设置（development/production/test）
│   ├── requirements/       # Python依赖管理
│   ├── manage.py           # Django管理脚本
│   └── db.sqlite3          # 开发数据库
├── web-client/             # Web前端（用户端）
│   ├── src/                # Vue组件与逻辑
│   ├── scripts/            # 构建脚本（站点地图生成）
│   ├── public/             # 静态资源
│   └── package.json        # 依赖与脚本
├── admin-client/           # 后台管理前端
│   ├── src/                # Vue管理组件
│   ├── public/             # 静态资源
│   └── package.json        # 依赖与脚本
├── nginx/                  # Nginx配置
│   └── myblog.conf         # 生产环境站点配置
├── scripts/                # 实用脚本
├── docs/                   # 文档
├── .env.*                  # 环境配置文件
├── deploy-ubuntu.sh        # Ubuntu一键部署脚本
├── update-ubuntu.sh        # 更新脚本
└── README.md               # 本文档
```

## 快速开始

### 开发环境搭建

#### 前置要求

- **后端**: Python 3.8+, PostgreSQL 14 (或 SQLite 用于开发), Redis 7
- **前端**: Node.js 18+, npm 或 yarn
- **可选**: Docker Desktop (用于容器化部署)

#### 本地开发步骤

1. **克隆项目**
```bash
git clone https://gitee.com/do-first_admin/blog.git
cd blog
```

2. **后端设置**
```bash
cd backend

# 创建虚拟环境
python -m venv .venv
source .venv/bin/activate  # Linux/Mac
# 或 .venv\Scripts\activate  # Windows

# 安装依赖
pip install -r requirements/development.txt

# 配置环境变量
cp .env.development.example .env.local
# 编辑 .env.local 文件，根据需要修改配置

# 数据库迁移
python manage.py migrate

# 创建超级用户
python manage.py createsuperuser

# 启动开发服务器
python manage.py runserver
```

3. **前端设置（Web客户端）**
```bash
cd web-client

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

4. **前端设置（管理客户端）**
```bash
cd admin-client

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

5. **访问地址**
- **后端API**: http://localhost:8000
- **Web前端**: http://localhost:5173
- **管理后台**: http://localhost:5174
- **API文档**: http://localhost:8000/api/

### Windows开发脚本

项目提供了Windows开发脚本：
- `start-dev.bat` - 启动所有开发服务
- `stop-dev.bat` - 停止所有开发服务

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

### 实时功能
- ✅ WebSocket 实时通知
- ✅ 在线用户状态
- ✅ 实时聊天支持
- ✅ 消息推送
- ✅ Redis 缓存管理
- ✅ Celery 异步任务处理

## 安全特性

- JWT令牌认证
- 密码bcrypt加密
- XSS防护（bleach + DOMPurify）
- SQL注入防护
- CORS配置
- CSP头配置
- 速率限制

## 开发指南

### 后端开发

#### 数据库操作
```bash
# 生成迁移文件
python manage.py makemigrations

# 应用迁移
python manage.py migrate

# 创建数据迁移
python manage.py makemigrations --name your_migration_name

# 重置数据库（开发环境）
python manage.py flush
```

#### Django管理命令
```bash
# 启动Django shell
python manage.py shell

# 检查项目状态
python manage.py check

# 收集静态文件
python manage.py collectstatic

# 创建测试数据
python manage.py create_test_data  # 如果存在
```

### 前端开发

#### Web客户端
```bash
cd web-client

# 代码检查
npm run lint

# 代码格式化
npm run format

# 构建分析
npm run build -- --mode=production
```

#### 管理客户端
```bash
cd admin-client

# 开发服务器
npm run dev

# 构建预览
npm run build:preview
```

### 实时功能开发

项目包含实时通信模块（`apps/realtime/`）：
- **WebSocket支持**: 实时通知、聊天功能
- **Redis缓存**: 高性能数据缓存
- **Celery任务**: 异步处理、定时任务

## 测试

### 后端测试
```bash
# 运行所有测试
python manage.py test

# 运行特定应用测试
python manage.py test apps.blogs.tests

# 带覆盖率的测试
coverage run manage.py test
coverage report
coverage html  # 生成HTML报告
```

### 前端测试
```bash
# Web客户端测试
cd web-client
npm run test           # 运行测试
npm run test:watch     # 监视模式
npm run test:coverage  # 覆盖率测试
npm run test:ui        # UI测试运行器

# 管理客户端测试
cd admin-client
npm run test
npm run test:watch
npm run test:coverage
```

### 端到端测试
```bash
# 使用Playwright进行E2E测试
npx playwright test
```

## API文档

### 主要API端点

- `GET /api/blogs/` - 博客列表
- `GET /api/blogs/{id}/` - 博客详情
- `POST /api/blogs/` - 创建博客
- `PUT /api/blogs/{id}/` - 更新博客
- `DELETE /api/blogs/{id}/` - 删除博客

- `GET /api/comments/` - 评论列表
- `POST /api/comments/` - 创建评论

- `GET /api/users/` - 用户列表
- `GET /api/users/{id}/` - 用户详情

### 认证
- `POST /api/auth/login/` - 用户登录
- `POST /api/auth/register/` - 用户注册
- `POST /api/auth/refresh/` - 刷新令牌
- `POST /api/auth/logout/` - 用户登出

### 实时API
- `WS /ws/notifications/` - 实时通知
- `WS /ws/chat/{room_id}/` - 聊天室

## 贡献指南

### 代码规范

#### 后端（Python/Django）
- 遵循 PEP 8 规范
- 使用 Black 代码格式化（如果配置）
- Django 模型使用明确的 `verbose_name` 和 `verbose_name_plural`
- 视图函数使用适当的文档字符串

#### 前端（Vue/JavaScript）
- 使用 ESLint 和 Prettier 进行代码检查与格式化
- Vue 组件使用 Composition API
- 组件命名使用 PascalCase
- 单文件组件结构清晰

### 提交规范
- 提交信息使用英文，格式：`类型(范围): 描述`
- 类型：feat, fix, docs, style, refactor, test, chore
- 示例：`feat(blogs): 添加博客搜索功能`

### 分支策略
- `main` - 主分支，生产环境代码
- `develop` - 开发分支，功能集成
- `feature/*` - 功能分支
- `bugfix/*` - 修复分支
- `release/*` - 发布分支

### Pull Request 流程
1. Fork 仓库并创建功能分支
2. 开发完成并提交测试
3. 创建 Pull Request 到 `develop` 分支
4. 代码审查通过后合并

## 部署

### 服务器信息

| 项目 | 值 |
|------|-----|
| 服务器 IP | 62.234.12.156 |
| 域名 | benevolence.com.cn, www.benevolence.com.cn |
| 部署方式 | Ubuntu Server + Docker + Nginx + Let's Encrypt |

### 一键部署（Ubuntu Server）

项目提供了完整的部署脚本：

#### 1. 下载并运行部署脚本

```bash
# 下载部署脚本
wget https://gitee.com/do-first_admin/blog/raw/master/deploy-ubuntu.sh

# 添加执行权限
chmod +x deploy-ubuntu.sh

# 以 root 用户运行
sudo ./deploy-ubuntu.sh
```

#### 2. 脚本功能

部署脚本自动完成以下操作：

- ✅ 安装 Docker 和 Docker Compose
- ✅ 配置防火墙（开放 22, 80, 443 端口）
- ✅ 克隆代码仓库到 `/opt/myblog`
- ✅ 配置环境变量
- ✅ 获取 SSL 证书（Let's Encrypt）
- ✅ 配置 Nginx 反向代理
- ✅ 初始化数据库（PostgreSQL）
- ✅ 创建管理员账户
- ✅ 配置自动备份（每天凌晨 2 点）
- ✅ 配置 SSL 证书自动续期
- ✅ 设置系统服务（systemd）

#### 3. 更新现有部署

```bash
# 下载更新脚本
wget https://gitee.com/do-first_admin/blog/raw/master/update-ubuntu.sh

# 运行更新
chmod +x update-ubuntu.sh
sudo ./update-ubuntu.sh
```

#### 4. 部署完成后访问

- **网站**: https://benevolence.com.cn
- **管理后台**: https://benevolence.com.cn/admin-panel/
- **API**: https://benevolence.com.cn/api/

### 环境变量配置

关键环境变量配置：

| 变量名 | 说明 | 示例 |
|--------|------|------|
| `POSTGRES_USER` | 数据库用户名 | `myblog_user` |
| `POSTGRES_PASSWORD` | 数据库密码 | `MyBlog@2024#Secure` |
| `POSTGRES_DB` | 数据库名称 | `myblog_db` |
| `SECRET_KEY` | Django 密钥 | `随机字符串（$ 符号需写成 $$）` |
| `JWT_SECRET` | JWT 密钥 | `随机字符串（$ 符号需写成 $$）` |
| `SITE_DOMAIN` | 网站域名 | `benevolence.com.cn` |
| `ALLOWED_HOSTS` | 允许的主机 | `域名,IP,localhost` |
| `DEBUG` | 调试模式 | `False`（生产环境） |

### 运维管理

#### 查看服务状态

```bash
# 查看所有服务状态
sudo systemctl status myblog-*

# 查看 Nginx 状态
sudo systemctl status nginx

# 查看 Docker 容器
sudo docker ps
```

#### 日志查看

```bash
# 查看服务日志
sudo journalctl -u myblog-backend -f
sudo journalctl -u myblog-websocket -f
sudo journalctl -u myblog-celery -f

# 查看 Nginx 日志
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

#### 备份与恢复

```bash
# 手动备份数据库
/opt/backups/myblog/backup.sh

# 备份文件位置
/opt/backups/myblog/backup_*.sql.gz
```

### 常见问题

#### 1. 端口冲突

```bash
# 检查端口占用
sudo netstat -tlnp | grep :80
sudo netstat -tlnp | grep :443

# 停止占用服务
sudo systemctl stop apache2  # 如果Apache占用
```

#### 2. SSL 证书问题

```bash
# 检查证书状态
sudo certbot certificates

# 手动续期
sudo certbot renew --dry-run
sudo certbot renew
```

#### 3. 服务启动失败

```bash
# 查看详细日志
sudo journalctl -u myblog-backend --no-pager -n 50

# 重启服务
sudo systemctl restart myblog-backend
sudo systemctl restart nginx
```

#### 4. 数据库连接问题

```bash
# 检查 PostgreSQL 状态
sudo systemctl status postgresql

# 检查连接
sudo -u postgres psql -c "\l"
```

## 许可证

本项目采用 [MIT 许可证](LICENSE)。

## 支持与反馈

### 问题报告
- 使用 GitHub Issues 或 Gitee Issues 报告问题
- 提供详细的错误描述和复现步骤
- 包含环境信息（操作系统、Python/Node版本等）

### 功能请求
- 通过 Issues 提交功能建议
- 描述使用场景和预期行为

### 联系方式
- **邮箱**: 1701684737@qq.com
- **网站**: https://benevolence.com.cn
- **API文档**: https://benevolence.com.cn/api/
- **管理后台**: https://benevolence.com.cn/admin-panel/

### 社区支持
- 访问网站参与社区讨论
- 查看文档和教程获取帮助

---

**感谢使用社区博客系统！**
