# 互动功能快速参考

## 快速开始

### 1. 最简单的方式（使用行为混入）

```javascript
// page.js
const interactionBehavior = require('../../utils/interaction-behavior')

Page({
  behaviors: [interactionBehavior],
  
  data: {
    contentType: 'blog',  // 必需
    contentId: 123        // 必需
  },
  
  onLoad(options) {
    // 初始化互动状态
    this.updateInteractionState({
      isLiked: false,
      isCollected: false,
      likeCount: 100,
      collectCount: 50,
      commentCount: 20
    })
  }
})
```

```xml
<!-- page.wxml -->
<interaction-bar
  content-type="{{contentType}}"
  content-id="{{contentId}}"
  is-liked="{{interactionState.isLiked}}"
  is-collected="{{interactionState.isCollected}}"
  like-count="{{interactionState.likeCount}}"
  collect-count="{{interactionState.collectCount}}"
  comment-count="{{interactionState.commentCount}}"
  bind:like="onLike"
  bind:collect="onCollect"
  bind:comment="onComment"
  bind:needlogin="onNeedLogin"
/>

<comment-list
  id="comment-list"
  content-type="{{contentType}}"
  content-id="{{contentId}}"
  bind:reply="onReply"
  bind:needlogin="onNeedLogin"
  bind:commentcountchange="onCommentCountChange"
/>

<comment-input
  show="{{showCommentInput}}"
  content-type="{{contentType}}"
  content-id="{{contentId}}"
  parent-id="{{replyInfo.commentId}}"
  reply-to="{{replyInfo.username}}"
  bind:success="onCommentSuccess"
  bind:close="onCloseCommentInput"
  bind:cancelreply="onCancelReply"
  bind:needlogin="onNeedLogin"
/>
```

```json
// page.json
{
  "usingComponents": {
    "interaction-bar": "/components/interaction-bar/interaction-bar",
    "comment-list": "/components/comment-list/comment-list",
    "comment-input": "/components/comment-input/comment-input"
  }
}
```

---

## 组件属性速查

### interaction-bar

| 属性 | 类型 | 必需 | 说明 |
|------|------|------|------|
| content-type | String | 是 | 内容类型: 'blog', 'question', 'dynamic' |
| content-id | Number | 是 | 内容ID |
| is-liked | Boolean | 否 | 是否已点赞 |
| is-collected | Boolean | 否 | 是否已收藏 |
| like-count | Number | 否 | 点赞数 |
| collect-count | Number | 否 | 收藏数 |
| comment-count | Number | 否 | 评论数 |

**事件**: `like`, `collect`, `comment`, `needlogin`

---

### comment-list

| 属性 | 类型 | 必需 | 说明 |
|------|------|------|------|
| content-type | String | 是 | 内容类型 |
| content-id | Number | 是 | 内容ID |

**事件**: `reply`, `needlogin`, `commentcountchange`

**方法**: `refresh()` - 刷新评论列表

---

### comment-input

| 属性 | 类型 | 必需 | 说明 |
|------|------|------|------|
| show | Boolean | 是 | 是否显示 |
| content-type | String | 是 | 内容类型 |
| content-id | Number | 是 | 内容ID |
| parent-id | Number | 否 | 父评论ID（回复时） |
| reply-to | String | 否 | 回复的用户名 |

**事件**: `success`, `close`, `cancelreply`, `needlogin`

---

## API速查

```javascript
const { 
  likeContent,      // 点赞内容
  collectContent,   // 收藏内容
  getComments,      // 获取评论
  createComment,    // 创建评论
  likeComment       // 点赞评论
} = require('../../api/interaction')

// 点赞
await likeContent('blog', 123)

// 收藏
await collectContent('blog', 123)

// 获取评论
await getComments('blog', 123, { page: 1, page_size: 20 })

// 发布评论
await createComment({
  content_type: 'blog',
  object_id: 123,
  content: '评论内容'
})

// 回复评论
await createComment({
  content_type: 'blog',
  object_id: 123,
  content: '回复内容',
  parent_id: 456
})
```

---

## 工具函数速查

```javascript
// 互动工具
const { handleLike, handleCollect } = require('../../utils/interaction')

handleLike({
  contentType: 'blog',
  contentId: 123,
  isLiked: false,
  onSuccess: (newIsLiked) => {},
  onError: (errorMsg) => {},
  onNeedLogin: () => {}
})

// 认证工具
const { isLoggedIn, requireAuth } = require('../../utils/auth')

if (!isLoggedIn()) {
  requireAuth('/pages/blog/detail?id=123')
}

// 错误处理
const { safeAsync } = require('../../utils/error-handler')

const result = await safeAsync(
  async () => await someOperation(),
  { errorMessage: '操作失败', showLoading: true }
)
```

---

## 常见问题

### Q: 如何刷新评论列表？

```javascript
// 在页面中调用
this.selectComponent('#comment-list').refresh()
```

### Q: 如何处理未登录？

```javascript
// 方式1: 使用 behavior（自动处理）
behaviors: [interactionBehavior]

// 方式2: 手动处理
onNeedLogin(e) {
  const { action } = e.detail
  wx.showModal({
    title: '需要登录',
    content: '此操作需要登录',
    success: (res) => {
      if (res.confirm) {
        wx.navigateTo({ url: '/pages/auth/login' })
      }
    }
  })
}
```

### Q: 如何更新互动状态？

```javascript
// 使用 behavior
this.updateInteractionState({
  isLiked: true,
  likeCount: 101
})

// 手动更新
this.setData({
  'interactionState.isLiked': true,
  'interactionState.likeCount': 101
})
```

---

## 调试技巧

### 1. 查看互动状态

```javascript
console.log('互动状态:', this.data.interactionState)
```

### 2. 测试登录检查

```javascript
const { isLoggedIn } = require('../../utils/auth')
console.log('是否已登录:', isLoggedIn())
```

### 3. 查看API响应

```javascript
const response = await likeContent('blog', 123)
console.log('API响应:', response)
```

---

## 性能优化建议

1. **使用行为混入** - 减少重复代码
2. **缓存互动状态** - 减少API请求
3. **防抖处理** - 避免重复点击
4. **分页加载** - 评论列表使用分页
5. **乐观更新** - 先更新UI，再调用API

---

## 相关文档

- 📖 [完整实施文档](./INTERACTION_IMPLEMENTATION.md)
- 📋 [功能总结](./INTERACTION_FEATURE_SUMMARY.md)
- 🎨 [所需图标](./assets/ICONS_NEEDED.md)
