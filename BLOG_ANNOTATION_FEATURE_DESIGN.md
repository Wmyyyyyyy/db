# 📝 博客文章批注功能设计方案

## 🎯 功能概述

为 BlogDetail.vue 添加文章批注功能，允许用户选中文章中的文字段落进行批注、评论和讨论。

---

## 🏗️ 架构设计

### 1. **核心功能模块**

```
批注系统
├── 文本选择模块 (Text Selection)
│   ├── 监听用户选择文本
│   ├── 获取选择范围和位置
│   └── 高亮显示选中文本
│
├── 批注创建模块 (Annotation Creation)
│   ├── 弹出批注输入框
│   ├── 保存批注内容
│   └── 关联文本位置
│
├── 批注显示模块 (Annotation Display)
│   ├── 在文本旁显示批注标记
│   ├── 悬停/点击显示批注内容
│   └── 批注列表侧边栏
│
└── 批注管理模块 (Annotation Management)
    ├── 编辑批注
    ├── 删除批注
    ├── 回复批注
    └── 批注权限控制
```

---

## 📦 组件结构

### 新增组件

```
web-client/src/components/annotation/
├── AnnotationButton.vue          # 批注按钮（选中文本后显示）
├── AnnotationPopover.vue         # 批注弹出框（创建/查看批注）
├── AnnotationMarker.vue          # 批注标记（文本中的高亮标记）
├── AnnotationSidebar.vue         # 批注侧边栏（显示所有批注）
├── AnnotationItem.vue            # 单个批注项
└── AnnotationThread.vue          # 批注讨论串（支持回复）
```

---

## 🗄️ 数据模型

### 前端数据结构

```typescript
interface Annotation {
  id: string | number
  blog_id: number
  user: {
    id: number
    username: string
    avatar_url: string
  }
  
  // 文本位置信息
  selection: {
    text: string              // 选中的文本
    startOffset: number       // 起始位置
    endOffset: number         // 结束位置
    xpath: string             // XPath 定位
    textNodeIndex: number     // 文本节点索引
  }
  
  // 批注内容
  content: string             // 批注内容
  color: string               // 高亮颜色
  
  // 元数据
  created_at: string
  updated_at: string
  is_public: boolean          // 是否公开
  replies: AnnotationReply[]  // 回复列表
  
  // 状态
  is_resolved: boolean        // 是否已解决
  like_count: number          // 点赞数
}

interface AnnotationReply {
  id: number
  annotation_id: number
  user: User
  content: string
  created_at: string
}
```

### 后端 API 设计

```python
# backend/apps/annotations/models.py

class Annotation(models.Model):
    """文章批注模型"""
    blog = models.ForeignKey(BlogPost, on_delete=models.CASCADE, related_name='annotations')
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    
    # 文本位置
    selected_text = models.TextField()
    start_offset = models.IntegerField()
    end_offset = models.IntegerField()
    xpath = models.CharField(max_length=500)
    text_node_index = models.IntegerField(default=0)
    
    # 批注内容
    content = models.TextField()
    color = models.CharField(max_length=20, default='#FFD700')
    
    # 状态
    is_public = models.BooleanField(default=True)
    is_resolved = models.BooleanField(default=False)
    like_count = models.IntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'annotations'
        ordering = ['-created_at']

class AnnotationReply(models.Model):
    """批注回复模型"""
    annotation = models.ForeignKey(Annotation, on_delete=models.CASCADE, related_name='replies')
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'annotation_replies'
```

---

## 🎨 UI/UX 设计

### 1. **文本选择交互**

```
用户操作流程：
1. 用户在文章中选中一段文字
2. 选中文字高亮显示（淡黄色背景）
3. 在选中文字旁边弹出批注按钮
4. 点击按钮打开批注输入框
```

