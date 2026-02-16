<template>
  <div class="blog-editor-example">
    <h1>BlogEditor 一键排版功能示例</h1>

    <div class="example-section">
      <h2>基础使用</h2>
      <p>在编辑器中输入内容，然后点击工具栏的 ✨ 按钮进行一键排版</p>

      <BlogEditor
        v-model="content"
        placeholder="请输入博客内容..."
        height="600px"
        @change="handleContentChange"
      />

      <div class="info-panel">
        <h3>当前内容长度：{{ content.length }} 字符</h3>
        <el-button @click="loadSampleContent">加载示例内容</el-button>
        <el-button @click="clearContent">清空内容</el-button>
      </div>
    </div>

    <div class="example-section">
      <h2>快捷键</h2>
      <ul>
        <li><kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>F</kbd> (Windows/Linux)</li>
        <li><kbd>Cmd</kbd> + <kbd>Shift</kbd> + <kbd>F</kbd> (Mac)</li>
      </ul>
    </div>

    <div class="example-section">
      <h2>功能特性</h2>
      <ul>
        <li>✅ 自动调整标题层级和样式</li>
        <li>✅ 优化段落间距和行高</li>
        <li>✅ 图片居中对齐和尺寸限制</li>
        <li>✅ 代码块语法高亮</li>
        <li>✅ 引用样式美化</li>
        <li>✅ 列表缩进和间距优化</li>
        <li>✅ 响应式布局适配</li>
        <li>✅ 实时预览对比</li>
      </ul>
    </div>

    <div class="example-section">
      <h2>示例内容</h2>
      <pre><code>{{ sampleContent }}</code></pre>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import BlogEditor from './BlogEditor.vue'
import { ElButton } from 'element-plus'

const content = ref('')

const sampleContent = `# 静心启慧：中国传统文化的智慧之光

## 引言

中国传统文化源远流长，博大精深。从儒家的仁义礼智信，到道家的道法自然，再到佛家的慈悲喜舍，无不蕴含着深刻的人生智慧。

## 儒家思想

### 核心理念

儒家思想强调：

- **仁**：爱人、关怀他人
- **义**：正义、道德准则
- **礼**：礼仪、社会规范
- **智**：智慧、明辨是非
- **信**：诚信、言而有信

### 经典语录

> 己所不欲，勿施于人。——《论语》

> 学而时习之，不亦说乎？有朋自远方来，不亦乐乎？——《论语》

## 道家哲学

道家主张顺应自然，追求内心的宁静与自由。

\`\`\`python
# 道法自然的编程哲学
def live_naturally():
    """顺应自然，无为而治"""
    return "道生一，一生二，二生三，三生万物"
\`\`\`

## 佛家智慧

佛家教导我们：

1. 诸行无常
2. 诸法无我
3. 涅槃寂静

![莲花](https://example.com/lotus.jpg)

## 结语

传统文化是我们的精神家园，让我们在现代社会中保持内心的宁静与智慧。

---

**作者**：文化传承者  
**日期**：2026年1月6日`

const handleContentChange = value => {
  console.log('内容已更改，长度：', value.length)
}

const loadSampleContent = () => {
  content.value = sampleContent
}

const clearContent = () => {
  content.value = ''
}
</script>

<style scoped>
  .blog-editor-example {
    max-width: 1200px;
    margin: 0 auto;
    padding: 24px;
  }

  h1 {
    font-size: 32px;
    font-weight: 700;
    color: #1e293b;
    margin-bottom: 24px;
  }

  h2 {
    font-size: 24px;
    font-weight: 600;
    color: #334155;
    margin-top: 32px;
    margin-bottom: 16px;
  }

  h3 {
    font-size: 18px;
    font-weight: 500;
    color: #475569;
    margin-top: 16px;
    margin-bottom: 12px;
  }

  .example-section {
    margin-bottom: 32px;
    padding: 24px;
    background: #f8fafc;
    border-radius: 8px;
  }

  .info-panel {
    margin-top: 16px;
    padding: 16px;
    background: white;
    border-radius: 8px;
    border: 1px solid #e2e8f0;
  }

  .info-panel h3 {
    margin: 0 0 12px 0;
    font-size: 16px;
  }

  .info-panel .el-button {
    margin-right: 8px;
  }

  ul {
    list-style: disc;
    padding-left: 24px;
    line-height: 1.8;
  }

  li {
    margin-bottom: 8px;
  }

  kbd {
    display: inline-block;
    padding: 2px 6px;
    font-family: monospace;
    font-size: 12px;
    background: #e2e8f0;
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  }

  pre {
    background: #1e293b;
    color: #e2e8f0;
    padding: 16px;
    border-radius: 8px;
    overflow-x: auto;
    font-family: 'Courier New', monospace;
    font-size: 14px;
    line-height: 1.6;
  }

  code {
    font-family: 'Courier New', monospace;
  }
</style>
