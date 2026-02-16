---
inclusion: always
description: 静心启慧 UI 设计规范 - 前端开发必须遵循的设计标准
---

# 静心启慧 - UI设计规范文档

## 📖 项目概述

**项目名称**: 静心启慧  
**副标题**: 心有所静，慧有所启  
**定位**: 中国传统文化社区博客平台  
**目标用户**: 对中国传统文化感兴趣的读者和创作者

---

## 🎨 设计理念

### 核心价值观
- **静**: 简洁、宁静、专注的阅读体验
- **慧**: 智慧、启发、深度的内容呈现
- **雅**: 优雅、传统、文化的视觉表达

### 设计原则
1. **内容至上**: 设计服务于内容，不喧宾夺主
2. **东方美学**: 融合传统中国美学元素
3. **现代简约**: 保持现代化的用户体验
4. **阅读友好**: 优化长文阅读体验

---

## 🎭 视觉风格

### 主风格定位
**E-Ink / Paper（纸质感）+ Minimalism（极简主义）**

#### 风格特点
- 纸质感的阅读体验，营造传统书卷气息
- 高对比度，适合长时间阅读
- 无干扰的设计，让用户专注于内容
- 留白充足，呼吸感强

#### 适用场景
- 博客文章详情页
- 专栏内容展示
- 问答详情页
- 个人主页

---

## 🔤 字体系统

### 字体选择

#### 标题字体
**Noto Serif TC（思源宋体繁体）**
- 用途: 页面标题、文章标题、章节标题
- 权重: 400 (Regular), 500 (Medium), 600 (SemiBold), 700 (Bold)
- 特点: 优雅的衬线字体，传统与现代结合

#### 正文字体
**Noto Sans TC（思源黑体繁体）**
- 用途: 正文内容、导航菜单、按钮文字、表单标签
- 权重: 300 (Light), 400 (Regular), 500 (Medium), 700 (Bold)
- 特点: 清晰易读的无衬线字体，适合屏幕阅读

### 字体使用规范

#### 字号层级

| 用途 | 字号 | 行高 | 字重 | Tailwind类 |
|------|------|------|------|-----------|
| 页面主标题 | 48px | 1.2 | 700 | text-5xl font-bold font-serif |
| 一级标题 | 36px | 1.3 | 600 | text-4xl font-semibold font-serif |
| 二级标题 | 30px | 1.4 | 600 | text-3xl font-semibold font-serif |
| 三级标题 | 24px | 1.4 | 500 | text-2xl font-medium font-serif |
| 四级标题 | 20px | 1.5 | 500 | text-xl font-medium font-serif |
| 正文大 | 18px | 1.8 | 400 | text-lg leading-relaxed |
| 正文标准 | 16px | 1.8 | 400 | text-base leading-relaxed |
| 正文小 | 14px | 1.6 | 400 | text-sm leading-normal |
| 辅助文字 | 12px | 1.5 | 300 | text-xs font-light |

#### 字体颜色
| 用途 | 颜色值 | Tailwind类 |
|------|--------|-----------|
| 主要文字 | #2c2c2c | text-foreground |
| 次要文字 | #4a4a3a | text-card-foreground |
| 辅助文字 | #6a6a5a | text-muted-foreground |
| 禁用文字 | #9a9a8a | text-muted-foreground/70 |
| 链接文字 | #5a7d6e | text-primary |
| 链接悬停 | #3a5d4e | hover:text-primary/80 |

---

## 🎨 色彩系统

### CSS变量架构

采用现代化的CSS变量系统，实现统一的颜色管理和主题支持：

```css
:root {
  --background: #fdfcf9;        /* 温暖米白背景 */
  --foreground: #2c2c2c;        /* 主要文字色 */
  --primary: #5a7d6e;           /* 禅意绿主色 */
  --secondary: #e8f1ed;         /* 次要色 */
  --muted: #f5f3ef;             /* 柔和色 */
  --accent: #d4e4da;            /* 强调色 */
  --border: rgba(90, 125, 110, 0.15); /* 边框色 */
  --radius: 0.625rem;           /* 圆角 */
}
```

### Tailwind类名映射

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

### 主色调

#### Primary（主色 - 禅意绿）
```
主色: #5a7d6e (柔和绿)
浅色: #7a9d8e (浅绿)
深色: #3a5d4e (深绿)
极浅: #e8f0ed (极浅绿)
```
- 用途: 主要按钮、链接、重要信息标识
- 寓意: 宁静、自然、禅意、生机

