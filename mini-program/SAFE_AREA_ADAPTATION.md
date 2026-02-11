# 安全区域适配说明

## 问题描述

在iPhone 12 Pro Max等刘海屏设备上，搜索框显示位置太靠上，被刘海遮挡或显示不完整。

## 解决方案

### 1. 使用 `env(safe-area-inset-top)` 适配顶部安全区域

在搜索框组件的样式中，使用CSS环境变量 `env(safe-area-inset-top)` 来自动适配不同设备的安全区域。

```css
.search-container {
  /* 基础内边距 + 安全区域高度 */
  /* 增加基础内边距，让刘海屏设备有更舒适的间距 */
  padding-top: calc(40rpx + env(safe-area-inset-top));
  padding-left: 32rpx;
  padding-right: 32rpx;
  padding-bottom: 20rpx;
}
```

### 2. 响应式适配

针对不同屏幕尺寸，调整基础内边距：

- **小屏幕** (≤375px): `padding-top: calc(32rpx + env(safe-area-inset-top))`
- **标准屏幕**: `padding-top: calc(40rpx + env(safe-area-inset-top))`
- **大屏幕** (≥414px): `padding-top: calc(48rpx + env(safe-area-inset-top))`

## 支持的设备

### 刘海屏设备
- iPhone X / XS / XS Max
- iPhone 11 / 11 Pro / 11 Pro Max
- iPhone 12 / 12 mini / 12 Pro / 12 Pro Max
- iPhone 13 / 13 mini / 13 Pro / 13 Pro Max
- iPhone 14 / 14 Plus / 14 Pro / 14 Pro Max
- iPhone 15 / 15 Plus / 15 Pro / 15 Pro Max

### 水滴屏设备
- 部分Android设备

### 普通屏幕设备
- iPhone 8 及更早机型
- iPhone SE 系列
- 其他无刘海/水滴屏的设备

## 工作原理

### `env(safe-area-inset-top)` 的值

- **刘海屏设备**: 约 44px (88rpx)
- **普通屏幕设备**: 0px

### 计算示例

以iPhone 12 Pro Max为例：

```
padding-top = 40rpx + env(safe-area-inset-top)
            = 40rpx + 88rpx
            = 128rpx (约64px)
```

这样搜索框就会自动下移，在刘海下方留出舒适的间距。

对比普通屏幕设备（如iPhone SE）：

```
padding-top = 40rpx + env(safe-area-inset-top)
            = 40rpx + 0
            = 40rpx (约20px)
```

保持合适的顶部间距。

## 测试方法

### 1. 真机测试

在不同设备上测试：
- iPhone 12 Pro Max (刘海屏)
- iPhone SE (普通屏幕)
- Android 刘海屏设备

### 2. 开发者工具测试

微信开发者工具 > 模拟器 > 选择不同机型：
- iPhone X
- iPhone 12 Pro Max
- iPhone 8

### 3. 检查要点

- ✅ 搜索框不被刘海遮挡
- ✅ 搜索框与顶部有合适的间距
- ✅ 在普通屏幕设备上显示正常
- ✅ 标签页切换正常
- ✅ 内容列表滚动正常

## 相关文件

- `mini-program/components/search-bar/search-bar.wxss` - 搜索框样式
- `mini-program/pages/index/index.wxss` - 首页样式

## 注意事项

1. **必须在 app.json 中启用安全区域**

```json
{
  "window": {
    "navigationStyle": "custom"
  }
}
```

如果使用默认导航栏，微信会自动处理安全区域，不需要手动适配。

2. **使用 calc() 函数**

必须使用 `calc()` 函数来计算 `基础值 + 安全区域值`：

```css
/* ✅ 正确 */
padding-top: calc(20rpx + env(safe-area-inset-top));

/* ❌ 错误 */
padding-top: 20rpx + env(safe-area-inset-top);
```

3. **兼容性**

`env()` 函数在不支持的设备上会被忽略，自动降级为基础值：

```css
/* 在不支持 env() 的设备上，等同于 */
padding-top: 20rpx;
```

## 其他安全区域变量

除了 `safe-area-inset-top`，还有：

- `safe-area-inset-bottom` - 底部安全区域（如iPhone的Home指示器）
- `safe-area-inset-left` - 左侧安全区域
- `safe-area-inset-right` - 右侧安全区域

## 参考资源

- [微信小程序官方文档 - 安全区域](https://developers.weixin.qq.com/miniprogram/dev/framework/view/css.html)
- [CSS env() 函数](https://developer.mozilla.org/zh-CN/docs/Web/CSS/env)
- [iPhone 安全区域尺寸](https://developer.apple.com/design/human-interface-guidelines/layout)

---

**更新时间**: 2026-02-06  
**版本**: 1.0.0
