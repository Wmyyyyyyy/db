# JSDoc 类型定义使用指南

**版本：** 1.0.0  
**更新日期：** 2026-03-04

## 概述

为了提升代码质量和可维护性，我们在不迁移到 TypeScript 的前提下，使用 JSDoc 提供类型定义和类型检查。

## 目录结构

```
src/
├── types/
│   └── jsdoc-types.js        # 通用类型定义
├── api/
│   └── admin/
│       └── user.js           # 使用类型定义的 API 文件示例
├── composables/
│   └── useListPage.js        # 使用类型定义的组合式函数
└── utils/
    └── listBuilder.js        # 使用类型定义的工具函数
```

## 基础类型定义

所有通用类型定义在 `src/types/jsdoc-types.js` 中，包括：

### 1. API 响应类型

```javascript
/**
 * API 响应基础结构
 * @typedef {Object} ApiResponse
 * @property {number} code - 响应码
 * @property {string} message - 响应消息
 * @property {*} data - 响应数据
 */

/**
 * 分页响应数据
 * @template T
 * @typedef {Object} PaginatedResponse
 * @property {T[]} items - 数据列表
 * @property {number} total - 总记录数
 * @property {number} page - 当前页码
 * @property {number} page_size - 每页数量
 */
```

### 2. 数据模型类型

```javascript
/**
 * 用户对象
 * @typedef {Object} User
 * @property {number} id - 用户 ID
 * @property {string} username - 用户名
 * @property {string} email - 邮箱
 * @property {string} [real_name] - 真实姓名
 * @property {string} role - 角色：admin | user
 * @property {string} status - 状态：active | disabled | deleted
 */

/**
 * 博客文章对象
 * @typedef {Object} BlogPost
 * @property {number} id - 博客 ID
 * @property {string} title - 标题
 * @property {string} status - 状态：published | draft | deleted
 * @property {User} [author] - 作者信息
 */
```

## 在代码中使用类型

### 1. 函数参数和返回值

```javascript
import request from '@/utils/request'

/**
 * @typedef {Object} UserListParams
 * @property {number} page - Page number
 * @property {number} page_size - Page size
 * @property {string} [search] - Search keyword
 */

/**
 * Get user list
 * @param {UserListParams} params - Query parameters
 * @returns {Promise<import('@/types/jsdoc-types').PaginatedResponse<import('@/types/jsdoc-types').User>>}
 */
export function getUserList(params) {
  return request({
    url: '/admin/users/',
    method: 'get',
    params,
  })
}
```

### 2. Vue 组件中的类型

```vue
<script setup>
  import { ref } from 'vue'
  import { useListPage } from '@/composables/useListPage'
  import userAPI from '@/api/admin/user'

  /**
   * @typedef {import('@/types/jsdoc-types').User} User
   */

  const {
    data: userList,
    loading,
    pagination,
  } = useListPage({
    api: userAPI.getUserList,
    loadingMessage: '加载用户列表失败',
  })

  /**
   * 处理用户删除
   * @param {User} user - 用户对象
   */
  const handleDelete = async user => {
    await userAPI.deleteUser(user.id)
  }
</script>
```

### 3. 响应式数据的类型

```javascript
import { ref } from 'vue'

/** @type {import('@/types/jsdoc-types').User[]} */
const userList = ref([])

/** @type {import('@/types/jsdoc-types').PaginationConfig} */
const pagination = ref({
  page: 1,
  page_size: 20,
  total: 0,
})
```

### 4. 组合式函数的类型

```javascript
/**
 * @template T
 * @typedef {Object} UseListPageReturn
 * @property {import('vue').Ref<boolean>} loading
 * @property {import('vue').Ref<T[]>} data
 * @property {import('@/types/jsdoc-types').PaginationConfig} pagination
 */

/**
 * @template T
 * @param {Object} options
 * @param {Function} options.api
 * @returns {UseListPageReturn<T>}
 */
export function useListPage(options) {
  // ...
}
```

## 类型导入语法

### 1. 导入单个类型

```javascript
/** @type {import('@/types/jsdoc-types').User} */
const user = { id: 1, username: 'test' }
```