**视觉效果**：
```css
/* 选中文本高亮 */
.text-selection-highlight {
  background-color: rgba(255, 215, 0, 0.3);
  border-radius: 2px;
  transition: background-color 0.2s;
}

/* 批注按钮 */
.annotation-button {
  position: absolute;
  background: var(--primary);
  color: white;
  padding: 6px 12px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  cursor: pointer;
  animation: fadeInUp 0.2s ease;
}
```

### 2. **批注标记显示**

```
已有批注的文本：
- 文字下方显示彩色下划线（波浪线）
- 鼠标悬停显示批注预览
- 点击显示完整批注内容
- 右侧显示批注数量徽章
```

**视觉效果**：
```css
/* 批注标记 */
.annotation-marker {
  background: linear-gradient(to right, transparent 50%, var(--annotation-color) 50%);
  background-size: 4px 2px;
  background-position: 0 100%;
  background-repeat: repeat-x;
  cursor: pointer;
  position: relative;
}

.annotation-marker:hover {
  background-color: rgba(255, 215, 0, 0.2);
}

/* 批注数量徽章 */
.annotation-badge {
  position: absolute;
  right: -20px;
  top: -8px;
  background: var(--primary);
  color: white;
  border-radius: 50%;
  width: 20px;
  height: 20px;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}
```

### 3. **批注侧边栏**

```
位置：文章右侧固定
内容：
- 批注列表（按位置排序）
- 筛选器（全部/我的/未解决）
- 搜索框
- 统计信息
```

**布局**：
```vue
<div class="annotation-sidebar">
  <!-- 头部 -->
  <div class="sidebar-header">
    <h3>批注 ({{ annotations.length }})</h3>
    <el-button @click="toggleSidebar">
      <el-icon><Close /></el-icon>
    </el-button>
  </div>
  
  <!-- 筛选器 -->
  <div class="sidebar-filters">
    <el-radio-group v-model="filter">
      <el-radio-button value="all">全部</el-radio-button>
      <el-radio-button value="mine">我的</el-radio-button>
      <el-radio-button value="unresolved">未解决</el-radio-button>
    </el-radio-group>
  </div>
  
  <!-- 批注列表 -->
  <div class="sidebar-content">
    <AnnotationItem
      v-for="annotation in filteredAnnotations"
      :key="annotation.id"
      :annotation="annotation"
      @click="scrollToAnnotation"
    />
  </div>
</div>
```

---

## 🔧 技术实现方案

### 1. **文本选择检测**

```javascript
// composables/useTextSelection.js

import { ref, onMounted, onUnmounted } from 'vue'

export function useTextSelection(containerRef) {
  const selectedText = ref('')
  const selectionRange = ref(null)
  const buttonPosition = ref({ x: 0, y: 0 })
  const showButton = ref(false)

  const handleSelection = () => {
    const selection = window.getSelection()
    const text = selection.toString().trim()
    
    if (text && containerRef.value?.contains(selection.anchorNode)) {
      selectedText.value = text
      selectionRange.value = selection.getRangeAt(0)
      
      // 计算按钮位置
      const rect = selectionRange.value.getBoundingClientRect()
      buttonPosition.value = {
        x: rect.left + rect.width / 2,
        y: rect.top - 40
      }
      
      showButton.value = true
    } else {
      showButton.value = false
    }
  }

  onMounted(() => {
    document.addEventListener('mouseup', handleSelection)
    document.addEventListener('selectionchange', handleSelection)
  })

  onUnmounted(() => {
    document.removeEventListener('mouseup', handleSelection)
    document.removeEventListener('selectionchange', handleSelection)
  })

  return {
    selectedText,
    selectionRange,
    buttonPosition,
    showButton
  }
}
```

### 2. **文本位置定位（XPath）**

