# 迁移每日计划

## 📅 5天迁移计划

---

## 第1天：博客和评论模块

### 🎯 目标
完成博客和评论相关的3个文件

### 📝 任务列表

#### 上午（9:00 - 12:00）

**1. BlogCard.vue** ⏱️ 30分钟
- [ ] 打开文件：`web-client/src/components/blog/BlogCard.vue`
- [ ] 找到第44-52行的作者信息部分
- [ ] 导入 UserInfo 组件
- [ ] 替换为：
  ```vue
  <UserInfo 
    :user="blog.author" 
    avatar-size="sm"
    name-size="sm"
    name-weight="medium"
    name-class="text-slate-700"
    gap="2"
  />
  ```
- [ ] 删除旧的头像错误处理（如有）
- [ ] 测试：博客列表页面
- [ ] 提交：`git commit -m "refactor(blog): 迁移 BlogCard 到 UserInfo 组件"`

**2. BlogDetail.vue** ⏱️ 30分钟
- [ ] 打开文件：`web-client/src/views/blog/BlogDetail.vue`
- [ ] 找到第32-40行的作者信息部分
- [ ] 导入 UserInfo 组件
- [ ] 替换为：
  ```vue
  <UserInfo 
    :user="blog.author" 
    avatar-size="lg"
    avatar-bordered
    name-size="lg"
    name-weight="semibold"
    gap="4"
    clickable
    @click="goToAuthorProfile"
  >
    <template #extra v-if="blog.author?.bio">
      <p class="text-sm text-slate-500">{{ blog.author.bio }}</p>
    </template>
  </UserInfo>
  ```
- [ ] 测试：博客详情页面
- [ ] 提交：`git commit -m "refactor(blog): 迁移 BlogDetail 到 UserInfo 组件"`

**休息** ☕ 15分钟

#### 下午（14:00 - 17:00）

**3. CommentItem.vue** ⏱️ 20分钟
- [ ] 打开文件：`web-client/src/components/comment/CommentItem.vue`
- [ ] 找到第6-9行的头像部分
- [ ] 导入 UserAvatar 组件
- [ ] 替换头像为：
  ```vue
  <UserAvatar :user="comment.author" size="md" />
  ```
- [ ] 找到用户名显示部分，替换为：
  ```vue
  <UserName :user="comment.author" weight="semibold" />
  ```
- [ ] 测试：评论列表
- [ ] 提交：`git commit -m "refactor(comment): 迁移 CommentItem 到用户组件"`

**全面测试** ⏱️ 30分钟
- [ ] 测试博客列表页
- [ ] 测试博客详情页
- [ ] 测试评论功能
- [ ] 检查响应式布局
- [ ] 检查图片加载失败情况

**总结** ⏱️ 15分钟
- [ ] 记录遇到的问题
- [ ] 更新进度清单
- [ ] 推送代码：`git push origin refactor/user-info-components`

---

## 第2天：问答模块

### 🎯 目标
完成问答相关的2个文件

### 📝 任务列表

#### 上午（9:00 - 12:00）

**4. QuestionCard.vue** ⏱️ 30分钟
- [ ] 打开文件：`web-client/src/components/qa/QuestionCard.vue`
- [ ] 找到第30-36行的作者信息部分
- [ ] 导入 UserInfo 组件
- [ ] 替换为：
  ```vue
  <UserInfo 
    :user="question.author" 
    avatar-size="sm"
    name-size="sm"
    name-class="text-slate-600"
    gap="2"
  />
  ```
- [ ] 移除条件渲染 `v-if="question.author?.avatar_url"`
- [ ] 测试：问答列表页
- [ ] 提交：`git commit -m "refactor(qa): 迁移 QuestionCard 到 UserInfo 组件"`

**5. QuestionDetail.vue** ⏱️ 40分钟
- [ ] 打开文件：`web-client/src/views/qa/QuestionDetail.vue`
- [ ] 找到第15-20行的问题作者信息
- [ ] 找到第106-111行的回答作者信息
- [ ] 导入 UserInfo 组件
- [ ] 替换问题作者信息为：
  ```vue
  <UserInfo 
    :user="question.author" 
    avatar-size="sm"
    name-size="sm"
    gap="2"
  />
  ```
- [ ] 替换回答作者信息为：
  ```vue
  <UserInfo 
    :user="answer.author" 
    avatar-size="sm"
    name-size="sm"
    gap="2"
  />
  ```
- [ ] 测试：问答详情页
- [ ] 提交：`git commit -m "refactor(qa): 迁移 QuestionDetail 到 UserInfo 组件"`

**休息** ☕ 15分钟