#### Secondary（辅助色 - 温润灰）
```
主色: #8a8a7a (温润灰)
浅色: #aaa99a (浅灰)
深色: #6a6a5a (深灰)
```
- 用途: 次要按钮、边框、分隔线
- 寓意: 平和、内敛、稳重

#### CTA（行动召唤色 - 雅致金）
```
主色: #c9a961 (雅致金)
浅色: #d9b981 (浅金)
深色: #a98941 (深金)
```
- 用途: 重要操作按钮、特别提示
- 寓意: 启发、智慧、点睛

### 功能色

#### Success（成功 - 翠绿）
```
主色: #5a9d7a (翠绿)
背景: #e8f5ed (浅翠绿)
```

#### Warning（警告 - 琥珀）
```
主色: #d9a961 (琥珀)
背景: #faf3e7 (浅琥珀)
```

#### Error（错误 - 朱红）
```
主色: #d97a6a (朱红)
背景: #fae8e5 (浅朱红)
```

#### Info（信息 - 青蓝）
```
主色: #6a8d9d (青蓝)
背景: #e8f0f3 (浅青蓝)
```

### 中性色

#### 背景色
```
米白色: #fdfcf9 (温暖米白)
纯白色: #FFFFFF
浅米背景: #f9f6f0 (浅米)
深米背景: #f0ede5 (深米)
```

#### 文字色
```
墨色（主要文字）: #2a2a1a (深墨)
深灰（次要文字）: #4a4a3a (深灰)
中灰（辅助文字）: #6a6a5a (中灰)
浅灰（禁用文字）: #9a9a8a (浅灰)
```

#### 边框色
```
主边框: #e8e5dd (米色边框)
次边框: #f0ede5 (浅米边框)
深边框: #d8d5cd (深米边框)
```

### 色彩使用原则

1. **60-30-10 原则**
   - 60%: 背景色（米白色、纯白）
   - 30%: 主色调（禅意绿）
   - 10%: 强调色（雅致金）

2. **对比度要求**
   - 正文文字与背景对比度 ≥ 4.5:1 (WCAG AA)
   - 大号文字与背景对比度 ≥ 3:1
   - 交互元素对比度 ≥ 3:1

3. **禅意氛围营造**
   - 使用柔和的绿色系营造宁静感
   - 米白色背景提供温暖舒适的阅读体验
   - 避免使用高饱和度颜色，保持整体和谐
   - 通过色彩层次引导用户视线

4. **主题一致性**
   - 优先使用语义化类名（如 `bg-card`, `text-foreground`）
   - 避免硬编码颜色值
   - 使用CSS变量自动适配深色模式
   - 所有组件保持统一的色彩风格

---

## 📐 布局系统

### 网格系统

#### 容器宽度

```
最大宽度: 1280px (max-w-7xl)
内容宽度: 1024px (max-w-5xl)
阅读宽度: 768px (max-w-3xl)
窄内容: 640px (max-w-2xl)
```

#### 响应式断点
```javascript
// Tailwind 默认断点
sm: 640px   // 手机横屏、小平板
md: 768px   // 平板
lg: 1024px  // 笔记本
xl: 1280px  // 桌面
2xl: 1536px // 大屏幕
```

#### 间距系统
```
基础单位: 4px (0.25rem)

常用间距:
xs:  4px  (space-1)   - 紧密元素
sm:  8px  (space-2)   - 相关元素
md:  16px (space-4)   - 组件内部
lg:  24px (space-6)   - 组件之间
xl:  32px (space-8)   - 区块之间
2xl: 48px (space-12)  - 大区块
3xl: 64px (space-16)  - 页面区域
```

---

## 🧩 组件规范

### 导航栏 (Navbar)

#### 桌面端
- 高度: 64px
- 背景: 半透明卡片背景 (bg-card/90) + 毛玻璃效果 (backdrop-blur-md)
- 位置: 固定顶部 (fixed top-0)
- 阴影: 轻微阴影 (shadow-sm)
- 内容: Logo + 导航菜单 + 搜索 + 用户菜单

#### 移动端
- 高度: 56px
- 汉堡菜单: 右上角
- 抽屉式侧边栏

### 按钮 (Button)

#### 主要按钮 (Primary)
```html
<button class="px-6 py-2.5 bg-primary text-primary-foreground rounded-lg 
               hover:bg-primary/90 active:bg-primary/80
               transition-all duration-300 ease-in-out
               transform hover:scale-105
               font-medium text-base shadow-sm hover:shadow-md">
  确认
</button>
```

