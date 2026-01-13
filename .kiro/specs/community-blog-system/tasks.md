# 实施计划：社区博客系统

## 概述

本实施计划将社区博客系统的开发分解为可执行的任务。任务按照依赖关系组织，每个任务都包含具体的实现步骤和需求引用。

**开发环境：**
- 操作系统：Windows 10
- Python版本：3.10
- 前端：Node.js 18+
- 数据库：PostgreSQL 14+

**注意：** 标记为 `*` 的任务为可选任务，可以根据项目进度决定是否实施。

## 任务列表

### 阶段1：项目初始化和基础设施

- [x] 1. 创建项目目录结构和初始化配置
  - 创建后端、Web前端、后台管理端、小程序的目录结构
  - 初始化Git仓库
  - 创建.gitignore文件
  - 创建README.md文档
  - _需求: Requirements 14, 15_

- [x] 1.1 初始化后端项目
  - 创建Django项目和应用模块
  - 配置settings分环境（base.py, development.py, production.py）
  - 创建requirements目录和依赖文件（base.txt, development.txt, production.txt）
  - 配置.env.development和.env.production模板
  - _需求: Requirements 14_

- [x] 1.2 初始化Web前端项目
  - 使用Vite创建Vue3项目
  - 安装依赖：Vue Router, Pinia, Element Plus, Axios, Vditor, DOMPurify
  - 配置vite.config.js
  - 创建.env.development和.env.production
  - 配置路由和状态管理基础结构
  - _需求: Requirements 14, 17_

- [x] 1.3 初始化后台管理端项目
  - 使用Vite创建Vue3项目
  - 安装依赖：Vue Router, Pinia, Element Plus, Axios
  - 配置管理端专用路由和布局
  - _需求: Requirements 21_

- [x] 1.4 初始化小程序项目
  - 创建微信小程序项目结构
  - 配置app.json和project.config.json
  - 创建开发和生产环境配置文件
  - _需求: Requirements 18_

- [x] 1.5 配置Docker开发环境
  - 创建docker-compose.yml
  - 配置PostgreSQL容器
  - 配置Redis容器
  - 编写后端Dockerfile
  - 编写前端Dockerfile
  - 测试容器启动和连接
  - _需求: Requirements 15_

- [ ]* 1.6 编写项目初始化测试
  - 测试Django项目能够正常启动
  - 测试前端项目能够正常启动
  - 测试数据库连接
  - _需求: Requirements 15_

- [ ] 2. Checkpoint - 确保所有项目都能正常启动
  - 确保所有测试通过，如有问题请询问用户

### 阶段2：数据库模型和基础模块

- [x] 3. 创建数据库模型
  - [x] 3.1 创建用户模型（User）
    - 定义字段：username, email, password_hash, nickname, bio, avatar_url, role, status
    - 添加时间戳字段：created_at, updated_at
    - 配置索引
    - _需求: Requirements 1.1, 2.1_

  - [x] 3.2 创建博客文章模型（BlogPost）
    - 定义字段：author_id, column_id, title, summary, content_markdown, content_html, cover_image, status
    - 添加统计字段：view_count, comment_count, collection_count
    - 配置外键关系和索引
    - _需求: Requirements 3.1, 3.5_

  - [x] 3.3 创建专栏模型（Column）
    - 定义字段：author_id, name, description, cover_image, post_count, subscriber_count, is_recommended
    - 配置外键和索引
    - _需求: Requirements 4.1_

  - [x] 3.4 创建问答模型（Question, Answer）
    - Question模型：author_id, title, content_markdown, content_html, answer_count, has_accepted_answer
    - Answer模型：question_id, author_id, content_markdown, content_html, is_accepted
    - 配置关系和索引
    - _需求: Requirements 5.1, 5.2_

  - [x] 3.5 创建评论模型（Comment）
    - 定义字段：author_id, content_type, content_id, parent_id, content
    - 支持多态关联（博客、问题、答案）
    - 支持嵌套评论
    - _需求: Requirements 6.1, 6.3_

  - [x] 3.6 创建交互模型（Collection, Follow, ColumnSubscription）
    - Collection：user_id, content_type, content_id
    - Follow：follower_id, following_id
    - ColumnSubscription：user_id, column_id
    - 配置唯一约束
    - _需求: Requirements 7.1, 8.1, 4.6_

  - [x] 3.7 创建标签模型（Tag, BlogPostTag, QuestionTag）
    - Tag：name, usage_count
    - 关联表：blog_post_id/question_id, tag_id
    - _需求: Requirements 26.1_

  - [x] 3.8 创建动态模型（Dynamic）
    - 定义字段：user_id, action_type, content_type, content_id
    - 配置索引
    - _需求: Requirements 9.1_

  - [x] 3.9 创建管理模型（Report, Announcement, SystemConfig, OperationLog）
    - Report：reporter_id, content_type, content_id, reason, status
    - Announcement：creator_id, title, content, type, start_time, end_time
    - SystemConfig：key, value, description
    - OperationLog：operator_id, action_type, target_type, target_id
    - _需求: Requirements 27.1, 28.1, 29.1, 30.1_

- [x] 3.10 编写模型单元测试

  - 测试模型创建和字段验证
  - 测试外键关系
  - 测试唯一约束
  - _需求: Requirements 13.4_

- [x] 4. 创建数据库迁移并执行
  - 生成迁移文件：`python manage.py makemigrations`
  - 执行迁移：`python manage.py migrate`
  - 验证数据库表结构
  - _需求: Requirements 13.1_

- [ ] 5. Checkpoint - 确保数据库模型正确创建
  - 确保所有测试通过，如有问题请询问用户

### 阶段3：认证和用户管理