#### 下午（14:00 - 17:00）

**代码审查和优化** ⏱️ 1小时
- [ ] 审查第1天的代码
- [ ] 审查第2天的代码
- [ ] 检查是否有遗漏的地方
- [ ] 优化代码格式

**全面测试** ⏱️ 1小时
- [ ] 测试问答列表页
- [ ] 测试问答详情页
- [ ] 测试问答创建页
- [ ] 检查响应式布局
- [ ] 检查所有交互功能

**文档更新** ⏱️ 30分钟
- [ ] 更新进度清单
- [ ] 记录遇到的问题和解决方案
- [ ] 推送代码

---

## 第3天：专栏模块

### 🎯 目标
完成专栏相关的2个文件

### 📝 任务列表

#### 上午（9:00 - 12:00）

**6. ColumnCard.vue** ⏱️ 30分钟
- [ ] 打开文件：`web-client/src/components/column/ColumnCard.vue`
- [ ] 找到第60-68行的作者信息部分
- [ ] 导入 UserInfo 组件
- [ ] 替换为：
  ```vue
  <UserInfo 
    :user="column.author" 
    avatar-size="xs"
    avatar-bordered
    border-color="slate-200"
    name-size="sm"
    name-class="text-slate-600"
    gap="2"
  />
  ```
- [ ] 删除 handleAvatarError 函数
- [ ] 测试：专栏列表页
- [ ] 提交：`git commit -m "refactor(column): 迁移 ColumnCard 到 UserInfo 组件"`

**7. ColumnSubscriptionCard.vue** ⏱️ 30分钟
- [ ] 打开文件：`web-client/src/components/column/ColumnSubscriptionCard.vue`
- [ ] 找到第26-34行的作者信息部分
- [ ] 导入 UserInfo 组件
- [ ] 替换为：
  ```vue
  <UserInfo 
    :user="column.author" 
    avatar-size="xs"
    name-size="sm"
    name-class="text-slate-600"
    gap="2"
  />
  ```
- [ ] 测试：我的订阅页面
- [ ] 提交：`git commit -m "refactor(column): 迁移 ColumnSubscriptionCard 到 UserInfo 组件"`

**休息** ☕ 15分钟

#### 下午（14:00 - 17:00）

**全面测试** ⏱️ 1.5小时
- [ ] 测试专栏列表页
- [ ] 测试专栏详情页
- [ ] 测试专栏订阅功能
- [ ] 测试我的订阅页面
- [ ] 检查响应式布局

**代码优化** ⏱️ 1小时
- [ ] 检查前3天的所有代码
- [ ] 统一配置参数
- [ ] 优化代码结构
- [ ] 更新进度清单
- [ ] 推送代码

---

## 第4天：用户和首页模块

### 🎯 目标
完成用户相关的3个文件

### 📝 任务列表

#### 上午（9:00 - 12:00）

**8. UserCard.vue** ⏱️ 40分钟
- [ ] 打开文件：`web-client/src/components/user/UserCard.vue`
- [ ] 找到第15-28行的用户信息部分
- [ ] 导入 UserInfo 组件
- [ ] 替换为：
  ```vue
  <UserInfo 
    :user="user" 
    avatar-size="xl"
    name-size="lg"
    name-weight="semibold"
    name-display-type="both"
    gap="4"
    clickable
    @click="handleClick"
  >
    <template #extra v-if="user.bio">
      <p class="text-sm text-slate-600">{{ user.bio }}</p>
    </template>
    <template #actions v-if="showActions">
      <slot name="actions"></slot>
    </template>
  </UserInfo>
  ```
- [ ] 测试：用户卡片
- [ ] 提交：`git commit -m "refactor(user): 迁移 UserCard 到 UserInfo 组件"`

**9. Home.vue** ⏱️ 30分钟
- [ ] 打开文件：`web-client/src/views/Home.vue`
- [ ] 找到第160-175行的活跃作者部分
- [ ] 导入 UserInfo 组件
- [ ] 替换为：
  ```vue
  <UserInfo
    v-for="user in activeAuthors"
    :key="user.id"
    :user="user"
    avatar-size="md"
    name-weight="medium"
    gap="3"
    clickable
    custom-class="p-3 hover:bg-slate-50 rounded-lg"
    @click="goToUserProfile(user.id)"
  >
    <template #extra>
      <div class="text-sm text-slate-500">
        {{ user.blog_count }} 篇文章
      </div>
    </template>
  </UserInfo>
  ```
- [ ] 测试：首页活跃作者
- [ ] 提交：`git commit -m "refactor(home): 迁移首页活跃作者到 UserInfo 组件"`

