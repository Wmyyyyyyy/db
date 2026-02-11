# UI组件使用文档

## 图片相关组件

### 1. OptimizedImage - 优化图片组件

**功能特性**：
- 自动懒加载
- 自动选择最佳尺寸
- 加载状态显示
- 错误降级处理
- 支持WebP格式

**基础用法**：
```xml
<optimized-image src="{{imageUrl}}" />
```

**完整配置**：
```xml
<optimized-image
  src="{{imageData}}"
  preferred-size="large"
  mode="aspectFill"
  lazy-load="{{true}}"
  show-loading="{{true}}"
  default-image="/assets/images/default.png"
  border-radius="8rpx"
  aspect-ratio="{{1.91}}"
  bind:load="handleLoad"
  bind:error="handleError"
/>
```

**属性说明**：

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| src | String/Object | '' | 图片数据（对象或URL字符串） |
| preferredSize | String | 'medium' | 首选尺寸（thumbnail/small/medium/large） |
| mode | String | 'aspectFill' | 图片模式 |
| lazyLoad | Boolean | true | 是否懒加载 |
| showLoading | Boolean | true | 是否显示加载状态 |
| defaultImage | String | '' | 默认图片 |
| borderRadius | String | '0' | 圆角 |
| aspectRatio | Number | 0 | 宽高比 |
| className | String | '' | 自定义类名 |

**事件**：
- `bind:load` - 图片加载成功
- `bind:error` - 图片加载失败

---

### 2. UserAvatar - 用户头像组件

**功能特性**：
- 统一的头像显示
- 多种尺寸支持（xs, sm, md, lg, xl）
- 默认头像降级
- 点击查看大图
- 可选显示用户名

**基础用法**：
```xml
<user-avatar user="{{user}}" />
```

**完整配置**：
```xml
<user-avatar
  user="{{user}}"
  size="xl"
  show-name="{{true}}"
  clickable="{{true}}"
  shape="circle"
  bind:tap="handleAvatarTap"
/>
```

**属性说明**：

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| user | Object/String | null | 用户对象或头像URL |
| size | String | 'md' | 尺寸（xs/sm/md/lg/xl） |
| showName | Boolean | false | 是否显示用户名 |
| clickable | Boolean | false | 是否可点击 |
| shape | String | 'circle' | 形状（circle/square） |
| className | String | '' | 自定义类名 |

**尺寸对照**：
- `xs`: 48rpx
- `sm`: 64rpx
- `md`: 80rpx
- `lg`: 120rpx
- `xl`: 160rpx

**事件**：
- `bind:tap` - 点击事件

---

### 3. ImageUploader - 图片上传组件

**功能特性**：
- 自动压缩（质量80%）
- 上传进度显示
- 多图上传支持
- 图片预览和删除
- 统一的错误处理

**基础用法**：
```xml
<image-uploader
  type="avatar"
  bind:change="handleChange"
/>
```

**完整配置**：
```xml
<image-uploader
  type="cover"
  max-count="{{9}}"
  value="{{images}}"
  aspect-ratio="{{1.91}}"
  disabled="{{false}}"
  show-tip="{{true}}"
  bind:change="handleChange"
/>
```

**属性说明**：

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| type | String | 'general' | 图片类型（avatar/cover/content/general） |
| maxCount | Number | 1 | 最大数量 |
| value | Array | [] | 已有图片数组 |
| aspectRatio | Number | 0 | 宽高比（用于裁剪） |
| disabled | Boolean | false | 是否禁用 |
| showTip | Boolean | false | 是否显示提示 |

**类型配置**：
- `avatar`: 头像（800x800）
- `cover`: 封面（1200x630）
- `content`: 内容图片（1200x1200）
- `general`: 通用图片（1200x1200）

**事件**：
- `bind:change` - 图片变化事件

**事件参数**：
```javascript
{
  images: [
    {
      url: 'https://...',
      compressed_url: 'https://...',
      size_variants: {
        thumbnail: 'https://...',
        small: 'https://...',
        medium: 'https://...'
      }
    }
  ]
}
```

---

## 使用示例

### 示例1：显示博客封面

```xml
<optimized-image
  src="{{blog.cover_image}}"
  preferred-size="large"
  mode="aspectFill"
  aspect-ratio="{{1.91}}"
  lazy-load="{{true}}"
/>
```

### 示例2：显示作者信息

```xml
<user-avatar
  user="{{blog.author}}"
  size="md"
  show-name="{{true}}"
  bind:tap="handleAuthorTap"
/>
```

### 示例3：上传头像

```xml
<image-uploader
  type="avatar"
  max-count="{{1}}"
  value="{{avatarImages}}"
  bind:change="handleAvatarChange"
/>
```

```javascript
Page({
  data: {
    avatarImages: []
  },
  
  handleAvatarChange(e) {
    const { images } = e.detail
    this.setData({ avatarImages: images })
    
    // 更新用户头像
    if (images.length > 0) {
      this.updateUserAvatar(images[0].compressed_url)
    }
  }
})
```

### 示例4：发布动态（多图）

```xml
<image-uploader
  type="content"
  max-count="{{9}}"
  value="{{images}}"
  show-tip="{{true}}"
  bind:change="handleImagesChange"
/>
```

```javascript
Page({
  data: {
    images: []
  },
  
  handleImagesChange(e) {
    const { images } = e.detail
    this.setData({ images })
  },
  
  async publishDynamic() {
    const imageUrls = this.data.images.map(img => img.compressed_url)
    
    // 发布动态
    await dynamicApi.create({
      content: this.data.content,
      images: imageUrls
    })
  }
})
```

---

## 注意事项

1. **OptimizedImage**
   - 优先使用此组件显示所有图片
   - 启用懒加载提升性能
   - 提供默认图片防止加载失败

2. **UserAvatar**
   - 统一使用此组件显示用户头像
   - 自动处理默认头像
   - 支持多种尺寸和形状

3. **ImageUploader**
   - 自动压缩图片（质量80%）
   - 显示上传进度
   - 统一错误处理

---

**文档维护者**：开发团队
**最后更新**：2026-01-29
**版本**：1.0.0