```javascript
// utils/textPosition.js

/**
 * 获取文本节点的 XPath
 */
export function getXPath(node) {
  if (node.id) {
    return `//*[@id="${node.id}"]`
  }
  
  const paths = []
  for (; node && node.nodeType === Node.ELEMENT_NODE; node = node.parentNode) {
    let index = 0
    for (let sibling = node.previousSibling; sibling; sibling = sibling.previousSibling) {
      if (sibling.nodeType === Node.ELEMENT_NODE && sibling.nodeName === node.nodeName) {
        index++
      }
    }
    const tagName = node.nodeName.toLowerCase()
    const pathIndex = index ? `[${index + 1}]` : ''
    paths.unshift(`${tagName}${pathIndex}`)
  }
  
  return paths.length ? `/${paths.join('/')}` : ''
}

/**
 * 通过 XPath 查找节点
 */
export function getNodeByXPath(xpath) {
  const result = document.evaluate(
    xpath,
    document,
    null,
    XPathResult.FIRST_ORDERED_NODE_TYPE,
    null
  )
  return result.singleNodeValue
}

/**
 * 保存选择位置信息
 */
export function saveSelectionPosition(range) {
  const startContainer = range.startContainer
  const endContainer = range.endContainer
  
  return {
    startXPath: getXPath(startContainer.parentElement),
    endXPath: getXPath(endContainer.parentElement),
    startOffset: range.startOffset,
    endOffset: range.endOffset,
    text: range.toString()
  }
}

/**
 * 恢复选择位置
 */
export function restoreSelection(position) {
  const startNode = getNodeByXPath(position.startXPath)
  const endNode = getNodeByXPath(position.endXPath)
  
  if (!startNode || !endNode) return null
  
  const range = document.createRange()
  range.setStart(startNode.firstChild, position.startOffset)
  range.setEnd(endNode.firstChild, position.endOffset)
  
  return range
}
```

### 3. **批注高亮渲染**

```javascript
// utils/annotationRenderer.js

/**
 * 在文本中渲染批注标记
 */
export function renderAnnotations(containerElement, annotations) {
  annotations.forEach(annotation => {
    const range = restoreSelection(annotation.selection)
    if (!range) return
    
    // 创建标记元素
    const mark = document.createElement('mark')
    mark.className = 'annotation-marker'
    mark.dataset.annotationId = annotation.id
    mark.style.setProperty('--annotation-color', annotation.color)
    
    // 包裹选中的文本
    try {
      range.surroundContents(mark)
    } catch (e) {
      // 如果跨越多个节点，使用更复杂的方法
      const fragment = range.extractContents()
      mark.appendChild(fragment)
      range.insertNode(mark)
    }
    
    // 添加事件监听
    mark.addEventListener('click', () => {
      showAnnotationPopover(annotation)
    })
    
    mark.addEventListener('mouseenter', () => {
      showAnnotationPreview(annotation)
    })
  })
}

/**
 * 清除所有批注标记
 */
export function clearAnnotationMarkers(containerElement) {
  const markers = containerElement.querySelectorAll('.annotation-marker')
  markers.forEach(marker => {
    const parent = marker.parentNode
    while (marker.firstChild) {
      parent.insertBefore(marker.firstChild, marker)
    }
    parent.removeChild(marker)
  })
}
```

### 4. **批注 API 封装**

```javascript
// api/annotation.js

import request from '@/utils/request'

