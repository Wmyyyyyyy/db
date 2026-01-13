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
| 主要文字 | #1E293B | text-slate-800 |
| 次要文字 | #475569 | text-slate-600 |
| 辅助文字 | #64748B | text-slate-500 |
| 禁用文字 | #94A3B8 | text-slate-400 |
| 链接文字 | #3B82F6 | text-blue-500 |
| 链接悬停 | #2563EB | hover:text-blue-600 |

---

## 🎨 色彩系统

### 主色调

#### Primary（主色 - 智慧蓝）
```
主色: #3B82F6 (Blue 500)
浅色: #60A5FA (Blue 400)
深色: #2563EB (Blue 600)
极浅: #DBEAFE (Blue 100)
```
- 用途: 主要按钮、链接、重要信息标识
- 寓意: 智慧、启发、深度

#### Secondary（辅助色 - 宁静灰）
```
主色: #64748B (Slate 500)
浅色: #94A3B8 (Slate 400)
深色: #475569 (Slate 600)
```
- 用途: 次要按钮、边框、分隔线
- 寓意: 平静、内敛、稳重

#### CTA（行动召唤色 - 点睛橙）
```
主色: #F97316 (Orange 500)
浅色: #FB923C (Orange 400)
深色: #EA580C (Orange 600)
```
- 用途: 重要操作按钮、特别提示
- 寓意: 启发、行动、突破

### 功能色

#### Success（成功 - 绿）
```
主色: #10B981 (Emerald 500)
背景: #D1FAE5 (Emerald 100)
```

#### Warning（警告 - 黄）
```
主色: #F59E0B (Amber 500)
背景: #FEF3C7 (Amber 100)
```

#### Error（错误 - 红）
```
主色: #EF4444 (Red 500)
背景: #FEE2E2 (Red 100)
```

#### Info（信息 - 蓝）
```
主色: #3B82F6 (Blue 500)
背景: #DBEAFE (Blue 100)
```

### 中性色

#### 背景色
```
纸白色: #F8FAFC (Slate 50)
纯白色: #FFFFFF
浅灰背景: #F1F5F9 (Slate 100)
深灰背景: #E2E8F0 (Slate 200)
```

#### 文字色
```
墨色（主要文字）: #1E293B (Slate 800)
深灰（次要文字）: #475569 (Slate 600)
中灰（辅助文字）: #64748B (Slate 500)
浅灰（禁用文字）: #94A3B8 (Slate 400)
```

#### 边框色
```
主边框: #E2E8F0 (Slate 200)
次边框: #F1F5F9 (Slate 100)
深边框: #CBD5E1 (Slate 300)
```

### 色彩使用原则

1. **60-30-10 原则**
   - 60%: 背景色（纸白色、纯白）
   - 30%: 主色调（智慧蓝）
   - 10%: 强调色（点睛橙）

2. **对比度要求**
   - 正文文字与背景对比度 ≥ 4.5:1 (WCAG AA)
   - 大号文字与背景对比度 ≥ 3:1
   - 交互元素对比度 ≥ 3:1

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
- 背景: 半透明白色 (bg-white/90) + 毛玻璃效果 (backdrop-blur-md)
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
<button class="px-6 py-2.5 bg-blue-500 text-white rounded-lg 
               hover:bg-blue-600 active:bg-blue-700
               transition-colors duration-200
               font-medium text-base">
  确认
</button>
```

#### 次要按钮 (Secondary)
```html
<button class="px-6 py-2.5 bg-slate-100 text-slate-700 rounded-lg
               hover:bg-slate-200 active:bg-slate-300
               transition-colors duration-200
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
<div class="bg-white rounded-xl shadow-sm border border-slate-200
            hover:shadow-md transition-shadow duration-200
            overflow-hidden">
  <!-- 卡片内容 -->
</div>
```

### 表单元素

#### 输入框 (Input)
```html
<input type="text" 
       class="w-full px-4 py-2.5 
              border border-slate-300 rounded-lg
              focus:border-blue-500 focus:ring-2 focus:ring-blue-100
              transition-all duration-200
              text-base text-slate-800
              placeholder:text-slate-400"
       placeholder="请输入...">
```

#### 标签 (Label)
```html
<label class="block text-sm font-medium text-slate-700 mb-2">
  用户名
</label>
```

### 标签 (Tag)

#### 分类标签
```html
<span class="inline-flex items-center px-3 py-1
             bg-blue-50 text-blue-600 rounded-full
             text-xs font-medium
             hover:bg-blue-100 transition-colors duration-200
             cursor-pointer">
  传统文化
</span>
```

#### 状态标签
```html
<!-- 成功 -->
<span class="px-2 py-1 bg-emerald-100 text-emerald-700 rounded text-xs">
  已发布
</span>

<!-- 警告 -->
<span class="px-2 py-1 bg-amber-100 text-amber-700 rounded text-xs">
  草稿
</span>

<!-- 错误 -->
<span class="px-2 py-1 bg-red-100 text-red-700 rounded text-xs">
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
| 微交互 | 100-150ms | 按钮点击、开关切换 |
| 过渡 | 200-300ms | 颜色变化、透明度 |
| 移动 | 300-400ms | 元素位移、展开收起 |
| 页面切换 | 400-500ms | 路由切换、模态框 |

### 缓动函数

```css
/* 进入动画 - 从慢到快 */
transition-timing-function: ease-out;

/* 退出动画 - 从快到慢 */
transition-timing-function: ease-in;

/* 双向动画 - 两端慢中间快 */
transition-timing-function: ease-in-out;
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
<button class="focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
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

**文档维护**: 前端开发团队  
**最后更新**: 2024-01-05  
**版本**: 1.0.0
