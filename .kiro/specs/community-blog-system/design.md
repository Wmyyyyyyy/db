# 设计文档

## 概述

本文档描述了社区博客系统的详细设计方案，包括系统架构、项目结构、API接口设计、数据库模型设计等。系统采用前后端分离架构，支持Web端和微信小程序端访问。

## 系统架构

### 整体架构

```mermaid
graph TB
    subgraph "客户端层"
        A[Web端<br/>Vue3 + Element Plus]
        B[小程序端<br/>WeChat Mini Program]
        C[后台管理端<br/>Vue3 + Element Plus]
    end
    
    subgraph "API网关层"
        D[Nginx<br/>反向代理 + 负载均衡]
    end
    
    subgraph "应用层"
        E[Django REST API<br/>业务逻辑处理]
    end
    
    subgraph "数据层"
        F[PostgreSQL<br/>关系型数据库]
        G[Redis<br/>缓存层]
    end
    
    subgraph "存储层"
        H[文件存储<br/>图片/头像]
    end
    
    A --> D
    B --> D
    C --> D
    D --> E
    E --> F
    E --> G
    E --> H
```

### 技术栈选型

**前端技术栈：**
- Vue3：渐进式JavaScript框架，提供响应式数据绑定
- Vite：快速的前端构建工具
- Vue Router：官方路由管理器
- Pinia：轻量级状态管理库
- Element Plus：基于Vue3的UI组件库
- Axios：HTTP客户端
- Vditor：Markdown编辑器
- DOMPurify：HTML清理库，防止XSS攻击

**后端技术栈：**
- Django 3.2：Python Web框架
- Django REST Framework：RESTful API框架
- PostgreSQL：关系型数据库
- Redis：缓存和会话存储
- bleach：HTML清理库
- Pillow：图片处理库
- PyJWT：JWT令牌处理

**部署技术栈：**
- Docker：容器化
- Docker Compose：多容器编排
- Nginx：反向代理和静态文件服务

## 项目结构规划

### 后端项目结构

```
backend/
├── config/                      # 项目配置
│   ├── __init__.py
│   ├── settings/               # 分环境配置
│   │   ├── __init__.py
│   │   ├── base.py            # 基础配置
│   │   ├── development.py     # 开发环境
│   │   └── production.py      # 生产环境
│   ├── urls.py                # 主路由配置
│   └── wsgi.py
├── apps/                       # 应用模块
│   ├── users/                 # 用户模块
│   │   ├── __init__.py
│   │   ├── models.py          # 用户模型
│   │   ├── serializers.py     # 序列化器
│   │   ├── views.py           # 视图
│   │   ├── urls.py            # 路由
│   │   └── permissions.py     # 权限控制
│   ├── blogs/                 # 博客模块
│   │   ├── __init__.py
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   ├── columns/               # 专栏模块
│   │   ├── __init__.py
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   ├── qa/                    # 问答模块
│   │   ├── __init__.py
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   ├── comments/              # 评论模块
│   │   ├── __init__.py
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   ├── interactions/          # 交互模块（收藏、关注）
│   │   ├── __init__.py
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   ├── dynamics/              # 动态模块
│   │   ├── __init__.py
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   ├── admin_panel/           # 后台管理模块
│   │   ├── __init__.py
│   │   ├── views.py
│   │   ├── serializers.py
│   │   └── urls.py
│   └── common/                # 公共模块
│       ├── __init__.py
│       ├── models.py          # 基础模型
│       ├── utils.py           # 工具函数
│       ├── pagination.py      # 分页
│       └── exceptions.py      # 异常处理
├── media/                      # 媒体文件
│   ├── avatars/               # 用户头像
│   ├── covers/                # 封面图片
│   └── uploads/               # 上传文件
├── static/                     # 静态文件
├── requirements/               # 依赖管理
│   ├── base.txt
│   ├── development.txt
│   └── production.txt
├── .env.example               # 环境变量示例
├── .env.development           # 开发环境变量
├── .env.production            # 生产环境变量
├── Dockerfile
├── docker-compose.yml
└── manage.py
```

### 前端项目结构（Web端）

```
web-client/
├── public/                     # 公共资源
│   ├── favicon.ico
│   └── default-avatars/       # 默认头像集合
├── src/
│   ├── api/                   # API接口封装
│   │   ├── index.js
│   │   ├── auth.js           # 认证相关
│   │   ├── user.js           # 用户相关
│   │   ├── blog.js           # 博客相关
│   │   ├── column.js         # 专栏相关
│   │   ├── qa.js             # 问答相关
│   │   ├── comment.js        # 评论相关
│   │   ├── interaction.js    # 交互相关
│   │   └── admin.js          # 管理相关
│   ├── assets/                # 静态资源
│   │   ├── images/
│   │   ├── styles/
│   │   │   ├── main.css
│   │   │   ├── variables.css
│   │   │   └── responsive.css
│   │   └── icons/
│   ├── components/            # 公共组件
│   │   ├── common/
│   │   │   ├── Header.vue
│   │   │   ├── Footer.vue
│   │   │   ├── Sidebar.vue
│   │   │   └── Loading.vue
│   │   ├── blog/
│   │   │   ├── BlogCard.vue
│   │   │   ├── BlogList.vue
│   │   │   └── BlogEditor.vue
│   │   ├── comment/
│   │   │   ├── CommentItem.vue
│   │   │   └── CommentList.vue
│   │   └── user/
│   │       ├── UserCard.vue
│   │       └── AvatarUpload.vue
│   ├── views/                 # 页面视图
│   │   ├── Home.vue          # 首页
│   │   ├── auth/
│   │   │   ├── Login.vue
│   │   │   └── Register.vue
│   │   ├── blog/
│   │   │   ├── BlogList.vue
│   │   │   ├── BlogDetail.vue
│   │   │   ├── BlogCreate.vue
│   │   │   └── BlogEdit.vue
│   │   ├── column/
│   │   │   ├── ColumnList.vue
│   │   │   ├── ColumnDetail.vue
│   │   │   └── ColumnCreate.vue
│   │   ├── qa/
│   │   │   ├── QuestionList.vue
│   │   │   ├── QuestionDetail.vue
│   │   │   └── QuestionCreate.vue
│   │   ├── user/
│   │   │   ├── Profile.vue
│   │   │   ├── Settings.vue
│   │   │   ├── MyBlogs.vue
│   │   │   ├── MyCollections.vue
│   │   │   └── MyFollowing.vue
│   │   └── search/
│   │       └── SearchResult.vue
│   ├── router/                # 路由配置
│   │   └── index.js
│   ├── stores/                # Pinia状态管理
│   │   ├── index.js
│   │   ├── auth.js           # 认证状态
│   │   ├── user.js           # 用户状态
│   │   └── app.js            # 应用状态
│   ├── utils/                 # 工具函数
│   │   ├── request.js        # Axios封装
│   │   ├── auth.js           # 认证工具
│   │   ├── storage.js        # 本地存储
│   │   ├── sanitize.js       # DOMPurify封装
│   │   └── validators.js     # 表单验证
│   ├── App.vue
│   └── main.js
├── .env.development           # 开发环境变量
├── .env.production            # 生产环境变量
├── vite.config.js
├── package.json
├── Dockerfile
└── README.md
```

### 后台管理端项目结构