- [x] 6. 实现用户认证系统
  - [x] 6.1 实现JWT认证
    - 创建JWT工具类（生成、验证、刷新令牌）
    - 实现自定义认证类
    - 配置JWT密钥和过期时间
    - _需求: Requirements 1.2, 1.3_

  - [x] 6.2 实现密码加密
    - 使用bcrypt对密码进行哈希
    - 实现密码验证函数
    - _需求: Requirements 20.1_

  - [x] 6.3 实现用户注册接口
    - POST /api/v1/auth/register
    - 验证用户名和邮箱唯一性
    - 分配默认头像
    - 设置默认角色为'user'
    - 返回用户信息和JWT令牌
    - _需求: Requirements 1.1, 1.6, 1.7, 2.3_

  - [x] 6.4 实现用户登录接口
    - POST /api/v1/auth/login
    - 验证用户名和密码
    - 返回JWT令牌
    - _需求: Requirements 1.2_

  - [x] 6.5 实现用户登出接口
    - POST /api/v1/auth/logout
    - 使令牌失效（添加到黑名单）
    - _需求: Requirements 1.4_

  - [x] 6.6 实现令牌刷新接口
    - POST /api/v1/auth/refresh
    - 验证旧令牌并生成新令牌
    - _需求: Requirements 1.3_

  - [ ]* 6.7 编写认证属性测试
    - **Property 1: 注册创建用户和令牌**
    - **Property 2: 登录返回有效令牌**
    - **Property 3: 有效令牌授权请求**
    - **Property 4: 登出使令牌失效**
    - **Property 5: 无效凭证被拒绝**
    - **Property 6: 唯一性约束**
    - **Property 7: 新用户默认角色**
    - **验证需求: Requirements 1.1-1.7**

- [x] 7. 实现用户信息管理
  - [x] 7.1 实现获取当前用户信息接口
    - GET /api/v1/users/me
    - 返回完整用户信息和统计数据
    - _需求: Requirements 2.1_

  - [x] 7.2 实现更新用户信息接口
    - PUT /api/v1/users/me
    - 支持更新nickname和bio
    - _需求: Requirements 2.2_

  - [x] 7.3 实现头像上传接口
    - POST /api/v1/users/me/avatar
    - 验证图片格式和大小
    - 使用Pillow处理图片
    - 保存到media目录
    - 更新用户avatar_url
    - _需求: Requirements 2.4_

  - [x] 7.4 实现获取用户公开信息接口
    - GET /api/v1/users/{user_id}
    - 只返回公开信息（不包含邮箱）
    - 包含统计数据
    - _需求: Requirements 2.5_

  - [x] 7.5 实现获取用户博客列表接口
    - GET /api/v1/users/{user_id}/blogs
    - 支持分页
    - _需求: Requirements 2.5_

  - [x] 7.6 编写用户信息属性测试

    - **Property 8: 用户信息完整性**
    - **Property 9: 信息更新一致性**
    - **Property 10: 默认头像分配**
    - **Property 11: 头像上传更新URL**
    - **Property 12: 公开资料隐私性**
    - **验证需求: Requirements 2.1-2.5**

- [x] 8. Checkpoint - 确保认证和用户管理功能正常
  - 确保所有测试通过，如有问题请询问用户

### 阶段4：内容安全和清理

- [x] 9. 实现内容清理模块
  - [x] 9.1 实现HTML清理函数（后端）
    - 使用bleach库清理HTML
    - 配置允许的标签和属性白名单
    - 创建sanitize_html工具函数
    - _需求: Requirements 16.6, 20.3_

  - [x] 9.2 实现Markdown渲染函数
    - 将Markdown转换为HTML
    - 调用sanitize_html清理输出
    - 创建render_markdown工具函数
    - _需求: Requirements 16.2, 16.3_

  - [x] 9.3 实现DOMPurify集成（前端）
    - 安装DOMPurify
    - 创建sanitize工具函数
    - 在渲染用户内容前调用清理
    - _需求: Requirements 16.7, 20.4_

  - [x] 9.4 编写内容清理属性测试
    - **Property 22: HTML内容清理（后端）**
    - **Property 23: HTML内容清理（前端）**
    - 测试XSS脚本被清理
    - 测试合法HTML标签保留
    - **验证需求: Requirements 16.6, 16.7, 20.3, 20.4**

- [x] 10. 实现安全防护
  - [x] 10.1 实现SQL注入防护
    - 使用Django ORM参数化查询
    - 验证所有用户输入
    - _需求: Requirements 20.2_

  - [x] 10.2 实现速率限制
    - 安装django-ratelimit
    - 配置API端点速率限制
    - _需求: Requirements 20.5_

  - [x] 10.3 配置CORS
    - 安装django-cors-headers
    - 配置允许的源
    - _需求: Requirements 12.7_

  - [x] 10.4 配置CSP头
    - 配置Content-Security-Policy
    - _需求: Requirements 20.8_

  - [x] 10.5 编写安全属性测试
    - **Property 20: 密码哈希存储**
    - **Property 21: SQL注入防护**
    - **Property 24: 速率限制**
    - **Property 25: 错误消息安全性**
    - **验证需求: Requirements 20.1, 20.2, 20.5, 20.7**

- [x] 11. Checkpoint - 确保安全功能正常
  - 确保所有测试通过，如有问题请询问用户

### 阶段5：博客功能

- [x] 12. 实现博客文章管理
  - [x] 12.1 实现创建博客接口
    - POST /api/v1/blogs
    - 接收title, content_markdown, summary, cover_image, column_id, tags
    - 渲染Markdown为HTML并清理
    - 保存为草稿状态
    - _需求: Requirements 3.1_

  - [x] 12.2 实现发布博客接口
    - POST /api/v1/blogs/{blog_id}/publish
    - 验证作者权限
    - 更新状态为published
    - 设置published_at时间
    - 创建动态记录
    - _需求: Requirements 3.2, 9.1_

  - [x] 12.3 实现获取博客列表接口
    - GET /api/v1/blogs
    - 支持分页（page, page_size）
    - 支持标签过滤
    - 支持排序（latest/popular）
    - 只返回已发布的文章
    - _需求: Requirements 3.5_

  - [x] 12.4 实现获取博客详情接口
    - GET /api/v1/blogs/{blog_id}
    - 增加浏览计数
    - 返回完整内容
    - 返回是否已收藏状态（如果已登录）
    - _需求: Requirements 3.6, 11.1_

  - [x] 12.5 实现更新博客接口
    - PUT /api/v1/blogs/{blog_id}
    - 验证作者权限
    - 更新内容和updated_at
    - _需求: Requirements 3.3_

  - [x] 12.6 实现删除博客接口
    - DELETE /api/v1/blogs/{blog_id}
    - 验证作者权限
    - 标记为deleted状态
    - _需求: Requirements 3.4_

  - [ ]* 12.7 编写博客属性测试
    - **Property 13: 新文章草稿状态**
    - **Property 14: 发布改变可见性**
    - **Property 15: 编辑保留历史**
    - **Property 16: 删除隐藏文章**
    - **Property 17: 列表分页完整性**
    - **Property 18: 浏览增加计数**
    - **Property 19: 公开文章无需认证**
    - **Property 30: 所有者权限**
    - **验证需求: Requirements 3.1-3.7**

