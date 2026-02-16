# 删除问答功能完整指南

## 删除日期
2026-02-05

## 删除原因
根据产品规划，决定移除问答功能，专注于博客、专栏和动态内容。

---

## 删除清单

### 一、后端删除（Django）

#### 1. 删除问答应用
```bash
# 删除整个qa应用目录
rm -rf backend/apps/qa/
```

**目录内容**：
- `backend/apps/qa/models.py` - 问答数据模型
- `backend/apps/qa/views.py` - 问答视图
- `backend/apps/qa/serializers.py` - 问答序列化器
- `backend/apps/qa/urls.py` - 问答路由
- `backend/apps/qa/tests.py` - 问答测试
- `backend/apps/qa/migrations/` - 数据库迁移文件

#### 2. 更新Django配置

**文件**: `backend/config/settings/base.py`

删除INSTALLED_APPS中的：
```python
'apps.qa',
```

#### 3. 更新URL配置

**文件**: `backend/config/urls.py`

删除：
```python
path('api/v1/qa/', include('apps.qa.urls')),
```

#### 4. 数据库迁移

创建迁移以删除qa相关表：
```bash
cd backend
python manage.py makemigrations
python manage.py migrate
```

或手动删除表：
```sql
DROP TABLE IF EXISTS qa_question CASCADE;
DROP TABLE IF EXISTS qa_answer CASCADE;
-- 删除其他相关表
```

---

### 二、小程序端删除（微信小程序）

#### 1. 删除问答页面目录
```bash
rm -rf mini-program/subpages/qa/
```

**目录内容**：
- `mini-program/subpages/qa/list/` - 问答列表页
- `mini-program/subpages/qa/detail/` - 问答详情页
- `mini-program/subpages/qa/publish/` - 发布问答页

#### 2. 删除问答API
```bash
rm -f mini-program/api/qa.js
```

#### 3. 删除问答Model
```bash
rm -f mini-program/models/question.js
```

#### 4. 删除问答组件
```bash
rm -rf mini-program/components/question-card/
```

#### 5. 更新app.json

**文件**: `mini-program/app.json`

删除subpackages中的qa配置：
```json
{
  "root": "subpages/qa",
  "pages": [
    "list/list",
    "detail/detail",
    "publish/publish"
  ]
}
```

#### 6. 更新首页

**文件**: `mini-program/pages/index/index.js`

删除问答相关代码：
```javascript
// 删除
loadLatestQuestions() { ... }
goToQuestionDetail(e) { ... }
```

**文件**: `mini-program/pages/index/index.wxml`

删除问答展示区块

#### 7. 更新发现页

**文件**: `mini-program/pages/discover/discover.wxml`

删除问答分类导航项：
```xml
<navigator url="/subpages/qa/list/list" ...>
  问答
</navigator>
```

**文件**: `mini-program/pages/discover/discover.js`

删除：
```javascript
questionCount: 0,
```

#### 8. 更新搜索功能

**文件**: `mini-program/pages/search/search.js`

删除问答搜索相关代码

#### 9. 更新models/index.js

**文件**: `mini-program/models/index.js`

删除：
```javascript
const Question = require('./question')
module.exports = {
  Question,
  // ...
}
```

---

### 三、Web端删除（Vue3）

#### 1. 删除问答页面目录
```bash
rm -rf web-client/src/views/qa/
```

**目录内容**：
- `web-client/src/views/qa/QuestionList.vue` - 问答列表
- `web-client/src/views/qa/QuestionDetail.vue` - 问答详情
- `web-client/src/views/qa/AskQuestion.vue` - 提问页面

#### 2. 删除问答组件
```bash
rm -f web-client/src/components/qa/QuestionCard.vue
rm -f web-client/src/components/qa/AnswerCard.vue
rm -rf web-client/src/components/qa/
```

#### 3. 删除问答API
```bash
rm -f web-client/src/api/qa.js
```

#### 4. 更新路由配置

**文件**: `web-client/src/router/index.js`

删除问答相关路由：
```javascript
{
  path: '/qa',
  name: 'QuestionList',
  component: () => import('@/views/qa/QuestionList.vue')
},
{
  path: '/qa/:id',
  name: 'QuestionDetail',
  component: () => import('@/views/qa/QuestionDetail.vue')
},
{
  path: '/ask',
  name: 'AskQuestion',
  component: () => import('@/views/qa/AskQuestion.vue')
}
```

