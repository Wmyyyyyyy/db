# P2 Issue #7 & #8 快速参考指南

**快速开始**: 本文档提供 P2 问题的快速参考和常用代码片段

---

## 🎨 UI/UX 规范速查

### 颜色变量

```css
/* styles/variables.wxss */
--color-primary: #5a7d6e;      /* 禅意绿 */
--color-secondary: #8a8a7a;    /* 温润灰 */
--color-background: #fdfcf9;   /* 温暖米白 */
--color-text: #2c2c2c;         /* 主要文字 */
--color-text-secondary: #6a6a5a; /* 次要文字 */
--color-border: #e8e5dd;       /* 边框 */
--color-success: #5a9d7a;      /* 成功 */
--color-warning: #d9a961;      /* 警告 */
--color-error: #d97a6a;        /* 错误 */
```

### 间距变量

```css
/* styles/variables.wxss */
--spacing-xs: 4rpx;    /* 紧密元素 */
--spacing-sm: 8rpx;    /* 相关元素 */
--spacing-md: 16rpx;   /* 组件内部 */
--spacing-lg: 24rpx;   /* 组件之间 */
--spacing-xl: 32rpx;   /* 区块之间 */
--spacing-xxl: 48rpx;  /* 大区块 */
```

### 字体变量

```css
/* styles/variables.wxss */
--font-size-xs: 24rpx;   /* 辅助文字 */
--font-size-sm: 28rpx;   /* 正文小 */
--font-size-md: 32rpx;   /* 正文标准 */
--font-size-lg: 36rpx;   /* 正文大 */
--font-size-xl: 40rpx;   /* 四级标题 */
--font-size-xxl: 48rpx;  /* 三级标题 */
--font-size-xxxl: 60rpx; /* 二级标题 */
```

---

## 🧩 标准组件使用

### 加载组件

```xml
<!-- 全屏加载 -->
<loading show="{{loading}}" type="fullscreen" />

<!-- 局部加载 -->
<loading show="{{loading}}" type="inline" />

<!-- 骨架屏 -->
<loading show="{{loading}}" type="skeleton" />
```

### 提示组件

```xml
<!-- 成功提示 -->
<toast show="{{showToast}}" type="success" message="操作成功" />

<!-- 错误提示 -->
<toast show="{{showToast}}" type="error" message="操作失败" />

<!-- 警告提示 -->
<toast show="{{showToast}}" type="warning" message="请注意" />
```

### 空状态组件

```xml
<!-- 无数据 -->
<empty type="no-data" message="暂无数据" />

<!-- 网络错误 -->
<empty type="network-error" message="网络连接失败" />

<!-- 搜索无结果 -->
<empty type="no-result" message="未找到相关内容" />
```

### 列表项组件

```xml
<!-- 基础列表项 -->
<list-item title="标题" />

<!-- 带图标 -->
<list-item title="标题" icon="user" />

<!-- 带箭头 -->
<list-item title="标题" arrow />

<!-- 带副标题 -->
<list-item title="标题" subtitle="副标题" />
```

---

## 📝 JSDoc 注释模板

### 函数注释

```javascript
/**
 * 格式化日期
 * 
 * 将时间戳或日期对象格式化为指定格式的字符串
 * 
 * @param {number|Date} date - 时间戳或日期对象
 * @param {string} [format='YYYY-MM-DD'] - 格式化模板
 * @returns {string} 格式化后的日期字符串
 * 
 * @example
 * formatDate(1640995200000) // '2022-01-01'
 * formatDate(new Date(), 'YYYY-MM-DD HH:mm:ss') // '2022-01-01 12:00:00'
 */
function formatDate(date, format = 'YYYY-MM-DD') {
  // 实现代码
}
```

### 类注释