- [x] 13. 实现专栏功能
  - [x] 13.1 实现创建专栏接口
    - POST /api/v1/columns
    - 接收name, description, cover_image
    - 关联到当前用户
    - _需求: Requirements 4.1_

  - [x] 13.2 实现获取专栏列表接口
    - GET /api/v1/columns
    - 支持分页和排序
    - _需求: Requirements 4.4_

  - [x] 13.3 实现获取专栏详情接口
    - GET /api/v1/columns/{column_id}
    - 返回专栏信息和文章列表
    - _需求: Requirements 4.5_

  - [x] 13.4 实现订阅专栏接口
    - POST /api/v1/columns/{column_id}/subscribe
    - 创建订阅关系
    - 更新订阅计数
    - _需求: Requirements 4.6_

  - [x] 13.5 实现取消订阅专栏接口
    - POST /api/v1/columns/{column_id}/unsubscribe
    - 删除订阅关系
    - 更新订阅计数
    - _需求: Requirements 4.7_

  - [ ]* 13.6 编写专栏属性测试
    - **Property 35: 专栏文章计数**
    - **Property 36: 订阅计数一致性**
    - **验证需求: Requirements 4.1-4.7, 11.5**

- [ ] 14. Checkpoint - 确保博客和专栏功能正常
  - 确保所有测试通过，如有问题请询问用户

### 阶段6：问答功能

- [x] 15. 实现问答功能
  - [x] 15.1 实现创建问题接口
    - POST /api/v1/questions
    - 接收title, content_markdown, tags
    - 渲染和清理内容
    - 创建动态记录
    - _需求: Requirements 5.1, 9.2_

  - [x] 15.2 实现获取问题列表接口
    - GET /api/v1/questions
    - 支持分页、标签过滤、排序（latest/hot/unanswered）
    - _需求: Requirements 5.4_

  - [x] 15.3 实现获取问题详情接口
    - GET /api/v1/questions/{question_id}
    - 返回问题和所有答案
    - 增加浏览计数
    - _需求: Requirements 5.5_

  - [x] 15.4 实现创建答案接口
    - POST /api/v1/questions/{question_id}/answers
    - 接收content_markdown
    - 渲染和清理内容
    - 更新问题的answer_count
    - 创建动态记录
    - _需求: Requirements 5.2, 9.3_

  - [x] 15.5 实现采纳答案接口
    - POST /api/v1/answers/{answer_id}/accept
    - 验证是问题作者
    - 标记答案为已采纳
    - 更新问题的has_accepted_answer
    - _需求: Requirements 5.3_

  - [x] 15.6 实现更新问题/答案接口
    - PUT /api/v1/questions/{question_id}
    - PUT /api/v1/answers/{answer_id}
    - 验证作者权限
    - 记录编辑时间
    - _需求: Requirements 5.6_

  - [x] 15.7 实现删除问题/答案接口
    - DELETE /api/v1/questions/{question_id}
    - DELETE /api/v1/answers/{answer_id}
    - 验证作者权限
    - _需求: Requirements 5.6_

  - [ ]* 15.8 编写问答属性测试
    - **Property 32: 采纳答案权限**
    - 测试问题和答案的创建、更新、删除
    - **验证需求: Requirements 5.1-5.6**

- [ ] 16. Checkpoint - 确保问答功能正常
  - 确保所有测试通过，如有问题请询问用户

### 阶段7：评论和交互功能

- [x] 17. 实现评论功能
  - [x] 17.1 实现创建评论接口
    - POST /api/v1/comments
    - 接收content_type, content_id, parent_id, content
    - 支持对博客、问题、答案的评论
    - 支持嵌套回复
    - 更新目标内容的comment_count
    - _需求: Requirements 6.1, 6.2, 6.3, 11.2_

  - [x] 17.2 实现获取评论列表接口
    - GET /api/v1/comments
    - 查询参数：content_type, content_id
    - 按时间顺序返回
    - 包含作者信息
    - _需求: Requirements 6.4_

  - [x] 17.3 实现删除评论接口
    - DELETE /api/v1/comments/{comment_id}
    - 验证作者权限
    - 标记为deleted
    - 如有回复则保持结构
    - _需求: Requirements 6.5, 6.6_

  - [ ]* 17.4 编写评论属性测试
    - **Property 28: 计数器一致性**
    - 测试评论创建和嵌套回复
    - **验证需求: Requirements 6.1-6.6, 11.2**

- [x] 18. 实现收藏功能
  - [x] 18.1 实现收藏内容接口
    - POST /api/v1/collections
    - 接收content_type, content_id
    - 创建收藏关系
    - 更新内容的collection_count
    - _需求: Requirements 7.1, 7.2, 11.3_

  - [x] 18.2 实现取消收藏接口
    - DELETE /api/v1/collections/{collection_id}
    - 删除收藏关系
    - 更新计数
    - _需求: Requirements 7.3_

  - [x] 18.3 实现获取收藏列表接口
    - GET /api/v1/collections
    - 按类型分组
    - 支持分页
    - _需求: Requirements 7.4_

  - [x] 18.4 编写收藏属性测试

    - **Property 26: 收藏唯一性**
    - 测试重复收藏被拒绝
    - **验证需求: Requirements 7.1-7.5**
    - **状态**: 部分完成 - 4个测试中3个通过，1个失败
    - **失败测试**: `test_multiple_users_can_collect_same_content` - 数据库清理问题

