# 通用组件使用指南

## UserAvatar - 用户头像组件

统一的用户头像显示组件，自动处理头像URL、错误处理和样式。

### 基础用法

```vue
<!-- 传入用户对象 -->
<UserAvatar :user="user" size="md" />

<!-- 直接传入头像URL -->
<UserAvatar avatar-url="/path/to/avatar.jpg" size="lg" />

<!-- 可点击的头像 -->
<UserAvatar :user="user" clickable @click="goToProfile" />

<!-- 带边框的头像 -->
<UserAvatar :user="user" bordered border-color="blue-200" />
```

### Props

| 属性        | 类型    | 默认值      | 说明                     |
| ----------- | ------- | ----------- | ------------------------ |
| user        | Object  | null        | 用户对象                 |
| avatarUrl   | String  | ''          | 直接传入的头像URL        |
| size        | String  | 'md'        | 尺寸：xs/sm/md/lg/xl/2xl |
| clickable   | Boolean | false       | 是否可点击               |
| bordered    | Boolean | false       | 是否显示边框             |
| borderColor | String  | 'slate-100' | 边框颜色                 |
| customClass | String  | ''          | 自定义类名               |

### 尺寸对照

- xs: 24px (w-6 h-6)
- sm: 32px (w-8 h-8)
- md: 40px (w-10 h-10)
- lg: 48px (w-12 h-12)
- xl: 64px (w-16 h-16)
- 2xl: 96px (w-24 h-24)

---

## UserName - 用户名组件

统一的用户名显示组件，支持昵称、截断、点击等功能。

### 基础用法

```vue
<!-- 显示用户名 -->
<UserName :user="user" />

<!-- 显示昵称 -->
<UserName :user="user" display-type="nickname" />

<!-- 显示昵称和用户名 -->
<UserName :user="user" display-type="both" />

<!-- 限制长度 -->
<UserName :user="user" :max-length="10" />

<!-- 可点击 -->
<UserName :user="user" clickable @click="goToProfile" />

<!-- 自定义样式 -->
<UserName :user="user" size="lg" weight="bold" custom-class="text-blue-600" />
```

### Props

| 属性        | 类型    | 默认值     | 说明                                        |
| ----------- | ------- | ---------- | ------------------------------------------- |
| user        | Object  | null       | 用户对象                                    |
| username    | String  | ''         | 直接传入的用户名                            |
| nickname    | String  | ''         | 直接传入的昵称                              |
| displayType | String  | 'username' | 显示类型：username/nickname/both            |
| maxLength   | Number  | 0          | 最大长度，0表示不截断                       |
| clickable   | Boolean | false      | 是否可点击                                  |
| size        | String  | 'base'     | 字体大小：xs/sm/base/lg/xl                  |
| weight      | String  | 'medium'   | 字体粗细：light/normal/medium/semibold/bold |
| customClass | String  | ''         | 自定义类名                                  |

---

## UserInfo - 用户信息组合组件

组合了头像和用户名的完整用户信息展示组件。

### 基础用法

```vue
<!-- 基础用法 -->
<UserInfo :user="user" />

<!-- 垂直布局 -->
<UserInfo :user="user" layout="vertical" />

<!-- 大尺寸头像 + 粗体用户名 -->
<UserInfo :user="user" avatar-size="lg" name-weight="bold" />

<!-- 可点击 -->
<UserInfo :user="user" clickable @click="goToProfile" />

<!-- 带额外信息 -->
<UserInfo :user="user">
  <template #extra>
    <p class="text-sm text-slate-500">{{ user.bio }}</p>
  </template>
</UserInfo>

<!-- 带操作按钮 -->
<UserInfo :user="user">
  <template #actions>
    <button class="btn-primary">关注</button>
  </template>
</UserInfo>
```

### Props

