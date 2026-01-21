# API响应格式测试

## 问题分析

根据日志：
```
"GET /api/v1/dynamics/feed/?page=1&page_size=20&filter=all&sort=time HTTP/1.1" 200 10812
"GET /api/v1/dynamics/12/comments/?page=1&page_size=20 HTTP/1.1" 401 108
"GET /api/v1/columns/?page=1&page_size=20 HTTP/1.1" 200 2144
```

### 问题1: 动态评论401错误
- **原因**: `get_dynamic_comments` 视图使用了 `@permission_classes([IsAuthenticated])`
- **解决**: 已修改为 `@permission_classes([IsAuthenticatedOrReadOnly])`

### 问题2: 动态feed和专栏列表"加载失败"
虽然返回200，但前端显示"加载失败"。可能的原因：

1. **响应格式不符合预期**
   - 前端期望: `{code: 200, message: 'success', data: {items: [], total: 0, ...}}`
   - 后端可能返回了不同的格式

2. **前端错误处理逻辑**
   - `isSuccess(response)` 检查 `response.code >= 200 && response.code < 300`
   - `getData(response)` 返回 `response.data`
   - `getPaginatedData(response)` 期望 `response.data.items` 和 `response.data.total`

## 需要检查的点

### 1. 动态feed响应格式
后端 `get_dynamic_feed` 使用 `StandardPagination`，应该返回：
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [...],
    "total": 100,
    "page": 1,
    "page_size": 20,
    "total_pages": 5
  }
}
```

### 2. 专栏列表响应格式
后端 `ColumnListView.get` 也使用 `StandardPagination`，应该返回相同格式。

### 3. 前端处理
```javascript
// web-client/src/views/dynamics/DynamicFeed.vue
const response = await getDynamicFeed({...})
if (isSuccess(response)) {
  const data = getData(response)  // 获取 response.data
  dynamics.value = data.items     // 期望 data.items 存在
  totalDynamics.value = data.total // 期望 data.total 存在
}
```

## 测试步骤

1. 使用浏览器开发者工具查看实际的API响应
2. 检查响应的JSON结构
3. 确认是否包含所有必需字段

## 可能的解决方案

如果响应格式不正确，需要：
1. 确保所有使用 `StandardPagination` 的视图都正确返回
2. 检查是否有视图直接返回了 `Response` 而不是使用 `paginator.get_paginated_response()`
3. 确认前端的 `isSuccess` 和 `getData` 函数正确处理响应