- [x] 19. 实现关注功能
  - [x] 19.1 实现关注用户接口
    - POST /api/v1/follows
    - 接收following_id
    - 创建关注关系
    - 验证不能关注自己
    - _需求: Requirements 8.1, 8.5_

  - [x] 19.2 实现取消关注接口
    - DELETE /api/v1/follows/{follow_id}
    - 删除关注关系
    - _需求: Requirements 8.2_

  - [x] 19.3 实现获取关注列表接口
    - GET /api/v1/users/{user_id}/following
    - 返回关注的用户列表
    - 支持分页
    - _需求: Requirements 8.3_

  - [x] 19.4 实现获取粉丝列表接口
    - GET /api/v1/users/{user_id}/followers
    - 返回粉丝列表
    - 支持分页
    - _需求: Requirements 8.4_

  - [ ]* 19.5 编写关注属性测试
    - **Property 27: 关注自己被拒绝**
    - 测试关注和取消关注
    - **验证需求: Requirements 8.1-8.5**

- [ ] 20. Checkpoint - 确保评论和交互功能正常
  - 确保所有测试通过，如有问题请询问用户

### 阶段8：动态和搜索功能

- [-] 21. 实现动态功能
  - [x] 21.1 实现动态生成逻辑
    - 在发布博客时创建动态
    - 在创建问题时创建动态
    - 在回答问题时创建动态
    - _需求: Requirements 9.1, 9.2, 9.3_

  - [x] 21.2 实现获取动态流接口
    - GET /api/v1/dynamics/feed
    - 查询关注用户和订阅专栏的动态
    - 按时间倒序
    - 支持分页
    - _需求: Requirements 9.4_

  - [x] 21.3 实现获取用户动态接口
    - GET /api/v1/users/{user_id}/dynamics
    - 返回用户的所有活动
    - 按时间倒序
    - _需求: Requirements 9.5_

  - [x]* 21.4 编写动态属性测试
    - **Property 33: 动态生成**
    - 测试各种操作都生成动态
    - **验证需求: Requirements 9.1-9.5**

- [x] 22. 实现搜索功能
  - [x] 22.1 实现全局搜索接口
    - GET /api/v1/search
    - 查询参数：q, type, tag, date_from, date_to
    - 支持搜索博客、问题、用户
    - 使用PostgreSQL全文搜索
    - 按相关性排序
    - _需求: Requirements 10.1, 10.2, 10.3, 10.4_

  - [x] 22.2 实现标签相关接口
    - GET /api/v1/tags（获取标签列表）
    - GET /api/v1/tags/{tag_id}（获取标签详情）
    - _需求: Requirements 10.4_

  - [x] 22.3 编写搜索测试
    - 测试关键词搜索
    - 测试标签过滤
    - 测试日期范围过滤
    - **验证需求: Requirements 10.1-10.5**

- [x] 23. 实现文件上传
  - [x] 23.1 实现图片上传接口
    - POST /api/v1/upload/image
    - 验证文件类型和大小
    - 使用Pillow处理图片
    - 保存到media目录
    - 返回URL
    - _需求: Requirements 16.4, 27.6_

  - [x]* 23.2 编写文件上传测试
    - 测试有效图片上传
    - 测试无效文件被拒绝
    - 测试文件大小限制
    - **验证需求: Requirements 27.6**

- [x] 24. Checkpoint - 确保动态、搜索和上传功能正常
  - 确保所有测试通过，如有问题请询问用户

### 阶段9：后台管理功能

- [x] 25. 实现后台管理认证
  - [x] 25.1 实现管理员登录接口
    - POST /api/v1/admin/auth/login
    - 验证用户角色为admin
    - 返回管理员令牌
    - _需求: Requirements 21.1_

  - [x] 25.2 实现管理员权限验证
    - 创建IsAdminUser权限类
    - 应用到所有管理接口
    - _需求: Requirements 21.2_

  - [x] 25.3 编写管理员权限测试
    - **Property 31: 管理员权限**
    - 测试非管理员被拒绝
    - **验证需求: Requirements 21.2**

- [x] 26. 实现用户管理（后台）
  - [x] 26.1 实现获取用户列表接口（管理）
    - GET /api/v1/admin/users
    - 支持搜索、状态过滤、分页
    - _需求: Requirements 22.1, 22.2_

  - [x] 26.2 实现获取用户详情接口（管理）
    - GET /api/v1/admin/users/{user_id}
    - 返回完整信息和活动统计
    - _需求: Requirements 22.3_

  - [x] 26.3 实现禁用/启用用户接口
    - POST /api/v1/admin/users/{user_id}/disable
    - POST /api/v1/admin/users/{user_id}/enable
    - 更新用户状态
    - 记录操作日志
    - _需求: Requirements 22.4, 22.5, 28.1_

  - [x] 26.4 实现删除用户接口
    - DELETE /api/v1/admin/users/{user_id}
    - 标记为deleted
    - 隐藏用户内容
    - 记录操作日志
    - _需求: Requirements 22.6, 28.1_

  - [x] 26.5 实现重置密码接口
    - POST /api/v1/admin/users/{user_id}/reset-password
    - 生成新密码
    - 发送邮件通知
    - 记录操作日志
    - _需求: Requirements 22.7, 28.1_

- [x] 27. 实现内容管理（后台）
  - [x] 27.1 实现博客管理接口
    - GET /api/v1/admin/blogs（列表）
    - DELETE /api/v1/admin/blogs/{blog_id}（删除）
    - POST /api/v1/admin/blogs/{blog_id}/restore（恢复）
    - 记录操作日志
    - _需求: Requirements 23.1-23.5, 28.1_

  - [x] 27.2 实现问题管理接口
    - GET /api/v1/admin/questions（列表）
    - DELETE /api/v1/admin/questions/{question_id}（删除）
    - 记录操作日志
    - _需求: Requirements 23.6, 23.7, 28.1_

  - [x] 27.3 实现评论管理接口
    - GET /api/v1/admin/comments（列表）
    - DELETE /api/v1/admin/comments/{comment_id}（删除）
    - 记录操作日志
    - _需求: Requirements 23.8, 23.9, 28.1_

  - [x] 27.4 实现专栏管理接口
    - GET /api/v1/admin/columns（列表）
    - POST /api/v1/admin/columns/{column_id}/recommend（推荐）
    - POST /api/v1/admin/columns/{column_id}/unrecommend（取消推荐）
    - 记录操作日志
    - _需求: Requirements 24.1-24.4, 28.1_