#### 次要按钮 (Secondary)
```html
<button class="px-6 py-2.5 bg-card text-card-foreground rounded-lg
               border border-border
               hover:bg-muted hover:border-primary/30
               active:bg-muted/80
               transition-all duration-300 ease-in-out
               font-medium text-base">
  取消
</button>
```

#### 按钮尺寸
| 尺寸 | 高度 | 水平内边距 | 字号 | Tailwind类 |
|------|------|-----------|------|-----------|
| 小 | 32px | 12px | 14px | px-3 py-2 text-sm |
| 中 | 40px | 24px | 16px | px-6 py-2.5 text-base |
| 大 | 48px | 32px | 18px | px-8 py-3 text-lg |

### 卡片 (Card)

#### 基础卡片
```html
<div class="bg-card rounded-xl shadow-sm border border-border
            hover:shadow-lg hover:border-primary/30
            transition-all duration-300 ease-in-out
            transform hover:-translate-y-1
            overflow-hidden">
  <!-- 卡片内容 -->
</div>
```

### 表单元素

#### 输入框 (Input)
```html
<input type="text" 
       class="w-full px-4 py-2.5 
              bg-background border border-border rounded-lg
              focus:border-primary focus:ring-2 focus:ring-primary/10
              transition-all duration-300 ease-in-out
              text-base text-foreground
              placeholder:text-muted-foreground"
       placeholder="请输入...">
```

#### 标签 (Label)
```html
<label class="block text-sm font-medium text-card-foreground mb-2">
  用户名
</label>
```

### 标签 (Tag)

#### 分类标签
```html
<span class="inline-flex items-center px-3 py-1
             bg-secondary text-primary rounded-full
             text-xs font-medium
             hover:bg-accent transition-all duration-300 ease-in-out
             transform hover:scale-105
             cursor-pointer">
  传统文化
</span>
```

#### 状态标签
```html
<!-- 成功 -->
<span class="px-2 py-1 bg-success text-success-foreground rounded text-xs">
  已发布
</span>

<!-- 警告 -->
<span class="px-2 py-1 bg-warning text-warning-foreground rounded text-xs">
  草稿
</span>

<!-- 错误 -->
<span class="px-2 py-1 bg-destructive text-destructive-foreground rounded text-xs">
  已删除
</span>
```

---

## ✨ 动画与交互

### 动画原则

1. **有目的的动画**: 每个动画都应该有明确的目的
2. **快速响应**: 交互反馈应在 100ms 内开始
3. **自然流畅**: 使用缓动函数模拟物理运动
4. **尊重用户偏好**: 支持 prefers-reduced-motion

### 动画时长

| 动画类型 | 时长 | 用途 |
|---------|------|------|
| 微交互 | 150-200ms | 按钮点击、开关切换 |
| 过渡 | 300ms | 颜色变化、透明度 |
| 移动 | 300-400ms | 元素位移、展开收起、悬停效果 |
| 页面切换 | 400-500ms | 路由切换、模态框 |

### 缓动函数

```css
/* 进入动画 - 从慢到快 */
transition-timing-function: ease-out;

/* 退出动画 - 从快到慢 */
transition-timing-function: ease-in;

/* 双向动画 - 两端慢中间快（推荐用于悬停效果）*/
transition-timing-function: ease-in-out;
```

### 常用动画效果

```css
/* 卡片悬停效果 */
.card {
  transition: all 0.3s ease-in-out;
}
.card:hover {
  transform: translateY(-4px);
  box-shadow: 0 10px 25px rgba(90, 125, 110, 0.15);
}

/* 按钮悬停效果 */
.button {
  transition: all 0.3s ease-in-out;
}
.button:hover {
  transform: scale(1.05);
  box-shadow: 0 4px 12px rgba(90, 125, 110, 0.2);
}

/* 链接悬停效果 */
.link {
  transition: color 0.3s ease-in-out;
  position: relative;
}
.link::after {
  content: '';
  position: absolute;
  bottom: -2px;
  left: 0;
  width: 0;
  height: 2px;
  background: #5a7d6e;
  transition: width 0.3s ease-in-out;
}
.link:hover::after {
  width: 100%;
}
```

---

## 📱 响应式设计

### 移动优先策略

从小屏幕开始设计，逐步增强到大屏幕。

### 断点使用指南

#### 手机 (< 640px)
- 单列布局
- 汉堡菜单
- 全宽卡片
- 简化导航

#### 平板 (640px - 1024px)
- 2列网格
- 侧边栏可选
- 展开部分导航

