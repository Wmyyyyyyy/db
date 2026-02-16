# 统一交互系统 - 快速参考

## 导入

```javascript
import { useInteraction } from '@/composables/useInteraction'

const {
  handleLike, // 点赞/取消点赞
  handleCollect, // 收藏/取消收藏
  handleDelete, // 删除
  handleReport, // 举报
  handleFollow, // 关注/取消关注
  handleShare, // 分享
  handleComment, // 评论
  handleSubscribe, // 订阅/取消订阅
} = useInteraction()
```

---

## 常用操作

### 点赞

```javascript
// 基础用法
await handleLike(() => blogApi.likeBlog(blogId))

// 带回调
await handleLike(() => blogApi.likeBlog(blogId), {
  onSuccess: data => {
    blog.value.is_liked = data.liked
    blog.value.like_count = data.like_count
  },
})

// 乐观更新
await handleLike(() => blogApi.likeBlog(blogId), {
  optimisticUpdate: () => {
    blog.value.is_liked = !blog.value.is_liked
    blog.value.like_count += blog.value.is_liked ? 1 : -1
  },
  rollbackUpdate: () => {
    blog.value.is_liked = !blog.value.is_liked
    blog.value.like_count += blog.value.is_liked ? 1 : -1
  },
})
```

### 收藏

```javascript
await handleCollect(() => blogApi.collectBlog(blogId), {
  onSuccess: data => {
    blog.value.is_collected = data.collected
    blog.value.collection_count = data.collection_count
  },
})
```

### 删除

```javascript
// 基础用法（自动显示确认对话框）
await handleDelete(() => blogApi.deleteBlog(blogId))

// 自定义确认消息
await handleDelete(() => blogApi.deleteBlog(blogId), {
  confirmTitle: '删除博客',
  confirmMessage: '确定要删除这篇博客吗？删除后无法恢复',
  successMessage: '博客已删除',
  onSuccess: () => {
    router.push('/blogs')
  },
})
```

### 关注

```javascript
await handleFollow(() => userApi.followUser(userId), {
  onSuccess: data => {
    user.value.is_following = data.following
    user.value.follower_count = data.follower_count
  },
})
```

### 分享

```javascript
await handleShare({
  url: window.location.href,
  title: blog.value.title,
  text: blog.value.summary,
})
```

### 评论

```javascript
await handleComment(
  () =>
    commentApi.createComment({
      content_type: 'blog',
      content_id: blogId,
      content: commentContent.value,
    }),
  {
    onSuccess: data => {
      comments.value.unshift(data)
      commentContent.value = ''
    },
  }
)
```

### 举报

```javascript
await handleReport(
  () =>
    reportApi.reportContent({
      content_type: 'blog',
      content_id: blogId,
      reason: reportReason.value,
    }),
  {
    successMessage: '举报已提交，我们会尽快处理',
    onSuccess: () => {
      showReportDialog.value = false
    },
  }
)
```

---

## 配置选项

### 通用选项

```javascript
{
  // 认证
  requireAuth: true,              // 是否需要登录

  // 确认对话框
  needConfirm: false,             // 是否需要确认
  confirmTitle: '确认操作',        // 确认标题
  confirmMessage: '确定吗？',      // 确认消息
  confirmType: 'warning',         // 确认类型

  // 动画
  withAnimation: false,           // 是否显示动画
  animationDuration: 300,         // 动画时长(ms)

  // 消息提示
  showSuccessMessage: false,      // 是否显示成功消息
  successMessage: '操作成功',      // 成功消息
  showErrorMessage: true,         // 是否显示错误消息
  errorMessage: '操作失败',        // 错误消息

  // 乐观更新
  optimisticUpdate: null,         // 乐观更新函数
  rollbackUpdate: null,           // 回滚函数

  // 回调
  onBefore: null,                 // 执行前回调
  onSuccess: null,                // 成功回调
  onError: null,                  // 失败回调
  onFinally: null,                // 完成回调
}
```

### 默认配置

| 操作            | requireAuth | needConfirm | withAnimation | showSuccessMessage |
| --------------- | ----------- | ----------- | ------------- | ------------------ |
| handleLike      | ✅          | ❌          | ✅            | ❌                 |
| handleCollect   | ✅          | ❌          | ✅            | ❌                 |
| handleDelete    | ✅          | ✅          | ❌            | ✅                 |
| handleReport    | ✅          | ❌          | ❌            | ✅                 |
| handleFollow    | ✅          | ❌          | ❌            | ❌                 |
| handleComment   | ✅          | ❌          | ❌            | ✅                 |
| handleSubscribe | ✅          | ❌          | ❌            | ❌                 |