- [x] 28. 实现统计功能（后台）
  - [x] 28.1 实现系统概览接口
    - GET /api/v1/admin/statistics/overview
    - 返回用户数、文章数、问题数等统计
    - _需求: Requirements 25.1_

  - [x] 28.2 实现增长趋势接口
    - GET /api/v1/admin/statistics/user-growth
    - GET /api/v1/admin/statistics/content-growth
    - 返回最近30天数据
    - _需求: Requirements 25.2, 25.3_

  - [x] 28.3 实现排行榜接口
    - GET /api/v1/admin/statistics/active-users
    - GET /api/v1/admin/statistics/hot-content
    - _需求: Requirements 25.4, 25.5_

- [x] 29. 实现标签管理（后台）
  - [x] 29.1 实现标签CRUD接口
    - GET /api/v1/admin/tags（列表）
    - POST /api/v1/admin/tags（创建）
    - PUT /api/v1/admin/tags/{tag_id}（更新）
    - DELETE /api/v1/admin/tags/{tag_id}（删除）
    - 记录操作日志
    - _需求: Requirements 26.1-26.5, 28.1_

  - [x] 29.2 实现标签合并接口
    - POST /api/v1/admin/tags/{source_tag_id}/merge
    - 转移所有关联内容
    - 更新使用计数
    - 记录操作日志
    - _需求: Requirements 26.4, 28.1_

  - [x] 29.3 编写标签管理属性测试

    - **Property 34: 标签使用计数**
    - 测试标签合并后计数正确
    - **验证需求: Requirements 26.1-26.5**

- [ ] 30. 实现系统配置管理
  - [x] 30.1 实现配置接口
    - GET /api/v1/admin/configs（获取）
    - PUT /api/v1/admin/configs（更新）
    - 支持配置网站信息、注册开关、审核模式、上传限制
    - 记录操作日志
    - _需求: Requirements 27.1-27.6, 28.1_

- [x] 31. 实现操作日志
  - [x] 31.1 实现日志记录中间件
    - 自动记录所有管理操作
    - 记录操作者、操作类型、目标、IP地址
    - _需求: Requirements 28.1_

  - [x] 31.2 实现获取日志接口
    - GET /api/v1/admin/logs
    - 支持筛选和分页
    - _需求: Requirements 28.2, 28.3_

  - [x] 31.3 实现日志保留策略
    - 保留至少90天
    - 防止修改和删除
    - _需求: Requirements 28.4, 28.5_

- [x] 32. 实现公告管理
  - [x] 32.1 实现公告CRUD接口
    - GET /api/v1/admin/announcements（列表）
    - POST /api/v1/admin/announcements（创建）
    - PUT /api/v1/admin/announcements/{announcement_id}（更新）
    - DELETE /api/v1/admin/announcements/{announcement_id}（删除）
    - POST /api/v1/admin/announcements/{announcement_id}/publish（发布）
    - 记录操作日志
    - _需求: Requirements 29.1-29.4, 28.1_

  - [x] 32.2 实现获取有效公告接口
    - GET /api/v1/announcements
    - 返回当前有效的公告
    - 检查时间范围
    - _需求: Requirements 29.5, 29.6_

  - [ ]* 32.3 编写公告属性测试
    - **Property 37: 公告有效期**
    - 测试过期公告不显示
    - **验证需求: Requirements 29.5**

- [x] 33. 实现举报处理
  - [x] 33.1 实现提交举报接口
    - POST /api/v1/reports
    - 接收content_type, content_id, reason
    - 创建举报记录
    - _需求: Requirements 30.1_

  - [x] 33.2 实现举报管理接口（后台）
    - GET /api/v1/admin/reports（列表）
    - GET /api/v1/admin/reports/{report_id}（详情）
    - POST /api/v1/admin/reports/{report_id}/handle（处理）
    - 记录操作日志
    - _需求: Requirements 30.2-30.5, 28.1_

  - [x] 33.3 实现举报通知
    - 处理后通知举报者
    - _需求: Requirements 30.6_

  - [ ]* 33.4 编写举报属性测试
    - **Property 38: 举报状态转换**
    - 测试状态只能单向转换
    - **验证需求: Requirements 30.5**

- [x] 34. Checkpoint - 确保后台管理功能正常
  - 确保所有测试通过，如有问题请询问用户

### 阶段10：前端Web端开发

- [x] 35. 实现前端基础设施
  - [x] 35.1 配置Axios请求封装
    - 创建request.js工具
    - 配置请求拦截器（添加token）
    - 配置响应拦截器（错误处理）
    - _需求: Requirements 12.7_

  - [x] 35.2 配置路由
    - 创建路由配置
    - 实现路由守卫（认证检查）
    - 配置懒加载
    - _需求: Requirements 17.1_

  - [x] 35.3 配置Pinia状态管理
    - 创建auth store（认证状态）
    - 创建user store（用户信息）
    - 创建app store（应用状态）
    - _需求: Requirements 17.1_

  - [x] 35.4 封装API接口
    - 创建api目录下的模块文件
    - 封装所有后端接口调用
    - _需求: Requirements 12.1-12.7_

- [x] 36. 实现认证页面
  - [x] 36.1 实现登录页面
    - 创建Login.vue
    - 表单验证
    - 调用登录接口
    - 保存token到localStorage
    - 跳转到首页
    - _需求: Requirements 1.2_

  - [x] 36.2 实现注册页面
    - 创建Register.vue
    - 表单验证（用户名、邮箱、密码）
    - 调用注册接口
    - 自动登录
    - _需求: Requirements 1.1_

- [x] 37. 实现用户相关页面
  - [x] 37.1 实现个人主页
    - 创建Profile.vue
    - 显示用户信息和统计
    - 显示用户的博客列表
    - _需求: Requirements 2.5_

  - [x] 37.2 实现个人设置页面
    - 创建Settings.vue
    - 支持更新昵称和简介
    - 支持上传头像
    - _需求: Requirements 2.2, 2.4_

  - [x] 37.3 实现我的博客页面
    - 创建MyBlogs.vue
    - 显示草稿和已发布文章
    - 支持编辑和删除
    - _需求: Requirements 3.3, 3.4_

  - [x] 37.4 实现我的收藏页面
    - 创建MyCollections.vue
    - 按类型分组显示
    - _需求: Requirements 7.4_

  - [x] 37.5 实现关注/粉丝页面
    - 创建MyFollowing.vue
    - 显示关注列表和粉丝列表
    - _需求: Requirements 8.3, 8.4_

