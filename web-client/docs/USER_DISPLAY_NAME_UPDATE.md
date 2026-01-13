# 用户显示名称优化 - 优先显示昵称

## 更新概述

将用户名显示组件的默认行为从"显示用户名"改为"优先显示昵称，如果没有昵称则显示用户名"。

## 更新时间

2026-01-06

## 修改的组件

### 1. UserName.vue

**修改内容**：

1. **默认 displayType 改为 `nickname`**
   ```javascript
   // 之前
   displayType: {
     type: String,
     default: 'username',
     validator: (value) => ['username', 'nickname', 'both'].includes(value)
   }
   
   // 现在
   displayType: {
     type: String,
     default: 'nickname',
     validator: (value) => ['username', 'nickname', 'both'].includes(value)
   }
   ```

2. **优化 fullName 计算逻辑**
   ```javascript
   // 之前
   const fullName = computed(() => {
     if (props.displayType === 'nickname' && nickname.value) {
       return nickname.value
     }
     if (props.displayType === 'both' && nickname.value) {
       return `${nickname.value} (@${username.value})`
     }
     return username.value
   })
   
   // 现在
   const fullName = computed(() => {
     if (props.displayType === 'username') {
       // 明确要求显示用户名
       return username.value
     }
     
     if (props.displayType === 'both') {
       // 显示昵称+用户名
       if (nickname.value) {
         return `${nickname.value} (@${username.value})`
       }
       return username.value
     }
     
     // 默认 displayType === 'nickname'
     // 优先显示昵称，如果没有昵称则显示用户名
     return nickname.value || username.value
   })
   ```

**行为变化**：

| displayType | 有昵称 | 无昵称 | 之前显示 | 现在显示 |
|------------|--------|--------|----------|----------|
| nickname (默认) | ✅ | ❌ | username | nickname |
| nickname (默认) | ❌ | ✅ | username | username |
| username | ✅ | ✅ | username | username |
| both | ✅ | ❌ | nickname (@username) | nickname (@username) |
| both | ❌ | ✅ | username | username |

### 2. UserInfo.vue

**修改内容**：

```javascript
// 之前
nameDisplayType: {
  type: String,
  default: 'username'
}

// 现在
nameDisplayType: {
  type: String,
  default: 'nickname'
}
```

**影响**：所有使用 `UserInfo` 组件且未明确指定 `nameDisplayType` 的地方，现在会优先显示昵称。

### 3. UserAvatar.vue

**修改内容**：

```javascript
// 之前
const alt = computed(() => {
  if (props.user?.nickname) {
    return props.user.nickname
  }
  return '用户头像'
})

// 现在
const alt = computed(() => {
  if (props.user?.nickname) {
    return props.user.nickname
  }
  if (props.user?.username) {
    return props.user.username
  }
  return '用户头像'
})
```

**影响**：头像的 alt 文本现在也优先使用昵称，如果没有昵称则使用用户名。

## 使用示例

### 默认行为（优先显示昵称）

```vue
<template>
  <!-- 自动优先显示昵称 -->
  <UserName :user="user" />
  
  <!-- 等同于 -->
  <UserName :user="user" display-type="nickname" />
</template>
```

**显示结果**：
- 如果用户有昵称 "小明"，显示：`小明`
- 如果用户没有昵称，用户名是 "xiaoming"，显示：`xiaoming`

### 强制显示用户名

```vue
<template>
  <UserName :user="user" display-type="username" />
</template>
```

**显示结果**：
- 无论是否有昵称，都显示用户名：`xiaoming`

### 同时显示昵称和用户名

```vue
<template>
  <UserName :user="user" display-type="both" />
</template>
```

**显示结果**：
- 如果有昵称：`小明 (@xiaoming)`
- 如果没有昵称：`xiaoming`

### UserInfo 组件

```vue
<template>
  <!-- 默认优先显示昵称 -->
  <UserInfo :user="user" />
  
  <!-- 强制显示用户名 -->
  <UserInfo :user="user" name-display-type="username" />
  
  <!-- 同时显示昵称和用户名 -->
  <UserInfo :user="user" name-display-type="both" />
</template>
```