```
admin-client/
├── public/
├── src/
│   ├── api/                   # API接口
│   │   ├── admin/
│   │   │   ├── user.js       # 用户管理
│   │   │   ├── content.js    # 内容管理
│   │   │   ├── column.js     # 专栏管理
│   │   │   ├── tag.js        # 标签管理
│   │   │   ├── config.js     # 配置管理
│   │   │   ├── log.js        # 日志管理
│   │   │   ├── announcement.js # 公告管理
│   │   │   ├── report.js     # 举报管理
│   │   │   └── statistics.js # 统计数据
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AdminLayout.vue
│   │   │   ├── Sidebar.vue
│   │   │   └── Header.vue
│   │   └── charts/
│   │       ├── LineChart.vue
│   │       └── BarChart.vue
│   ├── views/
│   │   ├── Dashboard.vue     # 仪表盘
│   │   ├── Login.vue         # 管理员登录
│   │   ├── users/
│   │   │   ├── UserList.vue
│   │   │   └── UserDetail.vue
│   │   ├── content/
│   │   │   ├── BlogList.vue
│   │   │   ├── QuestionList.vue
│   │   │   └── CommentList.vue
│   │   ├── columns/
│   │   │   └── ColumnList.vue
│   │   ├── tags/
│   │   │   └── TagManage.vue
│   │   ├── config/
│   │   │   └── SystemConfig.vue
│   │   ├── logs/
│   │   │   └── OperationLog.vue
│   │   ├── announcements/
│   │   │   └── AnnouncementManage.vue
│   │   └── reports/
│   │       └── ReportList.vue
│   ├── router/
│   │   └── index.js
│   ├── stores/
│   │   └── admin.js
│   ├── utils/
│   └── main.js
├── .env.development
├── .env.production
├── vite.config.js
└── package.json
```

### 微信小程序项目结构

```
mini-program/
├── pages/                      # 页面
│   ├── index/                 # 首页
│   │   ├── index.js
│   │   ├── index.json
│   │   ├── index.wxml
│   │   └── index.wxss
│   ├── blog/
│   │   ├── list/              # 博客列表
│   │   ├── detail/            # 博客详情
│   │   └── create/            # 创建博客
│   ├── column/
│   │   ├── list/
│   │   └── detail/
│   ├── qa/
│   │   ├── list/
│   │   └── detail/
│   ├── user/
│   │   ├── profile/           # 个人主页
│   │   ├── settings/          # 设置
│   │   └── collections/       # 收藏
│   └── search/
│       └── index/
├── components/                 # 组件
│   ├── blog-card/
│   ├── comment-item/
│   └── user-card/
├── utils/                      # 工具
│   ├── request.js             # 请求封装
│   ├── auth.js                # 认证
│   └── util.js                # 通用工具
├── api/                        # API接口
│   ├── blog.js
│   ├── user.js
│   └── qa.js
├── config/                     # 配置
│   ├── config.dev.js          # 开发配置
│   └── config.prod.js         # 生产配置
├── app.js
├── app.json
├── app.wxss
└── project.config.json
```

## 数据库设计

### ER图

```mermaid
erDiagram
    User ||--o{ BlogPost : creates
    User ||--o{ Column : creates
    User ||--o{ Question : creates
    User ||--o{ Answer : creates
    User ||--o{ Comment : creates
    User ||--o{ Collection : has
    User ||--o{ Follow : follows
    User ||--o{ Dynamic : generates
    User ||--o{ Report : submits
    
    BlogPost ||--o{ Comment : has
    BlogPost ||--o{ Collection : collected_by
    BlogPost }o--o{ Tag : tagged_with
    BlogPost }o--|| Column : belongs_to
    
    Question ||--o{ Answer : has
    Question ||--o{ Comment : has
    Question ||--o{ Collection : collected_by
    Question }o--o{ Tag : tagged_with
    
    Answer ||--o{ Comment : has
    
    Column ||--o{ Subscription : subscribed_by
    
    Admin ||--o{ OperationLog : creates
    Admin ||--o{ Announcement : creates
```

### 数据库表设计

#### 用户表 (users)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | BIGSERIAL | PRIMARY KEY | 用户ID |
| username | VARCHAR(50) | UNIQUE, NOT NULL | 用户名 |
| email | VARCHAR(100) | UNIQUE, NOT NULL | 邮箱 |
| password_hash | VARCHAR(255) | NOT NULL | 密码哈希 |
| nickname | VARCHAR(50) | | 昵称 |
| bio | TEXT | | 个人简介 |
| avatar_url | VARCHAR(255) | | 头像URL |
| role | VARCHAR(20) | NOT NULL, DEFAULT 'user' | 角色(user/admin) |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'active' | 状态(active/disabled/deleted) |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |
| updated_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 更新时间 |

**索引：**
- idx_username ON username
- idx_email ON email
- idx_status ON status
- idx_created_at ON created_at

#### 博客文章表 (blog_posts)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | BIGSERIAL | PRIMARY KEY | 文章ID |
| author_id | BIGINT | FOREIGN KEY(users.id), NOT NULL | 作者ID |
| column_id | BIGINT | FOREIGN KEY(columns.id) | 专栏ID |
| title | VARCHAR(200) | NOT NULL | 标题 |
| summary | TEXT | | 摘要 |
| content_markdown | TEXT | NOT NULL | Markdown内容 |
| content_html | TEXT | NOT NULL | HTML内容 |
| cover_image | VARCHAR(255) | | 封面图 |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'draft' | 状态(draft/published/deleted) |
| view_count | INTEGER | NOT NULL, DEFAULT 0 | 浏览量 |
| comment_count | INTEGER | NOT NULL, DEFAULT 0 | 评论数 |
| collection_count | INTEGER | NOT NULL, DEFAULT 0 | 收藏数 |
| published_at | TIMESTAMP | | 发布时间 |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |
| updated_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 更新时间 |

**索引：**
- idx_author_id ON author_id
- idx_column_id ON column_id
- idx_status ON status
- idx_published_at ON published_at
- idx_view_count ON view_count
- fulltext_idx ON title, content_markdown (全文搜索)

#### 专栏表 (columns)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | BIGSERIAL | PRIMARY KEY | 专栏ID |
| author_id | BIGINT | FOREIGN KEY(users.id), NOT NULL | 作者ID |
| name | VARCHAR(100) | NOT NULL | 专栏名称 |
| description | TEXT | | 专栏描述 |
| cover_image | VARCHAR(255) | | 封面图 |
| post_count | INTEGER | NOT NULL, DEFAULT 0 | 文章数 |
| subscriber_count | INTEGER | NOT NULL, DEFAULT 0 | 订阅数 |
| is_recommended | BOOLEAN | NOT NULL, DEFAULT FALSE | 是否推荐 |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'active' | 状态 |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |
| updated_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 更新时间 |

**索引：**
- idx_author_id ON author_id
- idx_is_recommended ON is_recommended
- idx_subscriber_count ON subscriber_count

#### 问题表 (questions)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | BIGSERIAL | PRIMARY KEY | 问题ID |
| author_id | BIGINT | FOREIGN KEY(users.id), NOT NULL | 作者ID |
| title | VARCHAR(200) | NOT NULL | 标题 |
| content_markdown | TEXT | NOT NULL | Markdown内容 |
| content_html | TEXT | NOT NULL | HTML内容 |
| answer_count | INTEGER | NOT NULL, DEFAULT 0 | 回答数 |
| view_count | INTEGER | NOT NULL, DEFAULT 0 | 浏览量 |
| collection_count | INTEGER | NOT NULL, DEFAULT 0 | 收藏数 |
| has_accepted_answer | BOOLEAN | NOT NULL, DEFAULT FALSE | 是否有已采纳答案 |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'active' | 状态 |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |
| updated_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 更新时间 |

**索引：**
- idx_author_id ON author_id
- idx_status ON status
- idx_created_at ON created_at
- fulltext_idx ON title, content_markdown