export const annotationApi = {
  /**
   * 创建批注
   */
  createAnnotation(data) {
    return request({
      url: '/annotations/',
      method: 'post',
      data
    })
  },

  /**
   * 获取文章的所有批注
   */
  getAnnotations(blogId, params = {}) {
    return request({
      url: `/annotations/`,
      method: 'get',
      params: {
        blog_id: blogId,
        ...params
      }
    })
  },

  /**
   * 更新批注
   */
  updateAnnotation(annotationId, data) {
    return request({
      url: `/annotations/${annotationId}/`,
      method: 'put',
      data
    })
  },

  /**
   * 删除批注
   */
  deleteAnnotation(annotationId) {
    return request({
      url: `/annotations/${annotationId}/`,
      method: 'delete'
    })
  },

  /**
   * 添加回复
   */
  addReply(annotationId, content) {
    return request({
      url: `/annotations/${annotationId}/replies/`,
      method: 'post',
      data: { content }
    })
  },

  /**
   * 标记为已解决
   */
  resolveAnnotation(annotationId) {
    return request({
      url: `/annotations/${annotationId}/resolve/`,
      method: 'post'
    })
  }
}
```

---

## 🎯 集成到 BlogDetail.vue

### 集成步骤（不修改现有代码）

#### 1. 在 `<template>` 中添加批注相关组件

```vue
<!-- 在文章内容区域外添加 -->
<div v-if="blog" class="blog-with-annotations">
  <!-- 原有的文章内容 -->
  <div class="article-content" ref="articleContentRef">
    <!-- 现有的文章内容保持不变 -->
  </div>
  
  <!-- 新增：批注按钮（选中文本后显示） -->
  <AnnotationButton
    v-if="showAnnotationButton"
    :position="annotationButtonPosition"
    @create="handleCreateAnnotation"
  />
  
  <!-- 新增：批注侧边栏 -->
  <AnnotationSidebar
    v-if="showAnnotationSidebar"
    :annotations="annotations"
    :blog-id="blog.id"
    @close="showAnnotationSidebar = false"
    @select="handleSelectAnnotation"
  />
  
  <!-- 新增：批注弹出框 -->
  <AnnotationPopover
    v-if="selectedAnnotation"
    :annotation="selectedAnnotation"
    :position="popoverPosition"
    @close="selectedAnnotation = null"
    @reply="handleReplyAnnotation"
  />
</div>
```

#### 2. 在 `<script setup>` 中添加批注逻辑

```javascript
// 导入批注相关模块
import { useTextSelection } from '@/composables/useTextSelection'
import { annotationApi } from '@/api/annotation'
import { renderAnnotations, clearAnnotationMarkers } from '@/utils/annotationRenderer'
import AnnotationButton from '@/components/annotation/AnnotationButton.vue'
import AnnotationSidebar from '@/components/annotation/AnnotationSidebar.vue'
import AnnotationPopover from '@/components/annotation/AnnotationPopover.vue'

// 批注相关状态
const annotations = ref([])
const showAnnotationSidebar = ref(false)
const selectedAnnotation = ref(null)
const articleContentRef = ref(null)

// 使用文本选择 composable
const {
  selectedText,
  selectionRange,
  buttonPosition: annotationButtonPosition,
  showButton: showAnnotationButton
} = useTextSelection(articleContentRef)

// 加载批注
const loadAnnotations = async () => {
  if (!blog.value) return
  
  try {
    const response = await annotationApi.getAnnotations(blog.value.id)
    if (response.code === 200) {
      annotations.value = response.data.items || []
      
      // 渲染批注标记
      nextTick(() => {
        if (articleContentRef.value) {
          renderAnnotations(articleContentRef.value, annotations.value)
        }
      })
    }
  } catch (error) {
    console.error('加载批注失败:', error)
  }
}

// 创建批注
const handleCreateAnnotation = async (content) => {
  if (!selectionRange.value) return
  
  try {
    const position = saveSelectionPosition(selectionRange.value)
    
    const response = await annotationApi.createAnnotation({
      blog_id: blog.value.id,
      content,
      selection: position,
      color: '#FFD700'
    })
    
    if (response.code === 200) {
      annotations.value.push(response.data)
      ElMessage.success('批注创建成功')
      
      // 重新渲染批注
      clearAnnotationMarkers(articleContentRef.value)
      renderAnnotations(articleContentRef.value, annotations.value)
    }
  } catch (error) {
    console.error('创建批注失败:', error)
    ElMessage.error('创建批注失败')
  }
}