```javascript
/**
 * LRU 缓存管理器
 * 
 * 实现最近最少使用（LRU）缓存淘汰算法，自动管理缓存大小
 * 
 * @class
 * @example
 * const cache = new CacheManager({ maxSize: 100 })
 * cache.set('key', 'value')
 * const value = cache.get('key')
 */
class CacheManager {
  /**
   * 构造函数
   * 
   * @param {Object} options - 配置选项
   * @param {number} [options.maxSize=100] - 最大缓存数量
   * @param {number} [options.maxAge=3600000] - 缓存过期时间（毫秒）
   */
  constructor(options = {}) {
    // 实现代码
  }
}
```

### 组件注释

```javascript
/**
 * 评论系统组件
 * 
 * 完整的评论系统，支持评论列表展示、评论发布、评论删除等功能
 * 
 * @component
 * @example
 * <comment-system
 *   content-type="blog"
 *   content-id="{{blogId}}"
 *   bind:commentAdded="handleCommentAdded"
 * />
 */
Component({
  properties: {
    /**
     * 内容类型
     * @type {string}
     * @default ''
     * @description 支持 'blog', 'question', 'answer'
     */
    contentType: {
      type: String,
      value: ''
    }
  }
})
```

---

## 🔧 常用代码片段

### 显示加载

```javascript
// 显示全屏加载
this.setData({ loading: true })

// 隐藏加载
this.setData({ loading: false })
```

### 显示提示

```javascript
// 成功提示
this.setData({
  showToast: true,
  toastType: 'success',
  toastMessage: '操作成功'
})

// 2秒后自动隐藏
setTimeout(() => {
  this.setData({ showToast: false })
}, 2000)
```

### 显示空状态

```javascript
// 检查数据是否为空
if (list.length === 0) {
  this.setData({
    showEmpty: true,
    emptyType: 'no-data'
  })
} else {
  this.setData({ showEmpty: false })
}
```

### 错误处理

```javascript
try {
  const response = await api.getData()
  // 处理数据
} catch (error) {
  // 显示错误提示
  this.setData({
    showToast: true,
    toastType: 'error',
    toastMessage: error.message || '操作失败'
  })
}
```

---

## 📋 检查清单

### UI/UX 检查

- [ ] 使用了标准加载组件
- [ ] 使用了标准提示组件
- [ ] 使用了标准空状态组件
- [ ] 颜色使用符合规范
- [ ] 间距使用符合规范
- [ ] 字体使用符合规范

### 注释检查

- [ ] 函数有 JSDoc 注释
- [ ] 参数有类型和说明
- [ ] 返回值有说明
- [ ] 有使用示例
- [ ] 复杂逻辑有解释

### 文档检查

- [ ] 组件有使用说明
- [ ] 有属性说明表格
- [ ] 有事件说明表格
- [ ] 有使用示例
- [ ] 有注意事项

---

## 🚀 快速开始

### 1. 创建新组件

```bash
# 创建组件目录
mkdir -p components/my-component

# 创建组件文件
touch components/my-component/my-component.wxml
touch components/my-component/my-component.wxss
touch components/my-component/my-component.js
touch components/my-component/my-component.json
```

### 2. 添加组件注释

```javascript
/**
 * 我的组件
 * 
 * 组件功能说明
 * 
 * @component
 * @example
 * <my-component prop="value" />
 */
Component({
  // 组件实现
})
```

### 3. 使用组件

```json
{
  "usingComponents": {
    "my-component": "/components/my-component/my-component"
  }
}
```

```xml
<my-component prop="{{value}}" />
```

---

## 📚 相关文档

- [P2 Issue #7 详细规范](./P2_ISSUE_7_UI_UX_SPEC.md)
- [P2 Issue #8 详细规范](./P2_ISSUE_8_COMMENTS_SPEC.md)
- [实施计划](./P2_ISSUES_7_8_IMPLEMENTATION_PLAN.md)
- [UI设计规范](../.kiro/steering/ui-design-specification.md)

---

**最后更新**: 2026-01-29