#### 答案表 (answers)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | BIGSERIAL | PRIMARY KEY | 答案ID |
| question_id | BIGINT | FOREIGN KEY(questions.id), NOT NULL | 问题ID |
| author_id | BIGINT | FOREIGN KEY(users.id), NOT NULL | 作者ID |
| content_markdown | TEXT | NOT NULL | Markdown内容 |
| content_html | TEXT | NOT NULL | HTML内容 |
| is_accepted | BOOLEAN | NOT NULL, DEFAULT FALSE | 是否被采纳 |
| comment_count | INTEGER | NOT NULL, DEFAULT 0 | 评论数 |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'active' | 状态 |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |
| updated_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 更新时间 |

**索引：**
- idx_question_id ON question_id
- idx_author_id ON author_id
- idx_is_accepted ON is_accepted

#### 评论表 (comments)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | BIGSERIAL | PRIMARY KEY | 评论ID |
| author_id | BIGINT | FOREIGN KEY(users.id), NOT NULL | 作者ID |
| content_type | VARCHAR(20) | NOT NULL | 内容类型(blog/question/answer) |
| content_id | BIGINT | NOT NULL | 内容ID |
| parent_id | BIGINT | FOREIGN KEY(comments.id) | 父评论ID |
| content | TEXT | NOT NULL | 评论内容 |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'active' | 状态 |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |
| updated_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 更新时间 |

**索引：**
- idx_content_type_id ON (content_type, content_id)
- idx_author_id ON author_id
- idx_parent_id ON parent_id
- idx_created_at ON created_at

#### 标签表 (tags)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | BIGSERIAL | PRIMARY KEY | 标签ID |
| name | VARCHAR(50) | UNIQUE, NOT NULL | 标签名称 |
| usage_count | INTEGER | NOT NULL, DEFAULT 0 | 使用次数 |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |

**索引：**
- idx_name ON name
- idx_usage_count ON usage_count

#### 文章标签关联表 (blog_post_tags)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | BIGSERIAL | PRIMARY KEY | ID |
| blog_post_id | BIGINT | FOREIGN KEY(blog_posts.id), NOT NULL | 文章ID |
| tag_id | BIGINT | FOREIGN KEY(tags.id), NOT NULL | 标签ID |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |

**索引：**
- unique_idx ON (blog_post_id, tag_id) UNIQUE
- idx_tag_id ON tag_id

#### 问题标签关联表 (question_tags)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | BIGSERIAL | PRIMARY KEY | ID |
| question_id | BIGINT | FOREIGN KEY(questions.id), NOT NULL | 问题ID |
| tag_id | BIGINT | FOREIGN KEY(tags.id), NOT NULL | 标签ID |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |

**索引：**
- unique_idx ON (question_id, tag_id) UNIQUE
- idx_tag_id ON tag_id

#### 收藏表 (collections)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | BIGSERIAL | PRIMARY KEY | 收藏ID |
| user_id | BIGINT | FOREIGN KEY(users.id), NOT NULL | 用户ID |
| content_type | VARCHAR(20) | NOT NULL | 内容类型(blog/question) |
| content_id | BIGINT | NOT NULL | 内容ID |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |

**索引：**
- unique_idx ON (user_id, content_type, content_id) UNIQUE
- idx_user_id ON user_id
- idx_content_type_id ON (content_type, content_id)

#### 关注表 (follows)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | BIGSERIAL | PRIMARY KEY | 关注ID |
| follower_id | BIGINT | FOREIGN KEY(users.id), NOT NULL | 关注者ID |
| following_id | BIGINT | FOREIGN KEY(users.id), NOT NULL | 被关注者ID |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |

**索引：**
- unique_idx ON (follower_id, following_id) UNIQUE
- idx_follower_id ON follower_id
- idx_following_id ON following_id

#### 专栏订阅表 (column_subscriptions)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | BIGSERIAL | PRIMARY KEY | 订阅ID |
| user_id | BIGINT | FOREIGN KEY(users.id), NOT NULL | 用户ID |
| column_id | BIGINT | FOREIGN KEY(columns.id), NOT NULL | 专栏ID |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |

**索引：**
- unique_idx ON (user_id, column_id) UNIQUE
- idx_user_id ON user_id
- idx_column_id ON column_id

#### 动态表 (dynamics)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | BIGSERIAL | PRIMARY KEY | 动态ID |
| user_id | BIGINT | FOREIGN KEY(users.id), NOT NULL | 用户ID |
| action_type | VARCHAR(20) | NOT NULL | 动作类型(publish_blog/create_question/answer_question) |
| content_type | VARCHAR(20) | NOT NULL | 内容类型 |
| content_id | BIGINT | NOT NULL | 内容ID |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |

**索引：**
- idx_user_id ON user_id
- idx_created_at ON created_at
- idx_content_type_id ON (content_type, content_id)

#### 举报表 (reports)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | BIGSERIAL | PRIMARY KEY | 举报ID |
| reporter_id | BIGINT | FOREIGN KEY(users.id), NOT NULL | 举报者ID |
| content_type | VARCHAR(20) | NOT NULL | 内容类型(blog/question/answer/comment) |
| content_id | BIGINT | NOT NULL | 内容ID |
| reason | TEXT | NOT NULL | 举报原因 |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'pending' | 状态(pending/processed/ignored) |
| handler_id | BIGINT | FOREIGN KEY(users.id) | 处理人ID |
| handle_result | TEXT | | 处理结果 |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |
| handled_at | TIMESTAMP | | 处理时间 |

**索引：**
- idx_reporter_id ON reporter_id
- idx_status ON status
- idx_content_type_id ON (content_type, content_id)
- idx_created_at ON created_at

#### 公告表 (announcements)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | BIGSERIAL | PRIMARY KEY | 公告ID |
| creator_id | BIGINT | FOREIGN KEY(users.id), NOT NULL | 创建者ID |
| title | VARCHAR(200) | NOT NULL | 标题 |
| content | TEXT | NOT NULL | 内容 |
| type | VARCHAR(20) | NOT NULL | 类型(notice/warning/important) |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'draft' | 状态(draft/published/deleted) |
| start_time | TIMESTAMP | | 开始时间 |
| end_time | TIMESTAMP | | 结束时间 |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |
| updated_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 更新时间 |

**索引：**
- idx_status ON status
- idx_start_end_time ON (start_time, end_time)

#### 系统配置表 (system_configs)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | BIGSERIAL | PRIMARY KEY | 配置ID |
| key | VARCHAR(100) | UNIQUE, NOT NULL | 配置键 |
| value | TEXT | NOT NULL | 配置值 |
| description | TEXT | | 配置描述 |
| updated_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 更新时间 |

**索引：**
- idx_key ON key

#### 操作日志表 (operation_logs)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | BIGSERIAL | PRIMARY KEY | 日志ID |
| operator_id | BIGINT | FOREIGN KEY(users.id), NOT NULL | 操作者ID |
| action_type | VARCHAR(50) | NOT NULL | 操作类型 |
| target_type | VARCHAR(50) | | 目标类型 |
| target_id | BIGINT | | 目标ID |
| description | TEXT | | 操作描述 |
| ip_address | VARCHAR(50) | | IP地址 |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |

**索引：**
- idx_operator_id ON operator_id
- idx_action_type ON action_type
- idx_created_at ON created_at

## API接口设计

### 接口规范

**基础URL：**
- 开发环境：`http://localhost:8000/api/v1`
- 生产环境：`https://api.yourdomain.com/api/v1`

**请求格式：**
- Content-Type: application/json
- 认证方式：Bearer Token (JWT)

**响应格式：**

成功响应：
```json
{
  "code": 200,
  "message": "success",
  "data": {
    // 响应数据
  }
}
```