#### 5. 更新导航菜单

**文件**: `web-client/src/components/layout/Header.vue`

删除问答导航链接

#### 6. 更新首页

**文件**: `web-client/src/views/Home.vue`

删除问答展示区块和相关逻辑

#### 7. 更新搜索功能

**文件**: `web-client/src/views/search/SearchResult.vue`

删除问答搜索Tab和相关逻辑

#### 8. 更新用户收藏页

**文件**: `web-client/src/views/user/MyCollections.vue`

删除问答收藏Tab：
```vue
<el-tab-pane label="问答" name="question">
  ...
</el-tab-pane>
```

删除相关逻辑：
```javascript
const questionCollections = ref([])
const loadQuestionCollections = async () => { ... }
```

---

### 四、管理后台删除（Vue3）

#### 1. 删除问答管理页面
```bash
rm -rf admin-client/src/views/qa/
```

#### 2. 更新路由配置

**文件**: `admin-client/src/router/index.js`

删除问答管理路由

#### 3. 更新侧边栏菜单

**文件**: `admin-client/src/components/layout/Sidebar.vue`

删除问答管理菜单项

---

### 五、数据库清理

#### 1. 备份数据（可选）
```bash
# 备份问答数据
pg_dump -U postgres -d myblog -t qa_question -t qa_answer > qa_backup.sql
```

#### 2. 删除表
```sql
-- 删除问答相关表
DROP TABLE IF EXISTS qa_answer CASCADE;
DROP TABLE IF EXISTS qa_question CASCADE;
DROP TABLE IF EXISTS qa_question_tags CASCADE;

-- 删除相关索引
DROP INDEX IF EXISTS idx_qa_question_author;
DROP INDEX IF EXISTS idx_qa_question_created_at;
DROP INDEX IF EXISTS idx_qa_answer_question;
```

#### 3. 清理交互数据
```sql
-- 删除问答相关的点赞、收藏、评论记录
DELETE FROM interactions_like WHERE content_type = 'question';
DELETE FROM interactions_collection WHERE content_type = 'question';
DELETE FROM comments_comment WHERE content_type = 'question';
DELETE FROM notifications_notification WHERE target_type = 'question';
```

---

### 六、文档更新

#### 1. 删除问答相关文档
```bash
rm -f QA_AVATAR_FIX_SUMMARY.md
rm -f mini-program/QA_AVATAR_TEST_GUIDE.md
rm -f mini-program/QA_AVATAR_FIX.md
rm -f mini-program/QA_MODULE_IMPLEMENTATION.md
```

#### 2. 更新README
- 删除问答功能说明
- 更新功能列表
- 更新API文档

#### 3. 更新API文档
- 删除问答相关接口文档
- 更新搜索接口说明（移除问答类型）

---

### 七、图标资源清理

```bash
# 删除问答图标
rm -f mini-program/assets/icons/qa.png
rm -f mini-program/assets/icons/question.png
rm -f web-client/public/icons/qa.svg
```

---

## 删除脚本

### 自动删除脚本（谨慎使用）

**文件**: `scripts/remove_qa_feature.sh`

```bash
#!/bin/bash

echo "开始删除问答功能..."

# 后端
echo "删除后端问答应用..."
rm -rf backend/apps/qa/

# 小程序
echo "删除小程序问答功能..."
rm -rf mini-program/subpages/qa/
rm -f mini-program/api/qa.js
rm -f mini-program/models/question.js
rm -rf mini-program/components/question-card/

# Web端
echo "删除Web端问答功能..."
rm -rf web-client/src/views/qa/
rm -rf web-client/src/components/qa/
rm -f web-client/src/api/qa.js

# 管理后台
echo "删除管理后台问答功能..."
rm -rf admin-client/src/views/qa/

# 文档
echo "删除问答相关文档..."
rm -f QA_AVATAR_FIX_SUMMARY.md
rm -f mini-program/QA_AVATAR_TEST_GUIDE.md
rm -f mini-program/QA_AVATAR_FIX.md

# 图标
echo "删除问答图标..."
rm -f mini-program/assets/icons/qa.png
rm -f mini-program/assets/icons/question.png

echo "删除完成！"
echo "请手动完成以下步骤："
echo "1. 更新 backend/config/settings/base.py - 删除 'apps.qa'"
echo "2. 更新 backend/config/urls.py - 删除问答路由"
echo "3. 更新 mini-program/app.json - 删除qa子包配置"
echo "4. 更新 web-client/src/router/index.js - 删除问答路由"
echo "5. 运行数据库迁移: python manage.py makemigrations && python manage.py migrate"
echo "6. 清理数据库中的问答数据"
```