#### 桌面 (> 1024px)
- 3列网格
- 完整侧边栏
- 完整导航
- 悬停效果

### 响应式组件示例

#### 响应式网格
```html
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  <!-- 卡片内容 -->
</div>
```

#### 响应式导航
```html
<nav class="hidden md:flex space-x-6">
  <!-- 桌面导航 -->
</nav>
<button class="md:hidden">
  <!-- 移动菜单按钮 -->
</button>
```

---

## ♿ 无障碍设计

### WCAG 2.1 AA 标准

#### 色彩对比度
- 正文文字: 至少 4.5:1
- 大号文字 (18px+): 至少 3:1
- 图形和UI组件: 至少 3:1

#### 键盘导航
```html
<!-- 可聚焦元素 -->
<button class="focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">
  按钮
</button>
```

#### 语义化HTML
```html
<!-- 使用正确的HTML标签 -->
<header>...</header>
<nav>...</nav>
<main>...</main>
<article>...</article>
<aside>...</aside>
<footer>...</footer>
```

---

## 🖼️ 图标系统

### 图标库选择

**Heroicons** (推荐)
- 风格: 简洁、现代
- 类型: Outline（线性）、Solid（实心）
- 尺寸: 24x24px (默认)

### 图标使用规范

#### 尺寸标准
```
小: 16px (w-4 h-4)   - 文字旁图标
中: 20px (w-5 h-5)   - 按钮图标
大: 24px (w-6 h-6)   - 导航图标
特大: 32px (w-8 h-8) - 功能图标
```

### 禁止使用

❌ **不要使用 Emoji 作为功能图标**

---

## 📸 图片规范

### 图片尺寸

#### 封面图
- 博客封面: 1200x630px (1.91:1)
- 专栏封面: 1200x400px (3:1)
- 用户头像: 200x200px (1:1)

#### 缩略图
- 列表缩略图: 400x300px (4:3)
- 卡片缩略图: 600x400px (3:2)

### 图片优化

#### 格式选择
- 照片: WebP (备选 JPEG)
- 插图: WebP (备选 PNG)
- 图标: SVG

#### 懒加载
```html
<img src="..." alt="..." loading="lazy">
```

---

## ✅ 设计检查清单

### 视觉质量
- [ ] 使用正确的字体（Noto Serif TC / Noto Sans TC）
- [ ] 文字颜色对比度符合 WCAG AA 标准
- [ ] 使用 SVG 图标，不使用 Emoji
- [ ] 图片有合适的 alt 文本
- [ ] 阴影和圆角使用一致

### 交互体验
- [ ] 所有可点击元素有 cursor-pointer
- [ ] 悬停状态有视觉反馈
- [ ] 过渡动画流畅（200-300ms）
- [ ] 键盘导航可用
- [ ] 聚焦状态清晰可见

### 响应式
- [ ] 在 320px 宽度下可用
- [ ] 在 768px 断点正常显示
- [ ] 在 1024px 断点正常显示
- [ ] 在 1440px 断点正常显示
- [ ] 无横向滚动条

### 无障碍
- [ ] 使用语义化 HTML 标签
- [ ] 表单元素有对应的 label
- [ ] 图片有 alt 属性
- [ ] 支持 prefers-reduced-motion
- [ ] 颜色不是唯一的信息传达方式

### 性能
- [ ] 图片使用懒加载
- [ ] 使用 WebP 格式（带降级）
- [ ] CSS 动画使用 transform 和 opacity
- [ ] 避免不必要的重排和重绘

---

## 📱 小程序登录页面设计规范

### 设计理念

小程序登录页面采用**禅意美学**设计，体现"静心启慧"的品牌理念，营造宁静、优雅、专注的用户体验。

### 核心设计元素

#### 1. 禅意背景

**水墨效果**:
- 使用径向渐变模拟水墨晕染效果
- 颜色: `rgba(90, 125, 110, 0.06)` 到透明
- 动画: 20秒缓慢浮动，营造流动感

**竹叶装饰**:
- 简约的竹叶形状，使用渐变色
- 颜色: `rgba(90, 125, 110, 0.08)` 到 `rgba(90, 125, 110, 0.02)`
- 动画: 8秒轻微摇摆，模拟微风吹拂

#### 2. Logo设计

**禅意符号**:
- 圆形容器，直径: 160rpx
- 背景: 白色到浅米色渐变
- 内圈边框: 2rpx，颜色 `rgba(90, 125, 110, 0.15)`
- 中心文字: "禅"字，72rpx，禅意绿色
- 阴影: 柔和的外阴影和内阴影，营造纸质感