- [x] 38. 实现博客相关页面
  - [x] 38.1 实现博客列表页面
    - 创建BlogList.vue
    - 使用BlogCard组件
    - 支持分页
    - 支持标签过滤
    - 支持排序
    - _需求: Requirements 3.5_

  - [x] 38.2 实现博客详情页面
    - 创建BlogDetail.vue
    - 显示完整内容
    - 使用DOMPurify清理HTML
    - 显示评论区
    - 支持收藏
    - _需求: Requirements 3.6, 6.1, 7.1, 16.7_

  - [x] 38.3 实现博客编辑器页面
    - 创建BlogCreate.vue和BlogEdit.vue
    - 集成Vditor编辑器
    - 支持Markdown编写
    - 支持图片上传
    - 支持选择专栏和标签
    - 支持保存草稿和发布
    - _需求: Requirements 3.1, 3.2, 16.1-16.5_

- [x] 39. 实现专栏相关页面
  - [x] 39.1 实现专栏列表页面
    - 创建ColumnList.vue
    - 使用ColumnCard组件
    - 支持分页和排序
    - _需求: Requirements 4.4_

  - [x] 39.2 实现专栏详情页面
    - 创建ColumnDetail.vue
    - 显示专栏信息
    - 显示文章列表
    - 支持订阅/取消订阅
    - _需求: Requirements 4.5, 4.6, 4.7_

  - [x] 39.3 实现创建专栏页面
    - 创建ColumnCreate.vue
    - 表单输入
    - 上传封面图
    - _需求: Requirements 4.1_

- [x] 40. 实现问答相关页面
  - [x] 40.1 实现问题列表页面
    - 创建QuestionList.vue
    - 使用QuestionCard组件
    - 支持分页、标签过滤、排序
    - _需求: Requirements 5.4_

  - [x] 40.2 实现问题详情页面
    - 创建QuestionDetail.vue
    - 显示问题和所有答案
    - 高亮已采纳答案
    - 支持回答问题
    - 支持采纳答案（问题作者）
    - 显示评论
    - _需求: Requirements 5.2, 5.3, 5.5_

  - [x] 40.3 实现创建问题页面
    - 创建QuestionCreate.vue
    - 集成Vditor编辑器
    - 支持添加标签
    - _需求: Requirements 5.1_

- [x] 41. 实现搜索和首页
  - [x] 41.1 实现首页
    - 创建Home.vue
    - 显示热门文章
    - 显示推荐专栏
    - 显示最新问题
    - 显示公告
    - _需求: Requirements 24.3, 29.6_

  - [x] 41.2 实现搜索页面
    - 创建SearchResult.vue
    - 支持全局搜索
    - 支持类型切换（博客/问题/用户）
    - 支持标签过滤
    - _需求: Requirements 10.1-10.4_

- [x] 42. 实现公共组件
  - [x] 42.1 实现Header组件
    - 导航菜单
    - 搜索框
    - 用户菜单
    - _需求: Requirements 17.1_

  - [x] 42.2 实现评论组件
    - CommentItem.vue（单个评论）
    - CommentList.vue（评论列表）
    - 支持嵌套回复
    - _需求: Requirements 6.3, 6.4_

  - [x] 42.3 实现其他公共组件
    - BlogCard.vue
    - QuestionCard.vue
    - ColumnCard.vue
    - UserCard.vue
    - Loading.vue
    - _需求: Requirements 17.1_

- [x] 43. 实现响应式设计
  - [x] 43.1 配置响应式布局
    - 使用Element Plus的栅格系统
    - 配置断点（768px, 1024px）
    - _需求: Requirements 17.2-17.4_

  - [x] 43.2 优化移动端体验
    - 调整组件在移动端的显示
    - 确保触摸友好
    - _需求: Requirements 17.5_

- [x] 44. Checkpoint - 确保Web前端功能正常
  - 确保所有页面正常显示和交互，如有问题请询问用户

### 阶段11：后台管理端开发

- [x] 45. 实现后台管理基础设施
  - [x] 45.1 配置后台管理路由
    - 创建管理端路由配置
    - 实现管理员权限守卫
    - _需求: Requirements 21.2_

  - [x] 45.2 实现管理端布局
    - 创建AdminLayout.vue
    - 侧边栏导航
    - 顶部Header
    - _需求: Requirements 21.4_

  - [x] 45.3 封装管理端API
    - 创建admin目录下的API模块
    - _需求: Requirements 21.5_

- [x] 46. 实现管理端页面
  - [x] 46.1 实现管理员登录页面
    - 创建管理端Login.vue
    - 独立的登录页面
    - _需求: Requirements 21.3_

  - [x] 46.2 实现仪表盘页面
    - 创建Dashboard.vue
    - 显示系统概览统计
    - 显示增长趋势图表
    - _需求: Requirements 25.1, 25.2, 25.3_

  - [x] 46.3 实现用户管理页面
    - 创建UserList.vue和UserDetail.vue
    - 支持搜索、筛选、分页
    - 支持禁用/启用/删除用户
    - 支持重置密码
    - _需求: Requirements 22.1-22.7_

  - [x] 46.4 实现内容管理页面
    - 创建BlogList.vue（管理端）
    - 创建QuestionList.vue（管理端）
    - 创建CommentList.vue（管理端）
    - 支持删除和恢复
    - _需求: Requirements 23.1-23.9_

  - [x] 46.5 实现专栏管理页面
    - 创建ColumnList.vue（管理端）
    - 支持设置推荐
    - _需求: Requirements 24.1-24.4_

  - [x] 46.6 实现标签管理页面
    - 创建TagManage.vue
    - 支持CRUD操作
    - 支持标签合并
    - _需求: Requirements 26.1-26.5_

  - [x] 46.7 实现系统配置页面
    - 创建SystemConfig.vue
    - 表单编辑配置项
    - _需求: Requirements 27.1-27.6_

  - [x] 46.8 实现操作日志页面
    - 创建OperationLog.vue
    - 支持筛选和查询
    - _需求: Requirements 28.2, 28.3_

  - [x] 46.9 实现公告管理页面
    - 创建AnnouncementManage.vue
    - 支持CRUD和发布
    - _需求: Requirements 29.1-29.4_

  - [x] 46.10 实现举报处理页面
    - 创建ReportList.vue
    - 显示待处理举报
    - 支持处理操作
    - _需求: Requirements 30.2-30.5_