分页响应：
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [],
    "total": 100,
    "page": 1,
    "page_size": 20,
    "total_pages": 5
  }
}
```

错误响应：
```json
{
  "code": 400,
  "message": "error message",
  "errors": {
    "field": ["error detail"]
  }
}
```

**HTTP状态码：**
- 200: 成功
- 201: 创建成功
- 400: 请求参数错误
- 401: 未认证
- 403: 无权限
- 404: 资源不存在
- 500: 服务器错误

### 认证相关接口

#### 1. 用户注册
- **URL**: `/auth/register`
- **Method**: POST
- **认证**: 不需要
- **请求体**:
```json
{
  "username": "string",
  "email": "string",
  "password": "string"
}
```
- **响应**:
```json
{
  "code": 201,
  "message": "注册成功",
  "data": {
    "user": {
      "id": 1,
      "username": "string",
      "email": "string",
      "avatar_url": "string"
    },
    "token": "jwt_token_string"
  }
}
```

#### 2. 用户登录
- **URL**: `/auth/login`
- **Method**: POST
- **认证**: 不需要
- **请求体**:
```json
{
  "username": "string",
  "password": "string"
}
```
- **响应**:
```json
{
  "code": 200,
  "message": "登录成功",
  "data": {
    "user": {
      "id": 1,
      "username": "string",
      "email": "string",
      "role": "user",
      "avatar_url": "string"
    },
    "token": "jwt_token_string"
  }
}
```

#### 3. 用户登出
- **URL**: `/auth/logout`
- **Method**: POST
- **认证**: 需要
- **响应**:
```json
{
  "code": 200,
  "message": "登出成功"
}
```

#### 4. 刷新Token
- **URL**: `/auth/refresh`
- **Method**: POST
- **认证**: 需要
- **响应**:
```json
{
  "code": 200,
  "message": "刷新成功",
  "data": {
    "token": "new_jwt_token_string"
  }
}
```

### 用户相关接口

#### 5. 获取当前用户信息
- **URL**: `/users/me`
- **Method**: GET
- **认证**: 需要
- **响应**:
```json
{
  "code": 200,
  "data": {
    "id": 1,
    "username": "string",
    "email": "string",
    "nickname": "string",
    "bio": "string",
    "avatar_url": "string",
    "role": "user",
    "created_at": "2024-01-01T00:00:00Z",
    "stats": {
      "post_count": 10,
      "follower_count": 20,
      "following_count": 15
    }
  }
}
```

#### 6. 更新用户信息
- **URL**: `/users/me`
- **Method**: PUT
- **认证**: 需要
- **请求体**:
```json
{
  "nickname": "string",
  "bio": "string"
}
```

#### 7. 上传头像
- **URL**: `/users/me/avatar`
- **Method**: POST
- **认证**: 需要
- **请求体**: multipart/form-data
- **参数**: file (图片文件)
- **响应**:
```json
{
  "code": 200,
  "data": {
    "avatar_url": "string"
  }
}
```

#### 8. 获取用户公开信息
- **URL**: `/users/{user_id}`
- **Method**: GET
- **认证**: 不需要
- **响应**:
```json
{
  "code": 200,
  "data": {
    "id": 1,
    "username": "string",
    "nickname": "string",
    "bio": "string",
    "avatar_url": "string",
    "created_at": "2024-01-01T00:00:00Z",
    "stats": {
      "post_count": 10,
      "follower_count": 20,
      "following_count": 15
    }
  }
}
```

#### 9. 获取用户的博客列表
- **URL**: `/users/{user_id}/blogs`
- **Method**: GET
- **认证**: 不需要
- **查询参数**: page, page_size
- **响应**: 分页的博客列表

### 博客相关接口

#### 10. 获取博客列表
- **URL**: `/blogs`
- **Method**: GET
- **认证**: 不需要
- **查询参数**: 
  - page (默认: 1)
  - page_size (默认: 20)
  - tag (标签过滤)
  - sort (排序: latest/popular)
- **响应**:
```json
{
  "code": 200,
  "data": {
    "items": [
      {
        "id": 1,
        "title": "string",
        "summary": "string",
        "cover_image": "string",
        "author": {
          "id": 1,
          "username": "string",
          "avatar_url": "string"
        },
        "tags": ["tag1", "tag2"],
        "view_count": 100,
        "comment_count": 10,
        "collection_count": 5,
        "published_at": "2024-01-01T00:00:00Z"
      }
    ],
    "total": 100,
    "page": 1,
    "page_size": 20,
    "total_pages": 5
  }
}
```

#### 11. 获取博客详情
- **URL**: `/blogs/{blog_id}`
- **Method**: GET
- **认证**: 不需要
- **响应**:
```json
{
  "code": 200,
  "data": {
    "id": 1,
    "title": "string",
    "content_markdown": "string",
    "content_html": "string",
    "cover_image": "string",
    "author": {
      "id": 1,
      "username": "string",
      "avatar_url": "string"
    },
    "column": {
      "id": 1,
      "name": "string"
    },
    "tags": ["tag1", "tag2"],
    "view_count": 100,
    "comment_count": 10,
    "collection_count": 5,
    "is_collected": false,
    "published_at": "2024-01-01T00:00:00Z",
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z"
  }
}
```

#### 12. 创建博客
- **URL**: `/blogs`
- **Method**: POST
- **认证**: 需要
- **请求体**:
```json
{
  "title": "string",
  "content_markdown": "string",
  "summary": "string",
  "cover_image": "string",
  "column_id": 1,
  "tags": ["tag1", "tag2"],
  "status": "draft"
}
```

#### 13. 更新博客
- **URL**: `/blogs/{blog_id}`
- **Method**: PUT
- **认证**: 需要（仅作者）
- **请求体**: 同创建博客

#### 14. 删除博客
- **URL**: `/blogs/{blog_id}`
- **Method**: DELETE
- **认证**: 需要（仅作者）

#### 15. 发布博客
- **URL**: `/blogs/{blog_id}/publish`
- **Method**: POST
- **认证**: 需要（仅作者）

### 专栏相关接口

#### 16. 获取专栏列表
- **URL**: `/columns`
- **Method**: GET
- **认证**: 不需要
- **查询参数**: page, page_size, sort (latest/popular)

#### 17. 获取专栏详情
- **URL**: `/columns/{column_id}`
- **Method**: GET
- **认证**: 不需要

#### 18. 创建专栏
- **URL**: `/columns`
- **Method**: POST
- **认证**: 需要
- **请求体**:
```json
{
  "name": "string",
  "description": "string",
  "cover_image": "string"
}
```

#### 19. 更新专栏
- **URL**: `/columns/{column_id}`
- **Method**: PUT
- **认证**: 需要（仅作者）

#### 20. 删除专栏
- **URL**: `/columns/{column_id}`
- **Method**: DELETE
- **认证**: 需要（仅作者）

#### 21. 订阅专栏
- **URL**: `/columns/{column_id}/subscribe`
- **Method**: POST
- **认证**: 需要

#### 22. 取消订阅专栏
- **URL**: `/columns/{column_id}/unsubscribe`
- **Method**: POST
- **认证**: 需要

### 问答相关接口

#### 23. 获取问题列表
- **URL**: `/questions`
- **Method**: GET
- **认证**: 不需要
- **查询参数**: page, page_size, tag, sort (latest/hot/unanswered)

#### 24. 获取问题详情
- **URL**: `/questions/{question_id}`
- **Method**: GET
- **认证**: 不需要

#### 25. 创建问题
- **URL**: `/questions`
- **Method**: POST
- **认证**: 需要
- **请求体**:
```json
{
  "title": "string",
  "content_markdown": "string",
  "tags": ["tag1", "tag2"]
}
```

#### 26. 更新问题
- **URL**: `/questions/{question_id}`
- **Method**: PUT
- **认证**: 需要（仅作者）

#### 27. 删除问题
- **URL**: `/questions/{question_id}`
- **Method**: DELETE
- **认证**: 需要（仅作者）

#### 28. 创建答案
- **URL**: `/questions/{question_id}/answers`
- **Method**: POST
- **认证**: 需要
- **请求体**:
```json
{
  "content_markdown": "string"
}
```

#### 29. 采纳答案
- **URL**: `/answers/{answer_id}/accept`
- **Method**: POST
- **认证**: 需要（仅问题作者）

#### 30. 删除答案
- **URL**: `/answers/{answer_id}`
- **Method**: DELETE
- **认证**: 需要（仅答案作者）

### 评论相关接口

#### 31. 获取评论列表
- **URL**: `/comments`
- **Method**: GET
- **认证**: 不需要
- **查询参数**: 
  - content_type (blog/question/answer)
  - content_id
  - page, page_size

#### 32. 创建评论
- **URL**: `/comments`
- **Method**: POST
- **认证**: 需要
- **请求体**:
```json
{
  "content_type": "blog",
  "content_id": 1,
  "parent_id": null,
  "content": "string"
}
```

#### 33. 删除评论
- **URL**: `/comments/{comment_id}`
- **Method**: DELETE
- **认证**: 需要（仅作者）

### 交互相关接口

#### 34. 收藏内容
- **URL**: `/collections`
- **Method**: POST
- **认证**: 需要
- **请求体**:
```json
{
  "content_type": "blog",
  "content_id": 1
}
```

#### 35. 取消收藏
- **URL**: `/collections/{collection_id}`
- **Method**: DELETE
- **认证**: 需要

#### 36. 获取收藏列表
- **URL**: `/collections`
- **Method**: GET
- **认证**: 需要
- **查询参数**: content_type, page, page_size

#### 37. 关注用户
- **URL**: `/follows`
- **Method**: POST
- **认证**: 需要
- **请求体**:
```json
{
  "following_id": 1
}
```

#### 38. 取消关注
- **URL**: `/follows/{follow_id}`
- **Method**: DELETE
- **认证**: 需要

#### 39. 获取关注列表
- **URL**: `/users/{user_id}/following`
- **Method**: GET
- **认证**: 不需要
- **查询参数**: page, page_size

#### 40. 获取粉丝列表
- **URL**: `/users/{user_id}/followers`
- **Method**: GET
- **认证**: 不需要
- **查询参数**: page, page_size

### 动态相关接口

#### 41. 获取动态流
- **URL**: `/dynamics/feed`
- **Method**: GET
- **认证**: 需要
- **查询参数**: page, page_size
- **说明**: 返回关注用户和订阅专栏的动态

#### 42. 获取用户动态
- **URL**: `/users/{user_id}/dynamics`
- **Method**: GET
- **认证**: 不需要
- **查询参数**: page, page_size

### 搜索相关接口

#### 43. 全局搜索
- **URL**: `/search`
- **Method**: GET
- **认证**: 不需要
- **查询参数**:
  - q (搜索关键词)
  - type (blog/question/user)
  - tag (标签过滤)
  - date_from, date_to (日期范围)
  - page, page_size

### 标签相关接口

#### 44. 获取标签列表
- **URL**: `/tags`
- **Method**: GET
- **认证**: 不需要
- **查询参数**: sort (popular/latest)

#### 45. 获取标签详情
- **URL**: `/tags/{tag_id}`
- **Method**: GET
- **认证**: 不需要

### 文件上传接口

#### 46. 上传图片
- **URL**: `/upload/image`
- **Method**: POST
- **认证**: 需要
- **请求体**: multipart/form-data
- **参数**: file (图片文件)
- **响应**:
```json
{
  "code": 200,
  "data": {
    "url": "string",
    "filename": "string"
  }
}
```

### 公告相关接口

#### 47. 获取有效公告列表
- **URL**: `/announcements`
- **Method**: GET
- **认证**: 不需要
- **响应**: 返回当前有效的公告列表

### 举报相关接口

#### 48. 提交举报
- **URL**: `/reports`
- **Method**: POST
- **认证**: 需要
- **请求体**:
```json
{
  "content_type": "blog",
  "content_id": 1,
  "reason": "string"
}
```

### 后台管理接口

#### 49. 管理员登录
- **URL**: `/admin/auth/login`
- **Method**: POST
- **认证**: 不需要
- **请求体**:
```json
{
  "username": "string",
  "password": "string"
}
```

#### 50. 获取用户列表（管理）
- **URL**: `/admin/users`
- **Method**: GET
- **认证**: 需要（管理员）
- **查询参数**: page, page_size, status, search

#### 51. 获取用户详情（管理）
- **URL**: `/admin/users/{user_id}`
- **Method**: GET
- **认证**: 需要（管理员）

#### 52. 禁用用户
- **URL**: `/admin/users/{user_id}/disable`
- **Method**: POST
- **认证**: 需要（管理员）

#### 53. 启用用户
- **URL**: `/admin/users/{user_id}/enable`
- **Method**: POST
- **认证**: 需要（管理员）

#### 54. 删除用户
- **URL**: `/admin/users/{user_id}`
- **Method**: DELETE
- **认证**: 需要（管理员）

#### 55. 重置用户密码
- **URL**: `/admin/users/{user_id}/reset-password`
- **Method**: POST
- **认证**: 需要（管理员）

#### 56. 获取博客列表（管理）
- **URL**: `/admin/blogs`
- **Method**: GET
- **认证**: 需要（管理员）
- **查询参数**: page, page_size, status, search

#### 57. 删除博客（管理）
- **URL**: `/admin/blogs/{blog_id}`
- **Method**: DELETE
- **认证**: 需要（管理员）

#### 58. 恢复博客
- **URL**: `/admin/blogs/{blog_id}/restore`
- **Method**: POST
- **认证**: 需要（管理员）

#### 59. 获取问题列表（管理）
- **URL**: `/admin/questions`
- **Method**: GET
- **认证**: 需要（管理员）

#### 60. 删除问题（管理）
- **URL**: `/admin/questions/{question_id}`
- **Method**: DELETE
- **认证**: 需要（管理员）

#### 61. 获取评论列表（管理）
- **URL**: `/admin/comments`
- **Method**: GET
- **认证**: 需要（管理员）

#### 62. 删除评论（管理）
- **URL**: `/admin/comments/{comment_id}`
- **Method**: DELETE
- **认证**: 需要（管理员）

#### 63. 获取专栏列表（管理）
- **URL**: `/admin/columns`
- **Method**: GET
- **认证**: 需要（管理员）

#### 64. 设置推荐专栏
- **URL**: `/admin/columns/{column_id}/recommend`
- **Method**: POST
- **认证**: 需要（管理员）

#### 65. 取消推荐专栏
- **URL**: `/admin/columns/{column_id}/unrecommend`
- **Method**: POST
- **认证**: 需要（管理员）

#### 66. 获取系统统计
- **URL**: `/admin/statistics/overview`
- **Method**: GET
- **认证**: 需要（管理员）
- **响应**:
```json
{
  "code": 200,
  "data": {
    "total_users": 1000,
    "today_new_users": 10,
    "total_blogs": 5000,
    "today_new_blogs": 50,
    "total_questions": 2000,
    "today_new_questions": 20
  }
}
```

#### 67. 获取用户增长趋势
- **URL**: `/admin/statistics/user-growth`
- **Method**: GET
- **认证**: 需要（管理员）
- **查询参数**: days (默认30)

#### 68. 获取内容增长趋势
- **URL**: `/admin/statistics/content-growth`
- **Method**: GET
- **认证**: 需要（管理员）
- **查询参数**: days (默认30)

#### 69. 获取活跃用户排行
- **URL**: `/admin/statistics/active-users`
- **Method**: GET
- **认证**: 需要（管理员）
- **查询参数**: limit (默认10)

#### 70. 获取热门内容排行
- **URL**: `/admin/statistics/hot-content`
- **Method**: GET
- **认证**: 需要（管理员）
- **查询参数**: type (blog/question), limit (默认10)

#### 71. 获取标签列表（管理）
- **URL**: `/admin/tags`
- **Method**: GET
- **认证**: 需要（管理员）

#### 72. 创建标签
- **URL**: `/admin/tags`
- **Method**: POST
- **认证**: 需要（管理员）
- **请求体**:
```json
{
  "name": "string"
}
```

#### 73. 更新标签
- **URL**: `/admin/tags/{tag_id}`
- **Method**: PUT
- **认证**: 需要（管理员）

#### 74. 合并标签
- **URL**: `/admin/tags/{source_tag_id}/merge`
- **Method**: POST
- **认证**: 需要（管理员）
- **请求体**:
```json
{
  "target_tag_id": 1
}
```

#### 75. 删除标签
- **URL**: `/admin/tags/{tag_id}`
- **Method**: DELETE
- **认证**: 需要（管理员）

#### 76. 获取系统配置
- **URL**: `/admin/configs`
- **Method**: GET
- **认证**: 需要（管理员）

#### 77. 更新系统配置
- **URL**: `/admin/configs`
- **Method**: PUT
- **认证**: 需要（管理员）
- **请求体**:
```json
{
  "site_name": "string",
  "site_description": "string",
  "contact_email": "string",
  "allow_registration": true,
  "content_review_mode": "auto",
  "max_upload_size": 5242880,
  "allowed_file_types": ["jpg", "png", "gif"]
}
```

#### 78. 获取操作日志
- **URL**: `/admin/logs`
- **Method**: GET
- **认证**: 需要（管理员）
- **查询参数**: page, page_size, operator_id, action_type, date_from, date_to

#### 79. 获取公告列表（管理）
- **URL**: `/admin/announcements`
- **Method**: GET
- **认证**: 需要（管理员）

#### 80. 创建公告
- **URL**: `/admin/announcements`
- **Method**: POST
- **认证**: 需要（管理员）
- **请求体**:
```json
{
  "title": "string",
  "content": "string",
  "type": "notice",
  "start_time": "2024-01-01T00:00:00Z",
  "end_time": "2024-01-31T23:59:59Z"
}
```

#### 81. 更新公告
- **URL**: `/admin/announcements/{announcement_id}`
- **Method**: PUT
- **认证**: 需要（管理员）

#### 82. 发布公告
- **URL**: `/admin/announcements/{announcement_id}/publish`
- **Method**: POST
- **认证**: 需要（管理员）

#### 83. 删除公告
- **URL**: `/admin/announcements/{announcement_id}`
- **Method**: DELETE
- **认证**: 需要（管理员）

#### 84. 获取举报列表（管理）
- **URL**: `/admin/reports`
- **Method**: GET
- **认证**: 需要（管理员）
- **查询参数**: page, page_size, status

#### 85. 获取举报详情
- **URL**: `/admin/reports/{report_id}`
- **Method**: GET
- **认证**: 需要（管理员）

#### 86. 处理举报
- **URL**: `/admin/reports/{report_id}/handle`
- **Method**: POST
- **认证**: 需要（管理员）
- **请求体**:
```json
{
  "action": "delete_content",
  "result": "string"
}
```

## 组件和接口设计

### 前端核心组件

#### 1. 认证组件
- **AuthProvider**: 提供全局认证状态
- **LoginForm**: 登录表单
- **RegisterForm**: 注册表单
- **ProtectedRoute**: 路由守卫

#### 2. 编辑器组件
- **MarkdownEditor**: 基于Vditor的Markdown编辑器
  - 支持实时预览
  - 支持图片上传
  - 集成DOMPurify进行内容清理

#### 3. 内容展示组件
- **BlogCard**: 博客卡片
- **BlogList**: 博客列表
- **QuestionCard**: 问题卡片
- **ColumnCard**: 专栏卡片

#### 4. 交互组件
- **CommentSection**: 评论区
- **CollectButton**: 收藏按钮
- **FollowButton**: 关注按钮
- **ShareButton**: 分享按钮

#### 5. 用户组件
- **UserCard**: 用户卡片
- **UserAvatar**: 用户头像
- **AvatarUpload**: 头像上传组件

### 后端核心模块

#### 1. 认证模块 (apps/users)
- **JWT认证**: 使用PyJWT生成和验证令牌
- **密码加密**: 使用bcrypt进行密码哈希
- **权限控制**: 基于角色的权限控制(RBAC)

**核心类：**
```python
class User(models.Model):
    """用户模型"""
    username = models.CharField(max_length=50, unique=True)
    email = models.EmailField(unique=True)
    password_hash = models.CharField(max_length=255)
    role = models.CharField(max_length=20, default='user')
    # ... 其他字段