---

## 返回值

```javascript
{
  success: true/false,    // 操作是否成功
  data: {},              // 响应数据（成功时）
  response: {},          // 完整响应（成功时）
  error: {},             // 错误对象（失败时）
  message: '',           // 错误消息（失败时）
  reason: '',            // 失败原因（失败时）
  cancelled: true/false  // 是否被取消（取消时）
}
```

---

## 常见模式

### 模式1: 简单操作

```javascript
await handleLike(() => blogApi.likeBlog(blogId))
```

### 模式2: 带状态更新

```javascript
await handleLike(() => blogApi.likeBlog(blogId), {
  onSuccess: data => {
    blog.value.is_liked = data.liked
    blog.value.like_count = data.like_count
  },
})
```

### 模式3: 乐观更新

```javascript
await handleLike(() => blogApi.likeBlog(blogId), {
  optimisticUpdate: () => {
    blog.value.is_liked = !blog.value.is_liked
    blog.value.like_count += blog.value.is_liked ? 1 : -1
  },
  rollbackUpdate: () => {
    blog.value.is_liked = !blog.value.is_liked
    blog.value.like_count += blog.value.is_liked ? 1 : -1
  },
})
```

### 模式4: 前置检查

```javascript
await handleDelete(() => blogApi.deleteBlog(blogId), {
  onBefore: async () => {
    if (hasUnsavedChanges.value) {
      const confirmed = await ElMessageBox.confirm('有未保存的更改')
      return confirmed === 'confirm'
    }
    return true
  },
})
```

### 模式5: 自定义错误处理

```javascript
await handleLike(() => blogApi.likeBlog(blogId), {
  onError: error => {
    if (error.code === 429) {
      ElMessage.error('操作过于频繁')
    }
  },
})
```

---

## 组件使用

### InteractionButton

```vue
<InteractionButton
  type="like"
  :is-active="blog.is_liked"
  :count="blog.like_count"
  :is-animating="isAnimating"
  @click="handleLikeClick"
/>
```

**支持的类型：**

- `like` - 点赞
- `collect` - 收藏
- `comment` - 评论
- `share` - 分享
- `view` - 浏览
- `delete` - 删除
- `report` - 举报

---

## 最佳实践

### ✅ 推荐

```javascript
// 1. 使用乐观更新提升体验
await handleLike(() => blogApi.likeBlog(blogId), {
  optimisticUpdate: () => {
    /* 立即更新UI */
  },
  rollbackUpdate: () => {
    /* 失败时回滚 */
  },
})

// 2. 重要操作显示成功消息
await handleDelete(() => blogApi.deleteBlog(blogId), { showSuccessMessage: true })

// 3. 提供清晰的确认消息
await handleDelete(() => blogApi.deleteBlog(blogId), {
  confirmMessage: '确定要删除《' + blog.value.title + '》吗？',
})
```

### ❌ 避免

```javascript
// 1. 不要等待服务器响应才更新UI（除非必要）
await handleLike(() => blogApi.likeBlog(blogId), {
  onSuccess: data => {
    blog.value.is_liked = data.liked // 太慢
  },
})

// 2. 不要在频繁操作中显示成功消息
await handleLike(
  () => blogApi.likeBlog(blogId),
  { showSuccessMessage: true } // 太吵
)

// 3. 不要使用模糊的确认消息
await handleDelete(
  () => blogApi.deleteBlog(blogId),
  { confirmMessage: '确定吗？' } // 不清楚
)
```

---

## 故障排查

### 问题1: 操作没有反应

**检查：**

1. 是否已登录？
2. API调用是否正确？
3. 控制台是否有错误？

### 问题2: 状态不同步

**解决：**
使用乐观更新并在成功回调中使用服务器数据：

```javascript
await handleLike(() => blogApi.likeBlog(blogId), {
  optimisticUpdate: () => {
    /* 立即更新 */
  },
  onSuccess: data => {
    // 使用服务器返回的准确数据
    blog.value.is_liked = data.liked
    blog.value.like_count = data.like_count
  },
})
```

### 问题3: 动画不显示

**检查：**

1. 是否传递了 `isAnimating` 属性？
2. 是否设置了 `withAnimation: true`？

---

## 更多信息

- 📖 [完整使用指南](./UNIFIED_INTERACTION_GUIDE.md)
- 📋 [交互系统总结](./INTERACTION_SYSTEM.md)
- 🔧 [项目开发规范](../.kiro/steering/project-standards.md)