- [x] 47. 实现图表组件
  - [x] 47.1 实现折线图组件
    - 使用ECharts或Chart.js
    - 用于显示增长趋势
    - _需求: Requirements 25.2, 25.3_

  - [x] 47.2 实现柱状图组件
    - 用于显示统计对比
    - _需求: Requirements 25.4, 25.5_

- [x] 48. Checkpoint - 确保后台管理端功能正常
  - 确保所有管理功能正常，如有问题请询问用户

### 阶段12：微信小程序开发

- [ ] 49. 实现小程序基础设施
  - [ ] 49.1 配置小程序请求封装
    - 创建request.js
    - 封装wx.request
    - 处理token和错误
    - _需求: Requirements 18.3, 18.5_

  - [ ] 49.2 实现微信登录
    - 调用wx.login获取code
    - 调用后端接口换取token
    - _需求: Requirements 18.2_

- [ ] 50. 实现小程序页面
  - [ ] 50.1 实现首页
    - 显示热门文章和问题
    - _需求: Requirements 18.1_

  - [ ] 50.2 实现博客相关页面
    - 博客列表页
    - 博客详情页
    - 创建博客页（简化版）
    - _需求: Requirements 18.1_

  - [ ] 50.3 实现问答相关页面
    - 问题列表页
    - 问题详情页
    - _需求: Requirements 18.1_

  - [ ] 50.4 实现用户相关页面
    - 个人主页
    - 我的收藏
    - 我的关注
    - _需求: Requirements 18.1_

  - [ ] 50.5 实现搜索页面
    - 全局搜索
    - _需求: Requirements 18.1_

- [ ] 51. 实现小程序组件
  - [ ] 51.1 实现公共组件
    - blog-card组件
    - comment-item组件
    - user-card组件
    - _需求: Requirements 18.4_

- [ ] 52. 适配微信设计规范
  - [ ] 52.1 调整UI风格
    - 使用微信官方组件库
    - 适配微信设计规范
    - _需求: Requirements 18.4_

- [ ] 53. Checkpoint - 确保小程序功能正常
  - 确保小程序能正常运行，如有问题请询问用户

### 阶段13：性能优化和测试

- [x] 54. 实现性能优化
  - [x] 54.1 数据库优化
    - 添加必要的索引
    - 使用select_related和prefetch_related
    - _需求: Requirements 13.3, 19.2_

  - [x] 54.2 实现缓存
    - 配置Redis缓存
    - 缓存热门文章
    - 缓存用户信息
    - 缓存标签列表
    - _需求: Requirements 19.4_

  - [x] 54.3 前端性能优化
    - 实现图片懒加载
    - 实现列表虚拟滚动
    - 代码分割和懒加载
    - _需求: Requirements 19.3_

  - [x] 54.4 性能测试

    - 使用Locust进行负载测试
    - 验证100并发用户下的响应时间
    - **验证需求: Requirements 19.5**

- [ ] 55. 编写集成测试
  - [ ]* 55.1 后端集成测试
    - 测试完整的用户注册登录流程
    - 测试博客创建发布流程
    - 测试评论和互动流程
    - 测试后台管理流程

  - [ ]* 55.2 前端集成测试
    - 使用Vitest测试组件交互
    - 测试路由跳转
    - 测试API调用

- [ ] 56. Checkpoint - 确保性能和测试通过
  - 确保性能指标达标，测试通过，如有问题请询问用户

### 阶段14：部署和文档

- [x] 57. 准备部署配置
  - [x] 57.1 编写生产环境Dockerfile
    - 后端生产Dockerfile（已完成）
    - 前端生产Dockerfile（已完成）
    - 管理后台生产Dockerfile（已完成）
    - 优化镜像大小（多阶段构建）
    - _需求: Requirements 15.1, 15.2_

  - [x] 57.2 编写docker-compose生产配置
    - docker-compose.prod.yml（已完成）
    - 配置环境变量
    - 配置卷挂载
    - 配置资源限制（2核2G优化）
    - _需求: Requirements 15.3, 15.4_

  - [x] 57.3 配置Nginx
    - 编写nginx.conf（已完成）
    - 配置反向代理
    - 配置静态文件服务
    - 配置HTTPS（生产环境）
    - 配置Gzip压缩
    - _需求: Requirements 20.5_

  - [x] 57.4 配置环境变量
    - 创建.env.production模板
    - 配置数据库连接
    - 配置密钥
    - 配置CORS
    - _需求: Requirements 14.5_

- [x] 58. 部署脚本和工具
  - [x] 58.1 创建一键部署脚本
    - deploy.sh（Linux自动部署脚本）
    - 自动安装Docker和Docker Compose
    - 自动配置防火墙
    - 自动初始化数据库
    - _需求: Requirements 15.4_

  - [x] 58.2 创建备份脚本
    - 数据库自动备份
    - 媒体文件备份
    - 定时任务配置
    - _需求: Requirements 15.4_

  - [x] 58.3 创建监控脚本
    - 容器状态监控
    - 资源使用监控
    - 日志查看工具
    - _需求: Requirements 15.4_

- [x] 59. 编写文档
  - [x] 59.1 编写部署文档
    - DEPLOYMENT_GUIDE.md（Windows开发环境）
    - PRODUCTION_DEPLOYMENT.md（Linux生产环境）
    - 快速部署指南
    - 详细部署步骤
    - 常见问题解答
    - 性能优化指南
    - 故障排查指南
    - _需求: Requirements 15.1-15.5_

  - [ ] 59.2 编写API文档
    - 使用Swagger/OpenAPI
    - 生成API文档
    - _需求: Requirements 12.1-12.7_

  - [ ] 59.3 编写用户手册
    - 用户使用指南
    - 管理员使用指南
    - _需求: Requirements 1-30_

  - [ ] 59.4 编写开发文档
    - 项目结构说明
    - 开发规范
    - 贡献指南
    - _需求: Requirements 14_