class JWTAuthentication:
    """JWT认证类"""
    def authenticate(self, request):
        # 验证JWT令牌
        pass
    
    def generate_token(self, user):
        # 生成JWT令牌
        pass
```

#### 2. 内容清理模块 (apps/common/utils.py)
- **HTML清理**: 使用bleach库清理用户输入的HTML
- **Markdown渲染**: 将Markdown转换为安全的HTML

**核心函数：**
```python
import bleach
from markdown import markdown

def sanitize_html(html_content):
    """清理HTML内容"""
    allowed_tags = ['p', 'br', 'strong', 'em', 'u', 'h1', 'h2', 'h3', 
                    'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'a', 'img', 
                    'code', 'pre', 'blockquote']
    allowed_attrs = {
        'a': ['href', 'title'],
        'img': ['src', 'alt', 'title']
    }
    return bleach.clean(html_content, tags=allowed_tags, 
                       attributes=allowed_attrs, strip=True)

def render_markdown(markdown_content):
    """渲染Markdown并清理"""
    html = markdown(markdown_content)
    return sanitize_html(html)
```

#### 3. 分页模块 (apps/common/pagination.py)
```python
from rest_framework.pagination import PageNumberPagination

class StandardPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100
```

#### 4. 异常处理模块 (apps/common/exceptions.py)
```python
from rest_framework.views import exception_handler
from rest_framework.response import Response

