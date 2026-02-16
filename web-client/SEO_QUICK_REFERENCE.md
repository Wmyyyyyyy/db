# SEO 快速参考卡片

## 🚀 立即开始

### 1. 安装依赖

```bash
cd web-client
npm install
```

### 2. 测试开发环境

```bash
npm run dev
```

打开浏览器 → F12 → Elements → 查看 `<head>` 标签

### 3. 构建生产版本

```bash
npm run build
```

### 4. 验证效果

```bash
cat dist/index.html | grep "<title>"
npm run preview
```

---

## 📝 在页面中使用 SEO

### 静态页面（列表页、首页）

```vue
<script setup>
  import { useHead } from '@vueuse/head'
  import { useSEO } from '@/utils/seo'

  useHead(
    useSEO({
      title: '页面标题',
      description: '页面描述（120-160字符）',
      keywords: '关键词1,关键词2,关键词3',
      url: '/page-url',
    })
  )
</script>
```

### 动态页面（详情页）

```vue
<script setup>
  import { ref, computed } from 'vue'
  import { useHead } from '@vueuse/head'
  import { generateBlogSEO } from '@/utils/seo'

  const blog = ref(null)

  // 动态 SEO
  const seoData = computed(() => generateBlogSEO(blog.value))
  useHead(seoData)

  // 加载数据
  const loadBlog = async () => {
    // ... 加载逻辑
    blog.value = response.data
  }
</script>
```

---

## 🎯 需要添加 SEO 的页面

### ✅ 已完成

- [x] 首页 (`Home.vue`)
- [x] 博客详情页 (`BlogDetail.vue`)

### ⏳ 待完成（推荐）

- [ ] 博客列表页 (`BlogList.vue`)
- [ ] 问答列表页 (`QuestionList.vue`)
- [ ] 专栏列表页 (`ColumnList.vue`)
- [ ] 问答详情页 (`QuestionDetail.vue`)
- [ ] 专栏详情页 (`ColumnDetail.vue`)
- [ ] 用户主页 (`Profile.vue`)

### ❌ 不需要

- 登录页
- 注册页
- 设置页
- 通知页

---

## 🔧 可用的 SEO 函数

### 基础函数

```javascript
import { useSEO } from '@/utils/seo'

useSEO({
  title: '标题',
  description: '描述',
  keywords: '关键词',
  image: '/image.jpg',
  url: '/page',
})
```

### 专用函数

```javascript
import {
  generateBlogSEO, // 博客 SEO
  generateQuestionSEO, // 问答 SEO
  generateColumnSEO, // 专栏 SEO
  generateUserSEO, // 用户 SEO
  generateSearchSEO, // 搜索 SEO
} from '@/utils/seo'

// 使用示例
const seoData = computed(() => generateBlogSEO(blog.value))
useHead(seoData)
```

---

## 📊 验证工具

### 在线工具

1. **Google Rich Results Test**
   https://search.google.com/test/rich-results

2. **Facebook Debugger**
   https://developers.facebook.com/tools/debug/

3. **Twitter Card Validator**
   https://cards-dev.twitter.com/validator

4. **PageSpeed Insights**
   https://pagespeed.web.dev/

### 命令行

```bash
# 查看 HTML 源码
cat dist/index.html | grep "<title>"
cat dist/index.html | grep "<meta"

# 模拟爬虫
curl -A "Googlebot" http://localhost:4173/
```

---

## 🎓 SEO 最佳实践

### 标题

- ✅ 长度: 50-60 字符
- ✅ 包含关键词和品牌名
- ✅ 描述性强

```javascript
// ✅ 好
title: '如何学习 Vue3 - 静心启慧'

// ❌ 不好
title: '文章详情'
```

### 描述

- ✅ 长度: 120-160 字符
- ✅ 包含关键词
- ✅ 吸引点击

```javascript
// ✅ 好
description: '本文详细介绍了 Vue3 的核心特性，包括 Composition API、响应式系统等，适合初学者和进阶开发者。'

// ❌ 不好
description: '文章内容'
```

### 关键词

- ✅ 3-5 个相关关键词
- ✅ 与内容相关
- ✅ 包含长尾关键词

```javascript
// ✅ 好
keywords: 'Vue3,Composition API,前端开发,JavaScript,教程'

// ❌ 不好
keywords: '文章,内容,详情'
```

---

## 🐛 常见问题

### Q: 开发环境看不到 meta 标签？

**A**: 打开浏览器开发者工具 → Elements → 查看 `<head>`

### Q: npm install 失败？

**A**:

```bash
# 关闭占用文件的程序，然后重试
npm install

# 或强制安装
npm install --force
```

### Q: sitemap.xml 没有生成？

**A**:

```bash
# 手动运行生成脚本
node scripts/generate-sitemap.js
```

---

## 📚 完整文档

- **快速开始**: `QUICK_START_SEO.md`
- **简化实施**: `SIMPLE_SEO_IMPLEMENTATION.md`
- **完整指南**: `PRERENDERING_IMPLEMENTATION_GUIDE.md`
- **实施报告**: `SEO_IMPLEMENTATION_COMPLETE.md`

---

## 🎉 完成清单

- [x] 安装 `@vueuse/head`
- [x] 更新 `main.js`
- [x] 创建 SEO 工具函数
- [x] 在首页添加 SEO
- [x] 在博客详情页添加 SEO
- [x] 创建 `robots.txt`
- [x] 创建 Sitemap 脚本
- [ ] 运行 `npm install`
- [ ] 在其他页面添加 SEO
- [ ] 构建并测试
- [ ] 部署到生产环境
- [ ] 提交到搜索引擎

---

**记住**: SEO 是一个持续优化的过程，不是一次性的工作！