// 在 onMounted 中加载批注
onMounted(() => {
  loadBlogDetail()
  setupWebSocket()
  loadAnnotations() // 新增
})
```

#### 3. 添加样式

```vue
<style scoped>
/* 批注相关样式 */
.blog-with-annotations {
  position: relative;
  display: flex;
  gap: 2rem;
}

.article-content {
  flex: 1;
  max-width: 800px;
}

/* 批注标记样式 */
:deep(.annotation-marker) {
  background: linear-gradient(to right, transparent 50%, var(--annotation-color, #FFD700) 50%);
  background-size: 4px 2px;
  background-position: 0 100%;
  background-repeat: repeat-x;
  cursor: pointer;
  transition: background-color 0.2s;
}

:deep(.annotation-marker:hover) {
  background-color: rgba(255, 215, 0, 0.2);
}
</style>
```

---

## 🚀 实施优先级

### Phase 1: MVP（最小可行产品）
- ✅ 文本选择检测
- ✅ 创建批注
- ✅ 显示批注标记
- ✅ 查看批注内容

### Phase 2: 增强功能
- ⏳ 批注侧边栏
- ⏳ 批注回复
- ⏳ 批注搜索和筛选
- ⏳ 批注权限控制

### Phase 3: 高级功能
- ⏳ 批注协作（多人同时批注）
- ⏳ 批注导出（PDF、Markdown）
- ⏳ 批注统计和分析
- ⏳ AI 辅助批注

---

## 📊 性能优化

1. **虚拟滚动**：批注列表使用虚拟滚动
2. **懒加载**：只加载可见区域的批注
3. **防抖**：文本选择事件使用防抖
4. **缓存**：批注数据本地缓存
5. **增量渲染**：只渲染变化的批注

---

## ♿ 无障碍支持

1. **键盘导航**：支持 Tab 键导航批注
2. **屏幕阅读器**：添加 ARIA 标签
3. **高对比度**：支持高对比度模式
4. **焦点管理**：合理的焦点顺序

---

## 📚 参考资源

### 类似产品
- **Medium**：文章批注和高亮功能
- **Google Docs**：协作批注和评论
- **Hypothesis**：网页批注工具
- **Notion**：文档评论功能

### 技术文档
- [Selection API](https://developer.mozilla.org/en-US/docs/Web/API/Selection)
- [Range API](https://developer.mozilla.org/en-US/docs/Web/API/Range)
- [XPath](https://developer.mozilla.org/en-US/docs/Web/XPath)

---

## 🔐 安全考虑

1. **XSS 防护**：批注内容需要清理
2. **权限控制**：只有作者和批注者可以编辑
3. **速率限制**：防止批注滥用
4. **内容审核**：敏感内容过滤

---

## 📝 实施清单

### 后端开发
- [ ] 创建 Annotation 模型
- [ ] 创建 AnnotationReply 模型
- [ ] 实现批注 CRUD API
- [ ] 实现批注回复 API
- [ ] 添加权限控制
- [ ] 编写单元测试

### 前端开发
- [ ] 创建 useTextSelection composable
- [ ] 创建文本位置工具函数
- [ ] 创建批注渲染工具函数
- [ ] 创建 AnnotationButton 组件
- [ ] 创建 AnnotationPopover 组件
- [ ] 创建 AnnotationSidebar 组件
- [ ] 创建 AnnotationItem 组件
- [ ] 集成到 BlogDetail.vue
- [ ] 编写组件测试

### 测试
- [ ] 单元测试
- [ ] 集成测试
- [ ] E2E 测试
- [ ] 性能测试
- [ ] 无障碍测试

### 文档
- [ ] API 文档
- [ ] 用户使用指南
- [ ] 开发者文档
- [ ] 部署文档

---

**文档版本**: v1.0.0  
**创建日期**: 2026-01-29  
**最后更新**: 2026-01-29  
**作者**: Kiro AI Assistant