### 2. 导入多个类型

```javascript
/**
 * @typedef {import('@/types/jsdoc-types').User} User
 * @typedef {import('@/types/jsdoc-types').BlogPost} BlogPost
 */

/** @type {User} */
const user = { id: 1 }

/** @type {BlogPost} */
const post = { id: 1, title: 'Test' }
```

### 3. 使用泛型

```javascript
/**
 * @returns {Promise<import('@/types/jsdoc-types').PaginatedResponse<import('@/types/jsdoc-types').User>>}
 */
async function getUsers() {
  return await userAPI.getUserList({ page: 1, page_size: 20 })
}
```

### 4. 使用 Partial（部分类型）

```javascript
/**
 * @param {Partial<import('@/types/jsdoc-types').UserUpdateData>} data
 */
function updateProfile(data) {
  // data 中的属性都是可选的
}
```

## 实用示例

### 示例 1: API 层类型定义

```javascript
/**
 * @fileoverview Blog Management API
 * @module api/admin/blog
 */

import request from '@/utils/request'

/**
 * @typedef {Object} BlogListParams
 * @property {number} page
 * @property {number} page_size
 * @property {string} [search]
 * @property {string} [status]
 * @property {number} [author_id]
 */

/**
 * @typedef {Object} BlogCreateData
 * @property {string} title
 * @property {string} content
 * @property {string} [status]
 * @property {number[]} [tag_ids]
 */

export default {
  /**
   * Get blog list
   * @param {BlogListParams} params
   * @returns {Promise<import('@/types/jsdoc-types').PaginatedResponse<import('@/types/jsdoc-types').BlogPost>>}
   */
  getBlogList(params) {
    return request({
      url: '/admin/blogs/',
      method: 'get',
      params,
    })
  },

  /**
   * Create blog
   * @param {BlogCreateData} data
   * @returns {Promise<import('@/types/jsdoc-types').BlogPost>}
   */
  createBlog(data) {
    return request({
      url: '/admin/blogs/',
      method: 'post',
      data,
    })
  },
}
```

### 示例 2: Vue 组件类型定义

```vue
<template>
  <div class="user-card">
    <h3>{{ user.username }}</h3>
    <p>{{ user.email }}</p>
  </div>
</template>

<script setup>
  import { computed } from 'vue'

  /**
   * @typedef {import('@/types/jsdoc-types').User} User
   */

  const props = defineProps({
    /** @type {User} */
    user: {
      type: Object,
      required: true,
    },
  })

  /**
   * 计算用户显示名称
   * @type {import('vue').ComputedRef<string>}
   */
  const displayName = computed(() => {
    return props.user.real_name || props.user.username
  })
</script>
```

### 示例 3: 工具函数类型定义

```javascript
/**
 * @fileoverview Data formatting utilities
 * @module utils/formatters
 */

import dayjs from 'dayjs'

/**
 * 格式化日期
 * @param {string|number|Date} date - 日期
 * @param {string} [format="YYYY-MM-DD HH:mm:ss"] - 格式
 * @returns {string} 格式化后的日期字符串
 */
export function formatDate(date, format = 'YYYY-MM-DD HH:mm:ss') {
  if (!date) return '-'
  return dayjs(date).format(format)
}

/**
 * 格式化数字（添加千分位）
 * @param {number} num - 数字
 * @param {number} [decimals=0] - 小数位数
 * @returns {string} 格式化后的数字字符串
 */
export function formatNumber(num, decimals = 0) {
  if (num === null || num === undefined) return '0'
  return Number(num)
    .toFixed(decimals)
    .replace(/\d(?=(\d{3})+$)/g, '$&,')
}

/**
 * 格式化文件大小
 * @param {number} bytes - 字节数
 * @returns {string} 格式化后的大小（B, KB, MB, GB）
 */
export function formatFileSize(bytes) {
  const units = ['B', 'KB', 'MB', 'GB']
  let i = 0
  let size = bytes

  while (size >= 1024 && i < units.length - 1) {
    size /= 1024
    i++
  }

  return `${size.toFixed(1)} ${units[i]}`
}
```

