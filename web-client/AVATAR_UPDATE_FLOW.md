# 头像更新流程说明

## 问题描述
用户在设置页面上传头像后，右上角的头像没有立即更新，仍然显示默认头像。

## 解决方案

### 1. Settings.vue 中的修改
在 `customUpload` 方法中，使用 `authStore.setUser()` 方法来更新用户信息，确保触发响应式更新：

```javascript
// 更新 authStore 中的用户信息（使用 setUser 方法确保响应式更新）
if (authStore.user) {
  authStore.setUser({
    ...authStore.user,
    avatar_url: data.avatar_url
  })
}
```

**关键点**：
- 不要直接修改 `authStore.user.avatar_url`，这样不会触发响应式更新
- 使用 `authStore.setUser()` 方法，它会同时更新 localStorage 和触发响应式更新

### 2. Header.vue 中的实现
Header.vue 已经正确实现，使用了 computed 属性来获取用户信息：

```javascript
const user = computed(() => authStore.user)
```

```vue
<UserAvatar 
  :user="user"
  size="md"
  custom-class="border-2 border-slate-200 hover:border-blue-400 transition-colors duration-200"
/>
```

**关键点**：
- 使用 computed 属性确保响应式
- UserAvatar 组件会自动调用 `getUserAvatarUrl(user)` 来获取正确的头像 URL

### 3. UserAvatar 组件
UserAvatar 组件已经正确实现了头像 URL 的计算逻辑：

```javascript
const avatarUrl = computed(() => {
  if (props.avatarUrl) {
    return props.avatarUrl
  }
  if (props.user) {
    return getUserAvatarUrl(props.user)
  }
  return getDefaultAvatar()
})
```

### 4. 图片工具函数
`getUserAvatarUrl` 函数会正确处理头像 URL：

```javascript
export function getUserAvatarUrl(user) {
  if (!user) {
    return getDefaultAvatar()
  }
  
  // 如果有头像URL，使用头像URL
  if (user.avatar_url) {
    return getImageUrl(user.avatar_url)
  }
  
  // 否则使用用户名首字符作为默认头像
  const firstChar = user.username ? user.username.charAt(0).toUpperCase() : '用'
  return getDefaultAvatar(firstChar)
}
```

## 完整流程

1. 用户在 Settings.vue 上传头像
2. `customUpload` 方法调用 `userApi.uploadAvatar()`
3. 后端返回新的 `avatar_url`
4. 使用 `authStore.setUser()` 更新用户信息（包括 avatar_url）
5. authStore 触发响应式更新
6. Header.vue 中的 `user` computed 属性自动更新
7. UserAvatar 组件接收到新的 user 对象
8. UserAvatar 重新计算 avatarUrl
9. 头像显示更新

## 测试步骤

1. 登录系统
2. 进入设置页面（/settings）
3. 上传新头像
4. 观察右上角头像是否立即更新
5. 刷新页面，确认头像仍然正确显示

## 注意事项

- 确保后端返回的 `avatar_url` 格式正确（如 `/media/avatars/xxx.jpg`）
- 确保 `getImageUrl` 函数正确拼接完整 URL
- 如果头像加载失败，会自动显示默认 SVG 头像
- localStorage 中的用户信息也会同步更新