## 影响范围

### 自动受影响的页面

所有使用以下组件且未明确指定 `displayType` 或 `nameDisplayType` 的地方：

1. **UserName 组件**
   - 博客列表（BlogList.vue, BlogCard.vue）
   - 博客详情（BlogDetail.vue）
   - 问答列表（QuestionList.vue, QuestionCard.vue）
   - 问答详情（QuestionDetail.vue）
   - 评论列表（CommentList.vue, CommentItem.vue）
   - 用户列表（UserList.vue, UserCard.vue）
   - 个人主页（Profile.vue）
   - 等等...

2. **UserInfo 组件**
   - 所有使用该组件的地方

3. **UserAvatar 组件**
   - alt 文本会优先使用昵称

### 不受影响的情况

如果代码中明确指定了 `display-type="username"`，则不受影响，仍然显示用户名。

## 数据库字段

确保用户模型包含以下字段：

```python
# backend/apps/users/models.py
class User(AbstractBaseUser):
    username = models.CharField(max_length=50, unique=True)  # 用户名（必需）
    nickname = models.CharField(max_length=50, blank=True, null=True)  # 昵称（可选）
    # ... 其他字段
```

## API 响应格式

确保 API 返回的用户对象包含这两个字段：

```json
{
  "id": 1,
  "username": "xiaoming",
  "nickname": "小明",
  "avatar": "/media/avatars/1.jpg",
  // ... 其他字段
}
```

## 测试建议

### 测试场景

1. **有昵称的用户**
   - 创建用户时设置昵称
   - 验证各处显示的是昵称而不是用户名

2. **没有昵称的用户**
   - 创建用户时不设置昵称（或设置为空）
   - 验证各处显示的是用户名

3. **强制显示用户名**
   - 在需要显示用户名的地方（如管理后台），使用 `display-type="username"`
   - 验证显示的是用户名

### 测试步骤

```bash
# 1. 创建测试用户
# 用户A：有昵称
username: testuser1
nickname: 测试用户一

# 用户B：无昵称
username: testuser2
nickname: (空)

# 2. 测试各个页面
- 博客列表：作者名称
- 博客详情：作者名称、评论者名称
- 问答列表：提问者名称
- 问答详情：提问者名称、回答者名称
- 用户列表：用户名称
- 个人主页：用户名称

# 3. 验证结果
- 用户A 应该显示 "测试用户一"
- 用户B 应该显示 "testuser2"
```

## 迁移指南

### 如果需要保持旧行为（显示用户名）

在组件中明确指定：

```vue
<!-- 单个组件 -->
<UserName :user="user" display-type="username" />

<!-- UserInfo 组件 -->
<UserInfo :user="user" name-display-type="username" />
```

### 如果需要新行为（优先昵称）

不需要修改，默认就是新行为。

## 优点

1. **更友好的用户体验**：显示昵称比显示用户名更人性化
2. **符合社交平台习惯**：大多数社交平台都优先显示昵称
3. **向后兼容**：如果用户没有设置昵称，仍然显示用户名
4. **灵活性**：可以通过 props 控制显示行为

## 注意事项

1. **唯一性**：用户名是唯一的，昵称可能重复
2. **搜索和提及**：在需要精确识别用户的场景（如@提及），应该使用用户名
3. **管理后台**：管理后台可能需要显示用户名以便精确识别，可以使用 `display-type="username"` 或 `display-type="both"`
4. **URL和路由**：用户个人主页的URL应该使用用户名（唯一），而不是昵称

## 相关文件

- `web-client/src/components/common/UserName.vue`
- `web-client/src/components/common/UserInfo.vue`
- `web-client/src/components/common/UserAvatar.vue`
- `web-client/src/utils/text.js`

## 总结

这次更新将用户显示名称的默认行为改为"优先显示昵称"，使得用户界面更加友好和人性化。同时保持了灵活性，允许在需要的地方强制显示用户名。