**休息** ☕ 15分钟

#### 下午（14:00 - 17:00）

**全面测试** ⏱️ 1.5小时
- [ ] 测试用户卡片
- [ ] 测试首页
- [ ] 测试用户主页
- [ ] 测试关注列表
- [ ] 检查响应式布局

**代码审查** ⏱️ 1小时
- [ ] 审查所有已迁移的文件
- [ ] 检查代码一致性
- [ ] 优化重复代码
- [ ] 更新进度清单
- [ ] 推送代码

---

## 第5天：搜索、导航和设置

### 🎯 目标
完成剩余的3个文件并进行全面测试

### 📝 任务列表

#### 上午（9:00 - 12:00）

**10. SearchResult.vue** ⏱️ 20分钟
- [ ] 打开文件：`web-client/src/views/search/SearchResult.vue`
- [ ] 找到第116行的 el-avatar
- [ ] 导入 UserInfo 组件
- [ ] 替换为：
  ```vue
  <UserInfo 
    :user="user" 
    avatar-size="lg"
    name-size="base"
    clickable
    @click="goToUserProfile(user.id)"
  />
  ```
- [ ] 测试：搜索结果页
- [ ] 提交：`git commit -m "refactor(search): 迁移 SearchResult 到 UserInfo 组件"`

**11. Header.vue** ⏱️ 30分钟
- [ ] 打开文件：`web-client/src/components/common/Header.vue`
- [ ] 找到第101-104行的头像部分
- [ ] 导入 UserAvatar 组件
- [ ] 替换为：
  ```vue
  <UserAvatar 
    :user="user" 
    size="md"
    clickable
  />
  ```
- [ ] 删除 getAvatarUrl 函数
- [ ] 删除 handleImageError 函数
- [ ] 测试：导航栏
- [ ] 提交：`git commit -m "refactor(header): 迁移 Header 到 UserAvatar 组件"`

**12. Settings.vue** ⏱️ 20分钟
- [ ] 打开文件：`web-client/src/views/user/Settings.vue`
- [ ] 找到第27-30行的头像预览
- [ ] 导入 UserAvatar 组件
- [ ] 替换为：
  ```vue
  <UserAvatar 
    :avatar-url="formData.avatar_url" 
    size="2xl"
    bordered
  />
  ```
- [ ] 测试：设置页面
- [ ] 提交：`git commit -m "refactor(settings): 迁移 Settings 到 UserAvatar 组件"`

**休息** ☕ 15分钟

#### 下午（14:00 - 17:00）

**全面测试** ⏱️ 2小时
- [ ] 测试所有页面
- [ ] 测试所有功能
- [ ] 测试响应式布局（移动端/平板/桌面）
- [ ] 测试不同浏览器
- [ ] 测试图片加载失败情况
- [ ] 测试用户名截断
- [ ] 测试点击事件

**代码清理** ⏱️ 1小时
- [ ] 删除所有不再使用的函数
- [ ] 删除所有不再使用的导入
- [ ] 统一代码格式
- [ ] 检查是否有遗漏的地方
- [ ] 最终代码审查

**文档更新** ⏱️ 30分钟
- [ ] 更新 MIGRATION_CHECKLIST.md
- [ ] 更新 MIGRATION_QUICK_REFERENCE.md
- [ ] 记录迁移总结
- [ ] 记录遇到的问题和解决方案
- [ ] 推送所有代码

---

## 📊 每日检查清单

### 每天开始前
- [ ] 拉取最新代码
- [ ] 检查开发环境
- [ ] 阅读今天的任务

### 每天结束时
- [ ] 提交所有代码
- [ ] 推送到远程仓库
- [ ] 更新进度清单
- [ ] 记录问题和心得

---

## 🎯 完成标准

### 每个文件完成后
- ✅ 代码已替换
- ✅ 旧代码已删除
- ✅ 功能测试通过
- ✅ 响应式测试通过
- ✅ Git 已提交

### 全部完成后
- ✅ 12个文件全部迁移
- ✅ 所有测试通过
- ✅ 代码审查通过
- ✅ 文档已更新
- ✅ 代码已合并到主分支

---

## 💡 每日提示

### 第1天
专注于博客模块，这是使用最频繁的部分，确保质量。

### 第2天
问答模块有两处作者信息，注意保持一致性。

### 第3天
专栏模块的头像较小，注意尺寸配置。

### 第4天
用户卡片是最复杂的，需要更多时间测试。

### 第5天
最后冲刺，全面测试确保没有遗漏。

---

**祝你迁移顺利！** 🚀

每完成一天的任务，记得给自己一个奖励！💪