---

## 手动删除步骤（推荐）

### 步骤1：后端删除
1. ✅ 删除 `backend/apps/qa/` 目录
2. ✅ 更新 `backend/config/settings/base.py`
3. ✅ 更新 `backend/config/urls.py`
4. ✅ 运行数据库迁移
5. ✅ 清理数据库数据

### 步骤2：小程序删除
1. ✅ 删除 `mini-program/subpages/qa/` 目录
2. ✅ 删除 `mini-program/api/qa.js`
3. ✅ 删除 `mini-program/models/question.js`
4. ✅ 删除 `mini-program/components/question-card/`
5. ✅ 更新 `mini-program/app.json`
6. ✅ 更新首页、发现页、搜索页
7. ✅ 更新 `mini-program/models/index.js`

### 步骤3：Web端删除
1. ✅ 删除 `web-client/src/views/qa/` 目录
2. ✅ 删除 `web-client/src/components/qa/` 目录
3. ✅ 删除 `web-client/src/api/qa.js`
4. ✅ 更新路由配置
5. ✅ 更新导航菜单
6. ✅ 更新首页
7. ✅ 更新搜索页
8. ✅ 更新用户收藏页

### 步骤4：管理后台删除
1. ✅ 删除 `admin-client/src/views/qa/` 目录
2. ✅ 更新路由配置
3. ✅ 更新侧边栏菜单

### 步骤5：清理资源
1. ✅ 删除问答相关文档
2. ✅ 删除问答图标
3. ✅ 更新README

---

## 验证清单

### 功能验证
- [ ] 后端启动正常，无qa相关错误
- [ ] 小程序编译正常，无qa相关引用错误
- [ ] Web端编译正常，无qa相关引用错误
- [ ] 管理后台编译正常
- [ ] 数据库迁移成功

### 页面验证
- [ ] 首页不显示问答内容
- [ ] 发现页不显示问答分类
- [ ] 搜索页不显示问答Tab
- [ ] 用户收藏页不显示问答Tab
- [ ] 导航菜单不显示问答链接

### 数据验证
- [ ] 问答表已删除
- [ ] 问答相关交互数据已清理
- [ ] 问答相关通知已清理

---

## 注意事项

### ⚠️ 重要提醒

1. **数据备份**
   - 删除前务必备份问答数据
   - 备份数据库完整快照

2. **分支管理**
   - 在新分支上进行删除操作
   - 测试通过后再合并到主分支

3. **渐进式删除**
   - 先删除前端，保留后端API
   - 确认无影响后再删除后端
   - 最后清理数据库

4. **用户通知**
   - 如果有用户数据，需要提前通知
   - 提供数据导出功能

5. **SEO影响**
   - 问答页面的URL需要设置301重定向
   - 更新sitemap.xml

---

## 回滚方案

如果需要恢复问答功能：

1. **恢复代码**
   ```bash
   git checkout <commit-before-deletion>
   ```

2. **恢复数据库**
   ```bash
   psql -U postgres -d myblog < qa_backup.sql
   ```

3. **重新部署**
   - 恢复后端应用
   - 恢复前端页面
   - 运行数据库迁移

---

## 删除后的系统架构

### 保留的核心功能
1. ✅ 博客系统
2. ✅ 专栏系统
3. ✅ 动态系统
4. ✅ 用户系统
5. ✅ 评论系统
6. ✅ 交互系统（点赞、收藏、关注）
7. ✅ 通知系统
8. ✅ 聊天系统

### 简化的内容类型
- `blog` - 博客文章
- `column` - 专栏
- `dynamic` - 动态
- `user` - 用户

---

## 完成时间
预计完成时间：2-3小时

## 执行人
开发团队

## 审核人
产品经理 + 技术负责人
