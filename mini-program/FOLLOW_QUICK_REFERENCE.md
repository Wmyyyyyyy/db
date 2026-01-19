# 关注功能快速参考

## API调用

### 关注用户
```javascript
const { followUser } = require('../../../api/user')

const response = await followUser(userId)
if (isSuccess(response)) {
  wx.showToast({ title: '关注成功', icon: 'success' })
}
```

### 取消关注
```javascript
const { unfollowUser } = require('../../../api/user')

const response = await unfollowUser(userId)
if (isSuccess(response)) {
  wx.showToast({ title: '已取消关注', icon: 'success' })
}
```

### 获取关注列表
```javascript
const { getFollowingList } = require('../../../api/user')

const response = await getFollowingList(userId, {
  page: 1,
  page_size: 20
})

if (isSuccess(response)) {
  const data = getPaginationData(response)
  const users = data.items
  const total = data.total
}
```

### 获取粉丝列表
```javascript
const { getFollowersList } = require('../../../api/user')

const response = await getFollowersList(userId, {
  page: 1,
  page_size: 20
})

if (isSuccess(response)) {
  const data = getPaginationData(response)
  const users = data.items
  const total = data.total
}
```

---

## 页面导航

### 跳转到关注列表
```javascript
wx.navigateTo({
  url: `/pages/user/following/following?id=${userId}`
})
```

### 跳转到粉丝列表
```javascript
wx.navigateTo({
  url: `/pages/user/followers/followers?id=${userId}`
})
```

### 跳转到用户主页
```javascript
wx.navigateTo({
  url: `/pages/user/profile/profile?id=${userId}`
})
```

---

## UI组件

### 关注按钮
```xml
<button 
  class="follow-btn {{isFollowing ? 'following' : ''}}"
  bindtap="handleFollow"
>
  {{isFollowing ? '已关注' : '关注'}}
</button>
```

### 用户列表项
```xml
<view class="user-item" bindtap="goToProfile" data-id="{{item.id}}">
  <image class="avatar" src="{{item.avatar_url}}" />
  <view class="user-info">
    <view class="username">{{item.nickname || item.username}}</view>
    <view class="bio">{{item.bio}}</view>
  </view>
  <button 
    class="follow-btn {{item.is_following ? 'following' : ''}}"
    data-id="{{item.id}}"
    data-following="{{item.is_following}}"
    catchtap="handleFollow"
  >
    {{item.is_following ? '已关注' : '关注'}}
  </button>
</view>
```

---

## 样式类名

### 按钮样式
- `.follow-btn` - 关注按钮基础样式
- `.follow-btn.following` - 已关注状态样式

### 列表样式
- `.user-list` - 用户列表容器
- `.user-item` - 用户列表项
- `.avatar` - 用户头像
- `.user-info` - 用户信息容器
- `.username` - 用户名
- `.bio` - 个人简介

### 状态样式
- `.loading` - 加载中提示
- `.no-more` - 没有更多提示
- `.empty` - 空状态提示

---

## 常用代码片段

### 关注/取消关注处理
```javascript
async handleFollow(e) {
  if (!isLoggedIn()) {
    wx.navigateTo({ url: '/pages/auth/login/login' })
    return
  }
  
  const userId = e.currentTarget.dataset.id
  const isFollowing = e.currentTarget.dataset.following
  
  try {
    const response = isFollowing 
      ? await unfollowUser(userId)
      : await followUser(userId)
    
    if (isSuccess(response)) {
      // 更新UI状态
      const users = this.data.users.map(user => {
        if (user.id === userId) {
          return { ...user, is_following: !isFollowing }
        }
        return user
      })
      
      this.setData({ users })
      
      wx.showToast({
        title: isFollowing ? '已取消关注' : '关注成功',
        icon: 'success'
      })
    } else {
      wx.showToast({
        title: getErrorMessage(response),
        icon: 'none'
      })
    }
  } catch (error) {
    wx.showToast({ title: '操作失败', icon: 'none' })
  }
}
```

### 分页加载
```javascript
async loadData() {
  if (this.data.loading || !this.data.hasMore) return
  
  this.setData({ loading: true })
  
  try {
    const response = await getFollowingList(this.data.userId, {
      page: this.data.page,
      page_size: this.data.pageSize
    })
    
    if (isSuccess(response)) {
      const paginationData = getPaginationData(response)
      const newUsers = this.data.page === 1 
        ? paginationData.items 
        : [...this.data.users, ...paginationData.items]
      
      this.setData({
        users: newUsers,
        total: paginationData.total,
        hasMore: newUsers.length < paginationData.total
      })
    }
  } finally {
    this.setData({ loading: false })
  }
}
```

### 下拉刷新
```javascript
onPullDownRefresh() {
  this.setData({
    page: 1,
    users: [],
    hasMore: true
  })
  
  this.loadData().then(() => {
    wx.stopPullDownRefresh()
  })
}
```

### 触底加载更多
```javascript
onReachBottom() {
  if (this.data.hasMore && !this.data.loading) {
    this.setData({
      page: this.data.page + 1
    })
    this.loadData()
  }
}
```

---

## 错误处理

### 未登录检查
```javascript
if (!isLoggedIn()) {
  wx.navigateTo({
    url: '/pages/auth/login/login'
  })
  return
}
```

### 网络错误处理
```javascript
try {
  const response = await followUser(userId)
  if (isSuccess(response)) {
    // 成功处理
  } else {
    wx.showToast({
      title: getErrorMessage(response),
      icon: 'none'
    })
  }
} catch (error) {
  wx.showToast({
    title: '操作失败',
    icon: 'none'
  })
}
```

---

## 页面配置

### 关注列表页面配置
```json
{
  "navigationBarTitleText": "关注列表",
  "enablePullDownRefresh": true
}
```

### 粉丝列表页面配置
```json
{
  "navigationBarTitleText": "粉丝列表",
  "enablePullDownRefresh": true
}
```

---

## 相关文档

- [关注功能实施总结](./FOLLOW_FEATURE_IMPLEMENTATION.md)
- [用户模块实施文档](./USER_MODULE_IMPLEMENTATION.md)
- [API响应规范](../.kiro/steering/api-response-specification.md)
