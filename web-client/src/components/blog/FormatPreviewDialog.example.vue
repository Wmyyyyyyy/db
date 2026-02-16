<template>
  <div class="format-preview-example">
    <h1>排版预览对话框 - 使用示例</h1>

    <div class="example-section">
      <h2>基础用法</h2>
      <p>点击按钮打开排版预览对话框</p>

      <el-button type="primary" @click="showPreview"> 打开排版预览 </el-button>

      <div class="example-content">
        <h3>原始内容</h3>
        <el-input
          v-model="testContent"
          type="textarea"
          :rows="10"
          placeholder="输入 Markdown 内容..."
        />
      </div>

      <div v-if="formattedResult" class="example-result">
        <h3>排版结果</h3>
        <pre>{{ formattedResult }}</pre>
      </div>
    </div>

    <!-- 排版预览对话框 -->
    <FormatPreviewDialog
      v-model="dialogVisible"
      :original-content="testContent"
      :default-template="selectedTemplate"
      @apply="handleApply"
      @cancel="handleCancel"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import FormatPreviewDialog from './FormatPreviewDialog.vue'

// 测试内容
const testContent = ref(`# 测试文章标题

这是一段测试正文内容。这段内容用于演示自动排版功能的效果。

## 二级标题

这是二级标题下的内容。包含多个段落。

### 三级标题

这是三级标题下的内容。

> 这是一段引用内容
> 可以有多行

\`\`\`javascript
// 这是代码块
function hello() {
  console.log('Hello World')
}
\`\`\`

- 列表项 1
- 列表项 2
  - 嵌套列表项 2.1
  - 嵌套列表项 2.2
- 列表项 3

![测试图片](https://via.placeholder.com/600x400)

这是最后一段内容。`)

// 对话框状态
const dialogVisible = ref(false)
const selectedTemplate = ref('简约')
const formattedResult = ref('')

// 显示预览
const showPreview = () => {
  if (!testContent.value.trim()) {
    ElMessage.warning('请先输入内容')
    return
  }
  dialogVisible.value = true
}

// 应用排版
const handleApply = result => {
  formattedResult.value = result.formatted
  ElMessage.success(`已应用 ${result.template} 模板排版`)
  console.log('排版统计:', result.stats)
}

// 取消排版
const handleCancel = () => {
  ElMessage.info('已取消排版')
}
</script>

<style lang="scss" scoped>
  .format-preview-example {
    padding: 24px;
    max-width: 1200px;
    margin: 0 auto;

    h1 {
      font-size: 28px;
      font-weight: 600;
      margin-bottom: 24px;
      color: #1e293b;
    }

    .example-section {
      margin-bottom: 32px;

      h2 {
        font-size: 20px;
        font-weight: 600;
        margin-bottom: 16px;
        color: #1e293b;
      }

      p {
        margin-bottom: 16px;
        color: #475569;
      }
    }

    .example-content {
      margin-top: 24px;

      h3 {
        font-size: 16px;
        font-weight: 600;
        margin-bottom: 12px;
        color: #1e293b;
      }
    }

    .example-result {
      margin-top: 24px;
      padding: 16px;
      background-color: #f8fafc;
      border-radius: 8px;
      border: 1px solid #e2e8f0;

      h3 {
        font-size: 16px;
        font-weight: 600;
        margin-bottom: 12px;
        color: #1e293b;
      }

      pre {
        margin: 0;
        padding: 12px;
        background-color: #ffffff;
        border-radius: 4px;
        overflow-x: auto;
        font-size: 14px;
        line-height: 1.6;
        color: #1e293b;
      }
    }
  }
</style>
