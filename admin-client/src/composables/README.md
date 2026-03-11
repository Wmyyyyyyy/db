# 通用列表组件使用指南

**版本：** 1.0.0  
**更新日期：** 2026-03-04

## 概述

为了减少重复代码，提高开发效率，我们提供了以下工具：

1. **useListPage** - 列表页面组合式函数
2. **listBuilder** - 列表构建工具函数集
3. **GenericList** - 通用列表组件（可选）

## 1. useListPage 使用指南

### 基本用法

```vue
<script setup>
  import { useListPage } from '@/composables/useListPage'
  import userAPI from '@/api/admin/user'

  const { loading, data, pagination, filter, loadData, handleSearch, handleReset, refresh } =
    useListPage({
      api: userAPI.getUserList,
      defaultFilter: {
        status: '',
        search: '',
      },
      loadingMessage: '加载用户列表失败',
    })

  // 页面加载时获取数据
  onMounted(() => {
    loadData()
  })
</script>
```

### 完整示例

```vue
<template>
  <PageContainer title="用户管理">
    <SearchFilter v-model="filter" @search="handleSearch" @reset="handleReset">
      <el-form-item label="搜索">
        <el-input v-model="filter.search" placeholder="用户名或邮箱" />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="filter.status" placeholder="全部状态">
          <el-option label="正常" value="active" />
          <el-option label="禁用" value="disabled" />
        </el-select>
      </el-form-item>
    </SearchFilter>

    <DataTable
      v-model:page="pagination.page"
      v-model:limit="pagination.page_size"
      :data="data"
      :loading="loading"
      :total="pagination.total"
      @change="loadData"
    >
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="username" label="用户名" min-width="120" />
      <el-table-column prop="email" label="邮箱" min-width="180" />
    </DataTable>
  </PageContainer>
</template>

<script setup>
  import { onMounted } from 'vue'
  import { useListPage } from '@/composables/useListPage'
  import userAPI from '@/api/admin/user'
  import PageContainer from '@/components/common/PageContainer.vue'
  import SearchFilter from '@/components/common/SearchFilter.vue'
  import DataTable from '@/components/common/DataTable.vue'

  const { loading, data, pagination, filter, loadData, handleSearch, handleReset } = useListPage({
    api: userAPI.getUserList,
    defaultFilter: {
      search: '',
      status: '',
    },
  })

  onMounted(() => {
    loadData()
  })
</script>
```

### 配置选项

```javascript
useListPage({
  // 必需：API 函数
  api: userAPI.getUserList,

  // 可选：默认筛选条件
  defaultFilter: {
    status: 'active',
    type: 'blog',
  },

  // 可选：加载错误提示消息
  loadingMessage: '加载失败',

  // 可选：默认每页数量（默认 20）
  defaultPageSize: 50,

  // 可选：数据转换函数
  transformData: items => {
    return items.map(item => ({
      ...item,
      fullName: `${item.first_name} ${item.last_name}`,
    }))
  },

  // 可选：自定义错误处理
  onLoadError: error => {
    console.error('自定义错误处理:', error)
    // 可以显示自定义的错误提示
  },
})
```

### 返回的响应式状态

```javascript
const {
  loading,      // ref<boolean> - 加载状态
  data,         // ref<Array> - 列表数据
  pagination,   // reactive<{ page, page_size, total }> - 分页信息
  filter,       // reactive<Object> - 筛选条件
} = useListPage(...);
```

### 返回的方法

```javascript
const {
  loadData,         // async (extraParams?) => Promise<Array> - 加载数据
  handleSearch,     // (newFilter?) => void - 处理搜索
  handleReset,      // (newFilter?) => void - 处理重置
  handlePageChange, // (newPagination) => void - 处理分页变化
  refresh,          // () => void - 刷新列表
  updateFilter,     // (newFilter) => void - 更新筛选条件
} = useListPage(...);
```

## 2. listBuilder 工具函数

### createListLoader - 创建列表加载器

```javascript
import { createListLoader } from '@/utils/listBuilder'

const loadUsers = createListLoader({
  api: userAPI.getUserList,
  onSuccess: response => {
    console.log('加载成功:', response)
  },
  errorMessage: '加载用户列表失败',
})

// 使用
await loadUsers({ page: 1, page_size: 20 })
```

### createItemAction - 创建单项操作

```javascript
import { createItemAction } from '@/utils/listBuilder'

const deleteUser = createItemAction({
  api: userAPI.deleteUser,
  confirmMessage: '确定要删除用户 {name} 吗？',
  successMessage: '删除成功',
  errorMessage: '删除失败',
  requireConfirm: true,
  onSuccess: user => {
    console.log('删除了用户:', user)
    refresh() // 刷新列表
  },
})

// 使用
await deleteUser(userRow)
```

### createBatchAction - 创建批量操作

```javascript
import { createBatchAction } from '@/utils/listBuilder'

const batchDeleteUsers = createBatchAction({
  api: userAPI.batchDeleteUsers,
  confirmMessage: '确定要删除选中的用户吗？',
  successMessage: '批量删除成功',
  onSuccess: ids => {
    console.log('删除了用户 IDs:', ids)
    refresh()
  },
})

// 使用
await batchDeleteUsers(selectedIds)
```

### formatPageParams - 格式化分页参数

```javascript
import { formatPageParams } from '@/utils/listBuilder'

const params = formatPageParams(pagination, filter, {
  extra_param: 'value',
})

// 输出：{ page: 1, page_size: 20, search: "test", extra_param: "value" }
```

