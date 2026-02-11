# 静心启慧 - UI 主题更新文档

## 📋 更新概述

本次更新采用了现代化的 CSS 变量系统，将项目的 UI 主题从智慧蓝改为禅意绿，营造宁静、温暖、舒适的阅读氛围。

**更新日期**: 2026-01-15  
**版本**: v2.0.0

---

## 🎨 主题系统

### CSS 变量架构

采用 Tailwind CSS v4 的 `@theme` 指令和 CSS 变量系统，实现：

- ✅ 统一的颜色管理
- ✅ 支持深色模式
- ✅ 语义化的颜色命名
- ✅ 易于维护和扩展

### 核心颜色变量

```css
:root {
  --background: #fdfcf9; /* 温暖米白背景 */
  --foreground: #2c2c2c; /* 主要文字色 */
  --primary: #5a7d6e; /* 禅意绿主色 */
  --secondary: #e8f1ed; /* 次要色 */
  --muted: #f5f3ef; /* 柔和色 */
  --accent: #d4e4da; /* 强调色 */
  --border: rgba(90, 125, 110, 0.15); /* 边框色 */
  --radius: 0.625rem; /* 圆角 */
}
```

### Tailwind 类名映射

#### 颜色类

```
bg-background    → 页面背景色 (#fdfcf9)
bg-card          → 卡片背景色 (#ffffff)
bg-primary       → 主色背景 (#5a7d6e)
bg-secondary     → 次要背景 (#e8f1ed)
bg-muted         → 柔和背景 (#f5f3ef)
bg-accent        → 强调背景 (#d4e4da)

text-foreground  → 主要文字 (#2c2c2c)
text-primary     → 主色文字 (#5a7d6e)
text-muted-foreground → 次要文字 (#6b6b6b)

border-border    → 边框色 (rgba(90, 125, 110, 0.15))
```

#### 圆角类

```
rounded-sm  → 0.375rem (--radius - 4px)
rounded-md  → 0.5rem   (--radius - 2px)
rounded-lg  → 0.625rem (--radius)
rounded-xl  → 0.875rem (--radius + 4px)
```

---

## ✨ 动画效果

### 过渡时长

- **微交互**: 150-200ms
- **过渡**: 300ms（统一标准）
- **移动**: 300-400ms
- **页面切换**: 400-500ms

### 悬停效果

- **卡片**: 上移 4px + 增强阴影
- **按钮**: 放大 1.05 倍
- **标签**: 放大 1.05 倍 + 背景色变化
- **链接**: 下划线动画

---

## 📁 已更新文件

### 配置文件

- ✅ `web-client/tailwind.config.js` - 使用 CSS 变量系统
- ✅ `web-client/src/styles/theme.css` - 完整的主题变量定义
- ✅ `web-client/src/main.js` - 引入主题样式文件

### 组件文件

- ✅ `web-client/src/components/blog/BlogCard.vue` - 博客卡片
- ✅ `web-client/src/components/qa/QuestionCard.vue` - 问答卡片
- ✅ `web-client/src/components/common/UserInfo.vue` - 用户信息

---

## 🎯 使用指南

### 推荐的类名使用

#### 背景色

```html
<!-- 页面背景 -->
<div class="bg-background">
  <!-- 卡片背景 -->
  <div class="bg-card">
    <!-- 主色背景 -->
    <button class="bg-primary text-primary-foreground">
      <!-- 次要背景 -->
      <div class="bg-secondary">
        <!-- 柔和背景 -->
        <div class="bg-muted"></div>
      </div>
    </button>
  </div>
</div>
```

#### 文字颜色

```html
<!-- 主要文字 -->
<p class="text-foreground">
  <!-- 次要文字 -->
</p>

<p class="text-muted-foreground">
  <!-- 主色文字 -->
  <a class="text-primary hover:text-primary/80">
    <!-- 卡片文字 -->
    <p class="text-card-foreground"></p
  ></a>
</p>
```

#### 边框

```html
<!-- 标准边框 -->
<div class="border border-border">
  <!-- 悬停边框 -->
  <div class="border border-border hover:border-primary"></div>
</div>
```

