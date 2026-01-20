# 所需图标列表

## Tab栏图标

以下图标需要放置在 `assets/icons/` 目录下：

### 首页图标
- ✅ `home.png` - 未选中状态
- ✅ `home-active.png` - 选中状态（禅意绿色 #5a7d6e）

### 发现图标
- ⚠️ `discover.png` - 未选中状态（深灰色 #6a6a5a）
- ⚠️ `discover-active.png` - 选中状态（禅意绿色 #5a7d6e）
- **建议图标**: 罗盘、探索、望远镜等图标

### 通知图标
- ✅ `notification.png` - 未选中状态
- ✅ `notification-active.png` - 选中状态（禅意绿色 #5a7d6e）

### 我的图标
- ✅ `user.png` - 未选中状态
- ✅ `user-active.png` - 选中状态（禅意绿色 #5a7d6e）

## 互动功能图标

以下图标需要放置在 `assets/icons/` 目录下：

### 点赞图标
- `heart.png` - 未点赞状态（空心）
- `heart-filled.png` - 已点赞状态（实心，红色）

### 收藏图标
- `star.png` - 未收藏状态（空心）
- `star-filled.png` - 已收藏状态（实心，金色）

### 评论图标
- `comment.png` - 评论图标
- `reply.png` - 回复图标

### 其他图标
- `close.png` - 关闭图标
- `empty-comment.png` - 评论空状态图标（可选，可以使用默认图标）

## 图标规格

- **尺寸**: 建议 64x64px 或 128x128px
- **格式**: PNG（支持透明背景）
- **颜色**: 
  - 未激活状态：灰色 (#6a6a5a)
  - 激活状态：主题色 (#5a7d6e) 或特定颜色（点赞红色、收藏金色）

## 图标来源建议

1. **Iconfont (阿里巴巴矢量图标库)**: https://www.iconfont.cn/
2. **IconPark**: https://iconpark.oceanengine.com/
3. **Feather Icons**: https://feathericons.com/
4. **Heroicons**: https://heroicons.com/

## 临时解决方案

在获取正式图标之前，可以：
1. 使用 emoji 表情作为临时图标
2. 使用纯色方块占位
3. 使用文字代替图标

## 使用示例

```xml
<!-- 点赞按钮 -->
<image 
  class="icon" 
  src="{{isLiked ? '/assets/icons/heart-filled.png' : '/assets/icons/heart.png'}}"
  mode="aspectFit"
/>

<!-- 收藏按钮 -->
<image 
  class="icon" 
  src="{{isCollected ? '/assets/icons/star-filled.png' : '/assets/icons/star.png'}}"
  mode="aspectFit"
/>

<!-- 评论按钮 -->
<image 
  class="icon" 
  src="/assets/icons/comment.png"
  mode="aspectFit"
/>
```