## 3. 迁移现有代码

### 迁移步骤

1. **导入 useListPage**

   ```javascript
   import { useListPage } from '@/composables/useListPage'
   ```

2. **替换状态定义**

   ```javascript
   // 原来
   const loading = ref(false)
   const userList = ref([])
   const pagination = reactive({ page: 1, page_size: 20, total: 0 })
   const filterForm = reactive({ search: '', status: '' })

   // 现在
   const {
     loading,
     data: userList,
     pagination,
     filter: filterForm,
   } = useListPage({
     api: userAPI.getUserList,
     defaultFilter: { search: '', status: '' },
   })
   ```

3. **替换加载函数**

   ```javascript
   // 原来
   const loadUserList = async () => {
     loading.value = true
     try {
       const params = { page: pagination.page, page_size: pagination.page_size, ...filterForm }
       const response = await userAPI.getUserList(params)
       userList.value = response.items
       pagination.total = response.total
     } catch (error) {
       ElMessage.error('加载失败')
     } finally {
       loading.value = false
     }
   }

   // 现在（自动提供）
   const { loadData } = useListPage({ api: userAPI.getUserList })
   ```

4. **更新模板引用**

   ```vue
   <!-- 原来 -->
   <DataTable :data="userList" ... />

   <!-- 现在 -->
   <DataTable :data="data" ... />
   ```

### 迁移前后对比

| 项目      | 迁移前     | 迁移后           | 减少代码         |
| --------- | ---------- | ---------------- | ---------------- |
| 状态定义  | ~15 行     | ~5 行            | 10 行            |
| 加载函数  | ~20 行     | 0 行（自动提供） | 20 行            |
| 搜索/重置 | ~15 行     | 0 行（自动提供） | 15 行            |
| **总计**  | **~50 行** | **~5 行**        | **~45 行 (90%)** |

## 4. 最佳实践

### ✅ 推荐做法

1. **统一使用 useListPage**

   ```javascript
   // 所有列表页面都使用相同的模式
   const { loading, data, pagination, filter, loadData } = useListPage({...});
   ```

2. **定义清晰的 defaultFilter**

   ```javascript
   defaultFilter: {
     search: "",
     status: "",
     type: "",
   }
   ```

3. **使用 refresh() 而不是 loadData()**

   ```javascript
   // 操作成功后刷新列表
   await deleteUser(userId)
   refresh() // ✅ 推荐
   ```

4. **添加数据转换**
   ```javascript
   transformData: items => {
     return items.map(item => ({
       ...item,
       display_name: item.nickname || item.username,
     }))
   }
   ```

### ❌ 避免做法

1. **不要手动修改 pagination.total**

   ```javascript
   // ❌ 不推荐
   pagination.total = 100

   // ✅ 推荐（由 loadData 自动处理）
   loadData()
   ```

2. **不要在 filter 中保留空字符串**

   ```javascript
   // ❌ 不推荐
   filter.search = ''

   // ✅ 推荐（loadData 会自动移除空值）
   updateFilter({ search: '' })
   ```

3. **不要忘记错误处理**

   ```javascript
   // ❌ 不推荐
   useListPage({ api: someAPI })

   // ✅ 推荐
   useListPage({
     api: someAPI,
     loadingMessage: '加载失败，请稍后重试',
   })
   ```

## 5. 常见问题

### Q: 如何处理自定义分页逻辑？

A: 使用 `handlePageChange` 或监听 `pagination` 变化：

```javascript
const { pagination, loadData } = useListPage({...});

watch(() => pagination.page, () => {
  // 自定义逻辑
  loadData();
});
```

### Q: 如何添加额外的查询参数？

A: 使用 `loadData` 的 `extraParams` 参数：

```javascript
loadData({
  include_deleted: true,
  sort_by: 'created_at',
})
```

### Q: 如何处理复杂的筛选条件？

A: 在 `defaultFilter` 中定义所有字段，使用 `updateFilter` 更新：

```javascript
const { filter, updateFilter } = useListPage({
  defaultFilter: {
    date_range: [],
    categories: [],
    status: '',
  },
})

// 更新部分字段
updateFilter({
  date_range: [startDate, endDate],
})
```

## 6. API 参考

### useListPage(options)

**参数：**

- `options` (Object): 配置选项
  - `api` (Function): API 函数，必需
  - `defaultFilter` (Object): 默认筛选条件
  - `loadingMessage` (string): 加载错误提示
  - `defaultPageSize` (number): 默认每页数量，默认 20
  - `transformData` (Function): 数据转换函数
  - `onLoadError` (Function): 自定义错误处理

**返回：**

- `loading` (ref<boolean>): 加载状态
- `data` (ref<Array>): 列表数据
- `pagination` (reactive<Object>): 分页信息
- `filter` (reactive<Object>): 筛选条件
- `loadData` (Function): 加载数据函数
- `handleSearch` (Function): 搜索处理函数
- `handleReset` (Function): 重置处理函数
- `handlePageChange` (Function): 分页变化处理函数
- `refresh` (Function): 刷新列表函数
- `updateFilter` (Function): 更新筛选条件函数

## 7. 更新日志

### v1.0.0 (2026-03-04)

- ✨ 初始版本发布
- ✨ 添加 useListPage 组合式函数
- ✨ 添加 listBuilder 工具函数
- ✨ 添加完整文档