## 最佳实践

### ✅ 推荐做法

1. **为所有导出的函数添加类型**

   ```javascript
   /**
    * @param {UserListParams} params
    * @returns {Promise<PaginatedResponse<User>>}
    */
   export function getUserList(params) { ... }
   ```

2. **使用 JSDoc 类型定义代替注释**

   ```javascript
   // ❌ 不推荐
   // params: { page: number, page_size: number }

   // ✅ 推荐
   /** @type {UserListParams} */
   const params = { page: 1, page_size: 20 }
   ```

3. **为复杂对象定义 typedef**

   ```javascript
   /**
    * @typedef {Object} ComplexConfig
    * @property {string} name
    * @property {Object} options
    * @property {boolean} options.enabled
    */
   ```

4. **使用模板泛型**
   ```javascript
   /**
    * @template T
    * @param {T[]} items
    * @returns {T[]}
    */
   function sortItems(items) { ... }
   ```

### ❌ 避免做法

1. **不要使用 @any 类型**

   ```javascript
   // ❌ 不推荐
   /** @param {any} data */

   // ✅ 推荐
   /** @param {unknown} data */
   /** @param {*} data */
   ```

2. **不要遗漏返回值类型**

   ```javascript
   // ❌ 不完整
   /**
    * @param {number} id
    */
   function getUser(id) { ... }

   // ✅ 完整
   /**
    * @param {number} id
    * @returns {Promise<User>}
    */
   function getUser(id) { ... }
   ```

3. **不要混用 TypeScript 和 JSDoc 语法**

   ```javascript
   // ❌ 错误
   /** @type {User | null} */
   const user: User | null = null;

   // ✅ 正确
   /** @type {User | null} */
   const user = null;
   ```

## VS Code 配置

为了获得最佳的类型检查体验，建议在 `.vscode/settings.json` 中添加：

```json
{
  "javascript.validate.enable": true,
  "javascript.suggest.enabled": true,
  "typescript.validate.enable": true
}
```

## 检查类型错误

### 使用 VS Code

VS Code 会自动检查 JSDoc 类型错误，红色波浪线会标出问题。

### 使用 ESLint

我们的 ESLint 配置已经包含了 JSDoc 相关规则：

```bash
npm run lint
```

### 使用 TypeScript 检查（可选）

如果需要更严格的检查，可以临时使用 TypeScript：

```bash
npx tsc --allowJs --checkJs --noEmit src/**/*.js
```

## 迁移策略

### 渐进式迁移

1. **第一阶段**：为新代码添加 JSDoc 类型
2. **第二阶段**：为核心 API 和工具函数添加类型
3. **第三阶段**：为现有组件添加类型注释
4. **第四阶段**（可选）：考虑迁移到 TypeScript

### 优先级

1. 🔴 **高优先级**：API 层、工具函数、组合式函数
2. 🟡 **中优先级**：Vue 组件、Store
3. 🟢 **低优先级**：配置文件、路由配置

## 常用类型速查

### 基础类型

```javascript
/** @type {string} */
/** @type {number} */
/** @type {boolean} */
/** @type {null} */
/** @type {undefined} */
```

### 数组类型

```javascript
/** @type {string[]} */
/** @type {Array<string>} */
/** @type {import('@/types').User[]} */
```

### 对象类型

```javascript
/** @type {Object} */
/** @type {{ name: string, age: number }} */
/** @type {Record<string, any>} */
```

### 函数类型

```javascript
/** @type {() => void} */
/** @type {(name: string) => number} */
/** @type {(a: number, b: number) => Promise<number>} */
```

### Promise 类型

```javascript
/** @type {Promise<string>} */
/** @type {Promise<import('@/types').User>} */
/** @type {Promise<void>} */
```

### Vue 类型

```javascript
/** @type {import('vue').Ref<string>} */
/** @type {import('vue').ComputedRef<number>} */
/** @type {import('vue').PropType<User>} */
```

## 更新日志

### v1.0.0 (2026-03-04)

- ✨ 创建基础类型定义
- ✨ 增强 API 层类型定义
- ✨ 添加完整文档