| 属性            | 类型    | 默认值           | 说明                      |
| --------------- | ------- | ---------------- | ------------------------- |
| user            | Object  | 必填             | 用户对象                  |
| layout          | String  | 'horizontal'     | 布局：horizontal/vertical |
| avatarSize      | String  | 'md'             | 头像尺寸                  |
| avatarBordered  | Boolean | false            | 头像是否显示边框          |
| showName        | Boolean | true             | 是否显示名称              |
| nameDisplayType | String  | 'username'       | 名称显示类型              |
| nameMaxLength   | Number  | 0                | 名称最大长度              |
| nameSize        | String  | 'base'           | 名称字体大小              |
| nameWeight      | String  | 'medium'         | 名称字体粗细              |
| nameClass       | String  | 'text-slate-800' | 名称自定义类名            |
| showExtra       | Boolean | true             | 是否显示额外信息          |
| clickable       | Boolean | false            | 是否可点击                |
| gap             | String  | '3'              | 间距大小                  |
| customClass     | String  | ''               | 自定义容器类名            |

### Slots

- `extra`: 额外信息插槽（如简介、关注数等）
- `actions`: 操作按钮插槽（如关注按钮）

---

## 使用示例

### 博客卡片中的作者信息

```vue
<template>
  <div class="blog-card">
    <h3>{{ blog.title }}</h3>
    <p>{{ blog.summary }}</p>

    <!-- 使用 UserInfo 组件 -->
    <UserInfo
      :user="blog.author"
      avatar-size="sm"
      name-size="sm"
      clickable
      @click="goToAuthorProfile"
    />
  </div>
</template>
```

### 评论列表中的用户信息

```vue
<template>
  <div class="comment-item">
    <UserAvatar :user="comment.author" size="md" />
    <div class="comment-content">
      <UserName :user="comment.author" weight="semibold" clickable @click="goToProfile" />
      <p>{{ comment.content }}</p>
    </div>
  </div>
</template>
```

### 活跃作者列表

```vue
<template>
  <div class="active-authors">
    <UserInfo
      v-for="author in authors"
      :key="author.id"
      :user="author"
      layout="vertical"
      avatar-size="xl"
      name-weight="bold"
      clickable
      @click="goToProfile(author.id)"
    >
      <template #extra>
        <p class="text-sm text-slate-500">{{ author.blog_count }} 篇文章</p>
      </template>
      <template #actions>
        <button class="btn-sm">关注</button>
      </template>
    </UserInfo>
  </div>
</template>
```

---

## 文本工具函数

### truncateText - 截断文本

```javascript
import { truncateText } from '@/utils/text'

// 基础用法
truncateText('这是一段很长的文本', 10) // '这是一段很长的文...'

// 自定义后缀
truncateText('这是一段很长的文本', 10, '…') // '这是一段很长的文…'
```

### truncateTextByWidth - 按字符宽度截断

```javascript
import { truncateTextByWidth } from '@/utils/text'

// 中文算2个字符宽度
truncateTextByWidth('Hello世界', 8) // 'Hello世...'
```

### formatLargeNumber - 格式化大数字

```javascript
import { formatLargeNumber } from '@/utils/text'

formatLargeNumber(1234) // '1.2k'
formatLargeNumber(1234567) // '1.2M'
```

### extractSummary - 提取摘要

```javascript
import { extractSummary } from '@/utils/text'

const html = '<p>这是一段<strong>HTML</strong>内容</p>'
extractSummary(html, 50) // '这是一段HTML内容'
```

---

## 迁移指南

### 替换现有代码

**之前：**

```vue
<img
  :src="user.avatar_url || '/default-avatar.png'"
  class="w-10 h-10 rounded-full"
  :alt="user.username"
/>
<span class="font-medium truncate">{{ user.username }}</span>
```

**之后：**

```vue
<UserInfo :user="user" />
```

或者分开使用：

```vue
<UserAvatar :user="user" size="md" />
<UserName :user="user" weight="medium" />
```

---

## 注意事项

1. **性能优化**：组件内部已处理图片加载失败、默认头像等逻辑
2. **响应式**：所有组件都支持响应式设计
3. **无障碍**：包含适当的 alt 文本和 title 提示
4. **一致性**：全局使用统一组件，确保UI一致性
5. **可扩展**：通过 props 和 slots 支持各种定制需求