def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)
    
    if response is not None:
        return Response({
            'code': response.status_code,
            'message': str(exc),
            'errors': response.data
        }, status=response.status_code)
    
    return response
```

#### 5. 权限控制模块 (apps/users/permissions.py)
```python
from rest_framework import permissions

class IsOwnerOrReadOnly(permissions.BasePermission):
    """只有所有者可以编辑"""
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.author == request.user

class IsAdminUser(permissions.BasePermission):
    """只有管理员可以访问"""
    def has_permission(self, request, view):
        return request.user and request.user.role == 'admin'
```

## 错误处理

### 错误码设计

| 错误码 | 说明 |
|--------|------|
| 400 | 请求参数错误 |
| 401 | 未认证 |
| 403 | 无权限 |
| 404 | 资源不存在 |
| 409 | 资源冲突（如重复收藏） |
| 422 | 验证失败 |
| 429 | 请求过于频繁 |
| 500 | 服务器内部错误 |

### 错误响应格式

```json
{
  "code": 400,
  "message": "请求参数错误",
  "errors": {
    "username": ["用户名已存在"],
    "email": ["邮箱格式不正确"]
  }
}
```

### 前端错误处理

```javascript
// utils/request.js
import axios from 'axios'
import { ElMessage } from 'element-plus'