#### 3. 标题设计

**主标题**:
- 字体: Noto Serif TC (思源宋体)
- 字号: 64rpx
- 字重: 600 (SemiBold)
- 字间距: 8rpx
- 颜色: #2c2c2c
- 文字阴影: 轻微阴影增强层次感

**副标题**:
- 字号: 28rpx
- 字重: 300 (Light)
- 字间距: 4rpx
- 颜色: #6a6a5a

**标题装饰**:
- 两条渐变线 + 中心圆点
- 线条: 60rpx × 2rpx，渐变色
- 圆点: 8rpx，实心禅意绿

#### 4. 登录卡片

**卡片样式**:
- 背景: 纯白色 #ffffff
- 圆角: 24rpx
- 边框: 1rpx，`rgba(90, 125, 110, 0.08)`
- 阴影: 双层阴影，营造纸质感
- 内边距: 56rpx 48rpx

**四角装饰**:
- 尺寸: 32rpx × 32rpx
- 边框: 2rpx，`rgba(90, 125, 110, 0.15)`
- 位置: 距离边缘 16rpx
- 样式: L形边框，增强传统美感

#### 5. 登录方式切换

**Tab设计**:
- 字号: 32rpx
- 未选中: #9a9a8a，字重 400
- 选中: #5a7d6e，字重 500
- 分隔符: 竖线 "|"，颜色 #e8e5dd

**下划线指示器**:
- 宽度: 48rpx
- 高度: 4rpx
- 样式: 渐变色，两端透明
- 动画: 0.3秒滑入效果

#### 6. 输入框设计

**容器样式**:
- 背景: #f9f6f0 (浅米色)
- 圆角: 48rpx (完全圆角)
- 边框: 2rpx 透明
- 聚焦时: 白色背景 + 禅意绿边框 + 外发光

**图标设计**:
- 尺寸: 56rpx × 56rpx
- 文字图标: "账"、"密"
- 字号: 28rpx
- 颜色: #5a7d6e
- 字体: Noto Serif TC

**输入框**:
- 高度: 88rpx
- 字号: 28rpx
- 颜色: #2c2c2c
- 占位符: #9a9a8a，26rpx

**密码切换**:
- 文字: "显" / "隐"
- 字号: 24rpx
- 颜色: #5a7d6e
- 字体: Noto Serif TC

#### 7. 按钮设计

**主按钮样式**:
- 尺寸: 100% × 96rpx
- 圆角: 48rpx (完全圆角)
- 背景: 渐变色 `linear-gradient(135deg, #5a7d6e 0%, #4a6d5e 100%)`
- 文字: 白色，32rpx，字重 500
- 阴影: `0 8rpx 24rpx rgba(90, 125, 110, 0.25)`
- 字间距: 2rpx

**按钮状态**:
- 悬停: 缩小到 0.98，阴影减弱
- 禁用: 灰色渐变，透明度 0.6，无阴影

**微信登录图标**:
- 尺寸: 96rpx × 96rpx
- 背景: 渐变色 `linear-gradient(135deg, #e8f1ed 0%, #d4e4da 100%)`
- 文字: "微"，48rpx，禅意绿色
- 阴影: 柔和阴影

#### 8. 分隔线设计

**禅意分隔线**:
- 线条: 渐变色，两端透明
- 高度: 1rpx
- 中心文字: "或"，24rpx，#9a9a8a
- 间距: 上下 48rpx

#### 9. Toast提示

**容器样式**:
- 背景: `rgba(217, 122, 106, 0.95)`
- 圆角: 48rpx
- 内边距: 24rpx 40rpx
- 阴影: `0 8rpx 24rpx rgba(217, 122, 106, 0.3)`
- 毛玻璃效果: `backdrop-filter: blur(8rpx)`

**图标设计**:
- 尺寸: 40rpx × 40rpx
- 文字: "!"
- 背景: `rgba(255, 255, 255, 0.2)`
- 圆形

**动画效果**:
- 进入: 从上方滑入，0.3秒
- 显示: 淡入效果

#### 10. 底部装饰

**禅意图案**:
- 三个圆点，间距 16rpx
- 尺寸: 8rpx × 8rpx
- 颜色: `rgba(90, 125, 110, 0.3)`
- 动画: 依次脉动，2秒循环

### 动画规范