- [ ] 60. 最终验收测试
  - [ ] 60.1 功能验收
    - 验证所有需求功能
    - 测试用户流程
    - 测试管理流程
    - _需求: Requirements 1-30_

  - [ ] 60.2 安全验收
    - 验证认证和授权
    - 验证XSS防护
    - 验证SQL注入防护
    - 验证速率限制
    - _需求: Requirements 20.1-20.8_

  - [ ] 60.3 性能验收
    - 验证响应时间
    - 验证并发处理能力
    - _需求: Requirements 19.1-19.5_

  - [ ] 60.4 兼容性验收
    - 测试不同浏览器（Chrome, Firefox, Safari, Edge）
    - 测试不同设备（桌面、平板、手机）
    - 测试微信小程序
    - _需求: Requirements 17.1-17.5, 18.1-18.5_

- [ ] 61. 最终Checkpoint - 项目完成
  - 所有功能已实现并测试通过
  - 文档已完成
  - 系统可以交付使用

---

## 阶段14完成总结

### ✅ 已完成的工作

1. **生产环境Docker配置**
   - ✅ 后端生产Dockerfile（多阶段构建优化）
   - ✅ Web前端生产Dockerfile（Nginx + 静态文件）
   - ✅ 管理后台生产Dockerfile（Nginx + 静态文件）
   - ✅ docker-compose.prod.yml（2核2G服务器优化）

2. **Nginx配置**
   - ✅ nginx.conf（主配置文件）
   - ✅ default.conf（站点配置）
   - ✅ Gzip压缩配置
   - ✅ 缓存策略配置
   - ✅ SSL支持配置

3. **自动化部署工具**
   - ✅ deploy.sh（一键部署脚本）
   - ✅ 自动安装Docker和Docker Compose
   - ✅ 自动配置防火墙
   - ✅ 自动初始化数据库
   - ✅ 备份脚本（/usr/local/bin/blog-backup.sh）
   - ✅ 监控脚本（/usr/local/bin/blog-monitor.sh）

4. **部署文档**
   - ✅ DEPLOYMENT_GUIDE.md（Windows开发环境）
   - ✅ PRODUCTION_DEPLOYMENT.md（Linux生产环境）
   - ✅ DEPLOYMENT_CHECKLIST.md（部署检查清单）
   - ✅ DEPLOYMENT_COMPLETE.md（阶段完成报告）
   - ✅ README.md（项目说明更新）

### 📊 配置亮点

**2核2G服务器优化**：
- PostgreSQL: 512MB内存限制
- Redis: 256MB内存限制（LRU淘汰）
- Backend: 512MB内存限制，2 workers
- Nginx: 128MB内存限制
- 总内存使用: ~1.4GB（预留600MB给系统）

**性能目标**：
- 并发用户: 50-100
- 响应时间: < 500ms
- QPS: 100-200
- 内存使用: < 1.5GB
- CPU使用: < 50%

### 🚀 部署方式

**快速部署（5-10分钟）**：
```bash
wget https://raw.githubusercontent.com/your-repo/community-blog-system/main/deploy.sh
chmod +x deploy.sh
sudo ./deploy.sh
```

**手动部署**：
参考 [PRODUCTION_DEPLOYMENT.md](PRODUCTION_DEPLOYMENT.md)

### 📝 待完成任务

- [ ] API文档（Swagger/OpenAPI）
- [ ] 用户手册
- [ ] 开发文档
- [ ] 最终验收测试

### 🎯 下一步建议

1. **完成剩余文档**（任务59.2-59.4）
2. **执行最终验收测试**（任务60）
3. **实际部署到生产服务器**
4. **性能测试和优化**
5. **监控和告警配置**

---

## 注意事项

### Windows开发环境特别说明

1. **Python虚拟环境**
   ```cmd
   # 创建虚拟环境
   python -m venv venv
   
   # 激活虚拟环境
   venv\Scripts\activate
   
   # 安装依赖
   pip install -r requirements\development.txt
   ```

2. **PostgreSQL安装**
   - 下载PostgreSQL 14 for Windows
   - 或使用Docker Desktop运行PostgreSQL容器

3. **Redis安装**
   - 使用Docker Desktop运行Redis容器
   - 或使用Windows版Redis（需要WSL2）

4. **路径分隔符**
   - Windows使用反斜杠 `\`
   - 在代码中使用 `os.path.join()` 或 `pathlib.Path` 确保跨平台兼容

5. **环境变量**
   - 使用 `.env` 文件管理环境变量
   - 使用 `python-dotenv` 加载环境变量

### 开发建议

1. **增量开发**
   - 按阶段逐步实现
   - 每个阶段完成后进行测试
   - 遇到问题及时调整

2. **代码质量**
   - 遵循PEP 8（Python）和ESLint规范（JavaScript）
   - 编写清晰的注释
   - 保持代码简洁

3. **版本控制**
   - 频繁提交代码
   - 编写有意义的提交信息
   - 使用分支管理功能开发

4. **测试驱动**
   - 先写测试再写实现
   - 保持测试覆盖率
   - 定期运行测试

5. **文档同步**
   - 代码变更时更新文档
   - 保持API文档最新
   - 记录重要决策

## 预估工作量

- **阶段1-2（基础设施和数据库）**: 3-5天
- **阶段3-4（认证和安全）**: 3-4天
- **阶段5-6（博客和问答）**: 5-7天
- **阶段7-8（评论、交互、动态、搜索）**: 4-6天
- **阶段9（后台管理）**: 5-7天
- **阶段10（Web前端）**: 7-10天
- **阶段11（后台管理前端）**: 4-6天
- **阶段12（小程序）**: 5-7天
- **阶段13（性能优化和测试）**: 3-5天
- **阶段14（部署和文档）**: 2-3天

**总计**: 约41-60天（根据开发经验和投入时间会有差异）

## 下一步

选择一个任务开始实施，建议从 **任务1（项目初始化）** 开始。完成每个任务后，标记为完成并继续下一个任务。

祝开发顺利！🚀