const service = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 10000
})

// 响应拦截器
service.interceptors.response.use(
  response => {
    return response.data
  },
  error => {
    const { response } = error
    if (response) {
      const { code, message } = response.data
      
      // 根据错误码处理
      switch (code) {
        case 401:
          // 跳转到登录页
          router.push('/login')
          break
        case 403:
          ElMessage.error('无权限访问')
          break
        case 404:
          ElMessage.error('资源不存在')
          break
        default:
          ElMessage.error(message || '请求失败')
      }
    } else {
      ElMessage.error('网络错误')
    }
    return Promise.reject(error)
  }
)
```

## 测试策略

### 单元测试

**后端单元测试（pytest）：**
- 测试模型方法
- 测试序列化器
- 测试工具函数
- 测试权限类

**前端单元测试（Vitest）：**
- 测试工具函数
- 测试Pinia stores
- 测试组件逻辑

### 集成测试

**后端集成测试：**
- 测试API端点
- 测试认证流程
- 测试数据库操作

**前端集成测试：**
- 测试页面交互
- 测试路由跳转
- 测试API调用

### 端到端测试

使用Playwright或Cypress进行端到端测试：
- 用户注册登录流程
- 创建和发布博客流程
- 评论和互动流程
- 后台管理流程

## 正确性属性

正确性属性（Correctness Properties）是关于系统行为的形式化规范，用于验证系统是否按预期工作。属性是一种特征或行为，应该在系统的所有有效执行中保持为真。属性是人类可读规范和机器可验证正确性保证之间的桥梁。

我们将使用基于属性的测试（Property-Based Testing）来验证这些属性。每个属性都通过生成大量随机输入来测试，确保系统在各种情况下都能正确工作。

### 认证和授权属性

**Property 1: 注册创建用户和令牌**
*对于任何*有效的注册信息（唯一的用户名和邮箱，符合格式的密码），注册操作应该创建新用户并返回有效的认证令牌
**验证需求: Requirements 1.1**

**Property 2: 登录返回有效令牌**
*对于任何*已存在的用户，使用正确的用户名和密码登录应该返回有效的JWT令牌
**验证需求: Requirements 1.2**

**Property 3: 有效令牌授权请求**
*对于任何*需要认证的API请求，携带有效令牌应该被授权，不携带或携带无效令牌应该被拒绝
**验证需求: Requirements 1.3**

**Property 4: 登出使令牌失效**
*对于任何*用户，登出后原令牌应该无法再用于认证请求
**验证需求: Requirements 1.4**

**Property 5: 无效凭证被拒绝**
*对于任何*错误的用户名或密码组合，登录请求应该被拒绝并返回401错误
**验证需求: Requirements 1.5**

**Property 6: 唯一性约束**
*对于任何*已存在的用户名或邮箱，尝试使用相同用户名或邮箱注册应该失败并返回错误
**验证需求: Requirements 1.6**

**Property 7: 新用户默认角色**
*对于任何*通过注册接口创建的用户，其角色应该被设置为'user'
**验证需求: Requirements 1.7**

### 用户信息属性

**Property 8: 用户信息完整性**
*对于任何*用户，查询自己的个人信息应该返回包含用户名、邮箱、个人简介、头像URL和注册日期的完整数据
**验证需求: Requirements 2.1**

**Property 9: 信息更新一致性**
*对于任何*用户和有效的更新数据，更新个人信息后再次查询应该返回更新后的值
**验证需求: Requirements 2.2**

**Property 10: 默认头像分配**
*对于任何*新创建的用户，其avatar_url字段应该包含预定义默认头像集合中的一个URL
**验证需求: Requirements 2.3**

**Property 11: 头像上传更新URL**
*对于任何*有效的图片文件（格式和大小符合要求），上传后用户的avatar_url应该更新为新的URL
**验证需求: Requirements 2.4**

**Property 12: 公开资料隐私性**
*对于任何*用户查看其他用户的公开资料，返回的数据应该不包含邮箱等私密信息
**验证需求: Requirements 2.5**

### 博客内容属性

**Property 13: 新文章草稿状态**
*对于任何*新创建的博客文章，其status字段应该为'draft'
**验证需求: Requirements 3.1**

**Property 14: 发布改变可见性**
*对于任何*草稿状态的文章，发布后status应该变为'published'且出现在公开文章列表中
**验证需求: Requirements 3.2**

**Property 15: 编辑保留历史**
*对于任何*已存在的文章，编辑后updated_at时间戳应该更新，且内容应该反映最新修改
**验证需求: Requirements 3.3**

**Property 16: 删除隐藏文章**
*对于任何*用户自己的文章，删除后status应该变为'deleted'且不出现在公开文章列表中
**验证需求: Requirements 3.4**

**Property 17: 列表分页完整性**
*对于任何*文章列表请求，响应应该包含items数组、total总数、page当前页、page_size每页大小和total_pages总页数
**验证需求: Requirements 3.5**

**Property 18: 浏览增加计数**
*对于任何*文章，每次查看详情应该使view_count增加1
**验证需求: Requirements 3.6**

**Property 19: 公开文章无需认证**
*对于任何*状态为'published'的文章，未认证的请求应该能够成功获取文章内容
**验证需求: Requirements 3.7**

### 安全属性

**Property 20: 密码哈希存储**
*对于任何*用户，数据库中存储的password_hash字段应该是哈希值而非明文密码，且无法反向解密
**验证需求: Requirements 20.1**

**Property 21: SQL注入防护**
*对于任何*包含SQL注入尝试的输入（如`'; DROP TABLE users; --`），系统应该安全处理而不执行恶意SQL
**验证需求: Requirements 20.2**

**Property 22: HTML内容清理（后端）**
*对于任何*包含潜在XSS脚本的HTML内容（如`<script>alert('xss')</script>`），bleach应该清理掉危险标签和属性
**验证需求: Requirements 16.6, 20.3**

**Property 23: HTML内容清理（前端）**
*对于任何*用户生成的HTML内容，DOMPurify应该在渲染前清理掉所有潜在的XSS向量
**验证需求: Requirements 16.7, 20.4**

**Property 24: 速率限制**
*对于任何*API端点，在短时间内（如1分钟）发送超过阈值（如100次）的请求应该被限制并返回429错误
**验证需求: Requirements 20.5**

**Property 25: 错误消息安全性**
*对于任何*导致错误的请求，错误响应中不应该包含密码、令牌、数据库连接字符串等敏感信息
**验证需求: Requirements 20.7**

### 数据一致性属性

**Property 26: 收藏唯一性**
*对于任何*用户和内容，尝试重复收藏同一内容应该失败并返回错误
**验证需求: Requirements 7.5**

**Property 27: 关注自己被拒绝**
*对于任何*用户，尝试关注自己应该被拒绝并返回错误
**验证需求: Requirements 8.5**

**Property 28: 计数器一致性**
*对于任何*文章，其comment_count应该等于该文章实际评论的数量
**验证需求: Requirements 11.2**

**Property 29: 外键完整性**
*对于任何*博客文章，其author_id必须指向一个存在的用户
**验证需求: Requirements 13.4**

### 权限属性

**Property 30: 所有者权限**
*对于任何*博客文章，只有作者本人应该能够编辑或删除该文章
**验证需求: Requirements 3.3, 3.4**

**Property 31: 管理员权限**
*对于任何*管理接口，只有role为'admin'的用户应该能够访问
**验证需求: Requirements 21.2**

**Property 32: 采纳答案权限**
*对于任何*问题的答案，只有问题作者应该能够标记答案为已采纳
**验证需求: Requirements 5.3**

### 业务逻辑属性