#### 页面进入动画
```css
@keyframes sectionFade {
  from {
    opacity: 0;
    transform: translateY(16rpx);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
```
- 时长: 0.4秒
- 缓动: ease

#### 背景浮动动画
```css
@keyframes float {
  0%, 100% {
    transform: translate(0, 0) scale(1);
  }
  50% {
    transform: translate(20rpx, -20rpx) scale(1.05);
  }
}
```
- 时长: 20秒
- 缓动: ease-in-out
- 循环: 无限

#### 竹叶摇摆动画
```css
@keyframes sway {
  0%, 100% {
    transform: rotate(var(--rotate)) translateX(0);
  }
  50% {
    transform: rotate(calc(var(--rotate) + 5deg)) translateX(10rpx);
  }
}
```
- 时长: 8秒
- 缓动: ease-in-out
- 循环: 无限

### 交互规范

#### 按钮交互
- 点击: 缩小到 0.98，阴影减弱
- 过渡: 0.3秒 ease
- 禁用: 灰色，透明度 0.6

#### 输入框交互
- 聚焦: 白色背景 + 禅意绿边框 + 外发光
- 过渡: 0.3秒 ease
- 占位符: 浅灰色

#### Tab切换
- 下划线: 0.3秒滑入动画
- 文字: 颜色和字重变化
- 过渡: 0.3秒 ease

### 响应式设计

#### 小屏幕适配 (< 375px)
- 减小内边距: 32rpx
- 减小标题字号: 56rpx
- 减小按钮高度: 88rpx

#### 大屏幕适配 (> 414px)
- 增加卡片最大宽度: 600rpx
- 居中显示

### 无障碍设计

#### 颜色对比度
- 主要文字: #2c2c2c on #ffffff (对比度 > 7:1)
- 次要文字: #6a6a5a on #ffffff (对比度 > 4.5:1)
- 按钮文字: #ffffff on #5a7d6e (对比度 > 4.5:1)

#### 触摸目标
- 最小尺寸: 88rpx × 88rpx
- 按钮高度: 96rpx
- 输入框高度: 88rpx

#### 焦点状态
- 输入框: 明显的边框和外发光
- 按钮: 缩放和阴影变化
- 链接: 颜色变化

### 实施检查清单

- [x] 禅意背景效果（水墨、竹叶）
- [x] Logo禅意符号设计
- [x] 标题和装饰线
- [x] 登录卡片纸质感
- [x] 四角装饰
- [x] Tab切换下划线动画
- [x] 输入框圆角设计
- [x] 文字图标（账、密、显、隐）
- [x] 按钮渐变和阴影
- [x] 微信登录图标
- [x] 禅意分隔线
- [x] Toast提示设计
- [x] 底部装饰图案
- [x] 所有动画效果
- [x] 响应式适配
- [x] 无障碍支持

---

**文档维护**: 前端开发团队  
**最后更新**: 2026-01-29  
**版本**: 2.1.0

---

## 🎨 设计更新说明 (v2.0.0)

### 主要变更

1. **CSS变量系统实现**
   - 引入现代化CSS变量架构，支持主题切换
   - 实现语义化颜色命名，便于维护和扩展
   - 统一的圆角和间距系统
   - 支持深色模式自动适配

2. **色彩系统全面升级**
   - 主色调从智慧蓝改为禅意绿 (#5a7d6e)
   - 背景色从纸白色改为温暖米白色 (#fdfcf9)
   - 辅助色采用温润灰系，更加柔和
   - 强调色使用雅致金，提升品质感

3. **语义化类名体系**
   - 背景：`bg-card`, `bg-background`, `bg-primary`
   - 文字：`text-foreground`, `text-primary`, `text-muted-foreground`
   - 边框：`border-border`
   - 所有组件统一使用语义化类名

4. **动画效果增强**
   - 统一使用 300ms 过渡时长
   - 添加 ease-in-out 缓动函数
   - 卡片悬停时上移 4px 并增加阴影
   - 按钮悬停时放大 1.05 倍
   - 链接悬停时显示下划线动画

5. **组件设计规范更新**
   - 导航栏使用半透明卡片背景
   - 按钮添加悬停缩放效果
   - 输入框聚焦状态优化
   - 标签组件统一设计语言

6. **视觉体验优化**
   - 营造宁静禅意的氛围
   - 提供温暖舒适的阅读体验
   - 增强交互反馈的流畅性
   - 保持整体和谐统一

7. **响应式设计**
   - 完全支持桌面和移动端
   - 流畅的过渡动画
   - 卡片式布局清晰美观
   - 统一的组件交互体验