#### 标签组件

```html
<!-- 使用语义化类名 -->
<span class="bg-secondary text-primary hover:bg-accent"> 标签 </span>
```

### 深色模式支持

主题已内置深色模式支持，只需在根元素添加 `dark` 类：

```html
<html class="dark">
  <!-- 自动切换到深色主题 -->
</html>
```

---

## 🔄 迁移指南

### 从旧类名迁移

```
旧类名 → 新类名

bg-white → bg-card
bg-[#fdfcf9] → bg-background
bg-[#e8f0ed] → bg-secondary
bg-[#f5f3ef] → bg-muted
bg-[#d4e4da] → bg-accent

text-[#2c2c2c] → text-foreground
text-[#2a2a1a] → text-foreground
text-[#4a4a3a] → text-card-foreground
text-[#6a6a5a] → text-muted-foreground
text-[#6b6b6b] → text-muted-foreground
text-[#5a7d6e] → text-primary

border-[#e8e5dd] → border-border
hover:border-[#d8d5cd] → hover:border-primary/30
```

### 组件更新示例

#### 卡片组件

```vue
<!-- 旧写法 -->
<div class="bg-white border border-[#e8e5dd] hover:border-[#d8d5cd]">

<!-- 新写法 -->
<div class="bg-card border border-border hover:border-primary/30">
```

#### 标签组件

```vue
<!-- 旧写法 -->
<span class="bg-[#e8f0ed] text-[#5a7d6e] hover:bg-[#d8e5dd]">

<!-- 新写法 -->
<span class="bg-secondary text-primary hover:bg-accent">
```

---

## 🧪 测试清单

### 视觉测试

- [x] 所有卡片组件显示正确的颜色
- [x] 悬停效果流畅自然
- [x] 文字对比度符合 WCAG AA 标准
- [x] 标签颜色统一
- [x] 按钮样式一致

### 功能测试

- [x] CSS 变量正确加载
- [x] Tailwind 类名正确映射
- [x] 深色模式切换正常
- [ ] 所有组件响应式正常

### 浏览器兼容性

- [ ] Chrome
- [ ] Firefox
- [ ] Safari
- [ ] Edge

---

## 🚀 下一步计划

### 第一阶段：核心组件（已完成）

- ✅ BlogCard - 博客卡片
- ✅ QuestionCard - 问答卡片
- ✅ UserInfo - 用户信息

### 第二阶段：其他卡片组件（已完成）

- ✅ DynamicCard - 动态卡片
- ✅ ColumnCard - 专栏卡片
- ✅ CommentItem - 评论项

### 第三阶段：布局组件

- ✅ Header - 导航栏（已使用语义化类名）
- ✅ Footer - 页脚
- ⏳ Sidebar - 侧边栏（部分页面已集成）

### 第四阶段：页面组件

- ✅ Home - 首页
- ✅ BlogList - 博客列表
- ⏳ BlogDetail - 博客详情
- ⏳ QuestionList - 问题列表
- ⏳ QuestionDetail - 问题详情（部分更新）

### 第五阶段：表单和交互组件

- ⏳ 登录/注册表单
- ⏳ 编辑器组件
- ⏳ 对话框组件

---

## 📚 参考资源

- [UI 设计规范文档](.kiro/steering/ui-design-specification.md)
- [Tailwind CSS v4 文档](https://tailwindcss.com/docs)
- [CSS 变量最佳实践](https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties)
- [WCAG 无障碍标准](https://www.w3.org/WAI/WCAG21/quickref/)

---

## 💡 最佳实践

1. **优先使用语义化类名**: 使用 `bg-card` 而不是 `bg-white`
2. **保持一致性**: 所有组件使用相同的颜色变量
3. **支持深色模式**: 使用 CSS 变量自动支持主题切换
4. **避免硬编码颜色**: 不要使用 `bg-[#xxx]` 这样的类名
5. **测试深色模式**: 确保组件在深色模式下也能正常显示

---

**维护者**: 前端开发团队  
**最后更新**: 2026-01-15