**Property 33: 动态生成**
*对于任何*用户发布博客、创建问题或回答问题的操作，系统应该创建对应的动态记录
**验证需求: Requirements 9.1, 9.2, 9.3**

**Property 34: 标签使用计数**
*对于任何*标签，其usage_count应该等于使用该标签的文章和问题的总数
**验证需求: Requirements 26.1**

**Property 35: 专栏文章计数**
*对于任何*专栏，其post_count应该等于该专栏中文章的实际数量
**验证需求: Requirements 4.4, 11.5**

**Property 36: 订阅计数一致性**
*对于任何*专栏，其subscriber_count应该等于订阅该专栏的用户数量
**验证需求: Requirements 4.4, 11.5**

**Property 37: 公告有效期**
*对于任何*公告，当当前时间超过end_time时，该公告不应该出现在有效公告列表中
**验证需求: Requirements 29.5**

**Property 38: 举报状态转换**
*对于任何*举报记录，其状态只能从'pending'转换为'processed'或'ignored'，不能逆向转换
**验证需求: Requirements 30.5**

## 部署方案

### Docker配置

#### 后端Dockerfile

```dockerfile
# backend/Dockerfile
FROM python:3.9-slim

WORKDIR /app

# 安装系统依赖
RUN apt-get update && apt-get install -y \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# 复制依赖文件
COPY requirements/production.txt requirements.txt

# 安装Python依赖
RUN pip install --no-cache-dir -r requirements.txt

# 复制项目文件
COPY . .

# 收集静态文件
RUN python manage.py collectstatic --noinput

# 暴露端口
EXPOSE 8000

# 启动命令
CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "4"]
```

#### 前端Dockerfile

```dockerfile
# web-client/Dockerfile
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

# 生产阶段
FROM nginx:alpine

# 复制构建产物
COPY --from=builder /app/dist /usr/share/nginx/html

# 复制nginx配置
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

#### Docker Compose配置

```yaml
# docker-compose.yml
version: '3.8'

services:
  db:
    image: postgres:14-alpine
    environment:
      POSTGRES_DB: ${DB_NAME}
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    networks:
      - app-network

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    networks:
      - app-network

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    environment:
      - DATABASE_URL=postgresql://${DB_USER}:${DB_PASSWORD}@db:5432/${DB_NAME}
      - REDIS_URL=redis://redis:6379/0
      - SECRET_KEY=${SECRET_KEY}
      - DEBUG=${DEBUG}
    volumes:
      - ./backend:/app
      - media_files:/app/media
    ports:
      - "8000:8000"
    depends_on:
      - db
      - redis
    networks:
      - app-network
    command: >
      sh -c "python manage.py migrate &&
             python manage.py collectstatic --noinput &&
             gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 4"

  web:
    build:
      context: ./web-client
      dockerfile: Dockerfile
    ports:
      - "80:80"
    depends_on:
      - backend
    networks:
      - app-network

  admin:
    build:
      context: ./admin-client
      dockerfile: Dockerfile
    ports:
      - "81:80"
    depends_on:
      - backend
    networks:
      - app-network

volumes:
  postgres_data:
  media_files:

networks:
  app-network:
    driver: bridge
```

### 环境变量配置

#### 后端环境变量 (.env)

```bash
# .env.development
DEBUG=True
SECRET_KEY=your-secret-key-for-development
DATABASE_URL=postgresql://postgres:password@localhost:5432/community_blog_dev
REDIS_URL=redis://localhost:6379/0
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174

# JWT配置
JWT_SECRET_KEY=your-jwt-secret-key
JWT_EXPIRATION_HOURS=24

# 文件上传配置
MAX_UPLOAD_SIZE=5242880
ALLOWED_IMAGE_TYPES=jpg,jpeg,png,gif,webp

# 邮件配置（用于密码重置等）
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-email-password
```

```bash
# .env.production
DEBUG=False
SECRET_KEY=your-production-secret-key
DATABASE_URL=postgresql://user:password@db:5432/community_blog_prod
REDIS_URL=redis://redis:6379/0
ALLOWED_HOSTS=yourdomain.com,www.yourdomain.com
CORS_ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com

JWT_SECRET_KEY=your-production-jwt-secret-key
JWT_EXPIRATION_HOURS=24

MAX_UPLOAD_SIZE=5242880
ALLOWED_IMAGE_TYPES=jpg,jpeg,png,gif,webp

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-email-password
```

#### 前端环境变量 (.env)

```bash
# web-client/.env.development
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_APP_TITLE=社区博客系统
VITE_UPLOAD_MAX_SIZE=5242880
```

```bash
# web-client/.env.production
VITE_API_BASE_URL=https://api.yourdomain.com/api/v1
VITE_APP_TITLE=社区博客系统
VITE_UPLOAD_MAX_SIZE=5242880
```

#### 后台管理端环境变量 (.env)

```bash
# admin-client/.env.development
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_APP_TITLE=后台管理系统
```

```bash
# admin-client/.env.production
VITE_API_BASE_URL=https://api.yourdomain.com/api/v1
VITE_APP_TITLE=后台管理系统
```

#### 小程序环境配置

```javascript
// mini-program/config/config.dev.js
export default {
  apiBaseUrl: 'http://localhost:8000/api/v1',
  appTitle: '社区博客'
}

// mini-program/config/config.prod.js
export default {
  apiBaseUrl: 'https://api.yourdomain.com/api/v1',
  appTitle: '社区博客'
}
```

### 部署流程

#### 1. 开发环境部署

```bash
# 克隆代码
git clone <repository-url>
cd community-blog-system

# 配置环境变量
cp backend/.env.example backend/.env.development
cp web-client/.env.example web-client/.env.development
cp admin-client/.env.example admin-client/.env.development

# 启动服务
docker-compose up -d

# 创建超级管理员
docker-compose exec backend python manage.py createsuperuser

# 访问应用
# Web端: http://localhost
# 后台管理: http://localhost:81
# API文档: http://localhost:8000/api/docs
```

#### 2. 生产环境部署

```bash
# 配置生产环境变量
cp backend/.env.example backend/.env.production
cp web-client/.env.example web-client/.env.production
cp admin-client/.env.example admin-client/.env.production

# 编辑环境变量，设置生产配置
vim backend/.env.production
vim web-client/.env.production
vim admin-client/.env.production

# 使用生产配置启动
docker-compose -f docker-compose.prod.yml up -d

# 数据库迁移
docker-compose exec backend python manage.py migrate

# 创建管理员
docker-compose exec backend python manage.py createsuperuser

# 收集静态文件
docker-compose exec backend python manage.py collectstatic --noinput
```

### 性能优化建议

1. **数据库优化**
   - 为频繁查询的字段添加索引
   - 使用数据库连接池
   - 定期执行VACUUM和ANALYZE

2. **缓存策略**
   - 使用Redis缓存热门文章
   - 缓存用户会话信息
   - 缓存标签列表和统计数据

3. **CDN配置**
   - 将静态资源（图片、CSS、JS）部署到CDN
   - 配置合适的缓存策略

4. **负载均衡**
   - 使用Nginx进行负载均衡
   - 配置多个后端实例

5. **监控和日志**
   - 使用Prometheus + Grafana监控系统指标
   - 使用ELK Stack收集和分析日志
   - 配置告警规则

### 安全加固

1. **HTTPS配置**
   - 使用Let's Encrypt获取SSL证书
   - 配置HTTPS重定向
   - 启用HSTS

2. **防火墙配置**
   - 只开放必要的端口（80, 443）
   - 限制数据库端口访问

3. **定期备份**
   - 配置数据库自动备份
   - 备份媒体文件
   - 测试恢复流程

4. **安全更新**
   - 定期更新依赖包
   - 关注安全漏洞公告
   - 及时打补丁
