# 图片上传组件

## 组件说明

本目录包含图片上传和预览相关的组件。

## 组件列表

### 1. ImageUpload.vue

图片上传组件，支持多图上传、预览和删除。

**功能特性**:

- 多图上传（最多9张）
- 图片压缩
- 实时预览
- 删除图片
- 拖拽排序（待实现）

**使用示例**:

```vue
<template>
  <div>
    <ImageUpload v-model="images" :max-count="9" :max-size="5" />
  </div>
</template>

<script setup>
  import { ref } from 'vue'
  import ImageUpload from '@/components/upload/ImageUpload.vue'

  const images = ref([])
</script>
```

**Props**:

| 参数       | 类型   | 默认值 | 说明               |
| ---------- | ------ | ------ | ------------------ |
| modelValue | Array  | []     | 图片列表           |
| maxCount   | Number | 9      | 最大上传数量       |
| maxSize    | Number | 5      | 最大文件大小（MB） |

**Events**:

| 事件名            | 参数          | 说明         |
| ----------------- | ------------- | ------------ |
| update:modelValue | images: Array | 图片列表更新 |

**图片对象格式**:

```javascript
{
  url: 'https://example.com/image.jpg', // 图片URL
  file: File // 原始文件对象（可选）
}
```

### 2. ImagePreview.vue

图片预览组件，支持全屏查看、缩放、旋转等功能。

**功能特性**:

- 全屏预览
- 左右切换
- 缩放（放大/缩小）
- 旋转
- 下载图片
- 键盘快捷键

**使用示例**:

```vue
<template>
  <div>
    <img v-for="(image, index) in images" :key="index" :src="image" @click="handlePreview(index)" />

    <ImagePreview
      v-if="showPreview"
      :images="images"
      :initial-index="currentIndex"
      @close="showPreview = false"
    />
  </div>
</template>

<script setup>
  import { ref } from 'vue'
  import ImagePreview from '@/components/upload/ImagePreview.vue'

  const images = ref(['https://example.com/image1.jpg', 'https://example.com/image2.jpg'])

  const showPreview = ref(false)
  const currentIndex = ref(0)

  const handlePreview = index => {
    currentIndex.value = index
    showPreview.value = true
  }
</script>
```

**Props**:

| 参数         | 类型   | 默认值 | 说明               |
| ------------ | ------ | ------ | ------------------ |
| images       | Array  | []     | 图片URL列表        |
| initialIndex | Number | 0      | 初始显示的图片索引 |

**Events**:

| 事件名 | 参数 | 说明     |
| ------ | ---- | -------- |
| close  | -    | 关闭预览 |

**键盘快捷键**:

| 按键 | 功能     |
| ---- | -------- |
| Esc  | 关闭预览 |
| ←    | 上一张   |
| →    | 下一张   |
| +    | 放大     |
| -    | 缩小     |
| R    | 旋转     |

### 3. ImagePreviewExample.vue

图片预览组件的使用示例。

## 依赖

### 工具函数

- `@/utils/imageCompress.js` - 图片压缩工具
- `@/utils/response.js` - API响应处理

### API接口

- `@/api/upload.js` - 图片上传API

### Element Plus 组件

- ElMessage - 消息提示
- ElIcon - 图标

### Element Plus 图标

- Plus - 添加图标
- ZoomIn - 放大图标
- Delete - 删除图标
- Close - 关闭图标
- ArrowLeft - 左箭头
- ArrowRight - 右箭头
- ZoomOut - 缩小图标
- RefreshRight - 旋转图标
- Download - 下载图标

## 样式规范

### 颜色

- 主色: `#5a7d6e` (禅意绿)
- 背景色: `#fdfcf9` (温暖米白)
- 边框色: `rgba(90, 125, 110, 0.3)`
- 文字色: `#6a6a5a`

### 圆角

- 图片: `8px`
- 按钮: `8px`

### 间距

- 图片间距: `0.75rem`
- 移动端间距: `0.5rem`

### 动画

- 过渡时间: `0.3s`
- 缓动函数: `ease`

## 响应式设计

### 桌面端

- 网格布局: `repeat(auto-fill, minmax(100px, 1fr))`
- 图标大小: `1.5rem`

### 移动端 (< 768px)

- 网格布局: `repeat(3, 1fr)`
- 图标大小: `1.25rem`
- 间距减小

## 性能优化

### 图片压缩

- 最大宽度: 1920px
- 最大高度: 1920px
- 压缩质量: 0.8

### 懒加载

- 使用 `loading="lazy"` 属性
- 预览时才加载大图

### 内存管理

- 及时释放 Blob URL
- 清理文件输入

## 无障碍支持

### 键盘导航

- Tab: 焦点切换
- Enter/Space: 触发操作
- Esc: 关闭预览
- 方向键: 切换图片

### 屏幕阅读器

- 使用语义化HTML
- 提供 alt 文本
- ARIA 标签

## 浏览器兼容性

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## 已知问题

1. **拖拽排序**: 待实现
2. **批量下载**: 待实现
3. **图片编辑**: 待实现

## 后续优化

### 短期

- [ ] 添加拖拽排序功能
- [ ] 支持视频上传
- [ ] 添加上传进度条
- [ ] 优化移动端体验

### 长期

- [ ] 图片裁剪功能
- [ ] 图片滤镜
- [ ] 批量操作
- [ ] 云端存储集成

## 更新日志

### v1.0.0 (2026-02-10)

- ✅ 创建 ImageUpload 组件
- ✅ 创建 ImagePreview 组件
- ✅ 支持多图上传
- ✅ 支持图片压缩
- ✅ 支持图片预览
- ✅ 响应式设计
- ✅ 键盘快捷键

## 参考资源

- [Element Plus Upload](https://element-plus.org/zh-CN/component/upload.html)
- [MDN File API](https://developer.mozilla.org/zh-CN/docs/Web/API/File)
- [Canvas API](https://developer.mozilla.org/zh-CN/docs/Web/API/Canvas_API)
