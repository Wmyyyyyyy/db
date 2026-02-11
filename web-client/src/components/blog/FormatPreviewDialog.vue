<template>
  <el-dialog
    v-model="visible"
    title="排版预览"
    width="90%"
    :close-on-click-modal="false"
    :close-on-press-escape="true"
    class="format-preview-dialog"
    role="dialog"
    aria-labelledby="format-preview-title"
    aria-describedby="format-preview-description"
    @close="handleClose"
    @opened="handleDialogOpened"
  >
    <!-- 隐藏的标题和描述，用于屏幕阅读器 -->
    <div id="format-preview-title" class="sr-only">排版预览对话框</div>
    <div id="format-preview-description" class="sr-only">
      对比查看原内容和排版后的内容，可以选择不同的模板进行排版
    </div>

    <!-- aria-live 区域，用于通知状态变化 -->
    <div class="sr-only"
role="status"
aria-live="polite"
aria-atomic="true">
      {{ statusMessage }}
    </div>
    <!-- 工具栏 -->
    <div class="preview-toolbar">
      <div class="toolbar-left">
        <el-select
          v-model="selectedTemplate"
          placeholder="选择模板"
          size="default"
          style="width: 150px"
          @change="handleTemplateChange"
        >
          <el-option
            v-for="template in templates"
            :key="template.name"
            :label="template.name"
            :value="template.name"
          >
            <span>{{ template.icon }} {{ template.name }}</span>
          </el-option>
        </el-select>

        <el-tooltip content="刷新预览" placement="top">
          <el-button
            :icon="Refresh"
            circle
            size="small"
            aria-label="刷新预览"
            @click="refreshPreview"
          />
        </el-tooltip>
      </div>

      <div class="toolbar-right">
        <el-tag type="info" size="small"> 原文: {{ originalStats?.length || 0 }} 字 </el-tag>
        <el-tag type="success" size="small"> 排版后: {{ formattedStats?.length || 0 }} 字 </el-tag>
      </div>
    </div>

    <!-- 分屏对比视图 -->
    <div class="preview-container">
      <!-- 左侧：原内容 -->
      <div class="preview-pane original-pane">
        <div class="pane-header">
          <h3>原内容</h3>
        </div>
        <div
          ref="originalContentRef"
          class="pane-content"
          role="region"
          aria-label="原始内容预览区域"
          tabindex="0"
          @scroll="handleScroll('original')"
        >
          <div class="markdown-body" v-html="renderedOriginal"></div>
        </div>
      </div>

      <!-- 分隔线 -->
      <div class="preview-divider"></div>

      <!-- 右侧：排版后内容 -->
      <div class="preview-pane formatted-pane">
        <div class="pane-header">
          <h3>排版后</h3>
          <el-tag v-if="hasChanges" type="success" size="small"> 已优化 </el-tag>
        </div>
        <div
          ref="formattedContentRef"
          class="pane-content"
          role="region"
          aria-label="排版后内容预览区域"
          tabindex="0"
          @scroll="handleScroll('formatted')"
        >
          <div class="markdown-body formatted" v-html="renderedFormatted"></div>
        </div>
      </div>
    </div>

    <!-- 底部操作按钮 -->
    <template #footer>
      <div class="dialog-footer">
        <div class="footer-left">
          <el-checkbox v-model="syncScroll"> 同步滚动 </el-checkbox>
        </div>
        <div class="footer-right">
          <el-button aria-label="取消排版" @click="handleCancel"> 取消 </el-button>
          <el-button
            type="primary"
            :loading="applying"
            aria-label="应用排版到编辑器"
            @click="handleApply"
          >
            应用排版
          </el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { Refresh } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { AutoFormatEngine } from '@/utils/vditor-formatter'
import { getAllTemplates } from '@/config/format-templates'

// Props
const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  originalContent: {
    type: String,
    default: '',
  },
  defaultTemplate: {
    type: String,
    default: '简约',
  },
})

// Emits
const emit = defineEmits(['update:modelValue', 'apply', 'cancel'])

// 响应式数据
const visible = ref(false)
const selectedTemplate = ref(props.defaultTemplate)
const formattedContent = ref('')
const syncScroll = ref(true)
const applying = ref(false)
const hasChanges = ref(false)
const statusMessage = ref('')

// DOM 引用
const originalContentRef = ref(null)
const formattedContentRef = ref(null)

// 模板列表
const templates = ref(getAllTemplates())

// 格式化引擎
let formatEngine = null

// 监听 modelValue 变化
watch(
  () => props.modelValue,
  newVal => {
    visible.value = newVal
    if (newVal) {
      // 确保 formattedContent 有初始值
      if (!formattedContent.value) {
        formattedContent.value = props.originalContent || ''
      }
      initPreview()
    }
  },
)

// 监听 visible 变化
watch(visible, newVal => {
  emit('update:modelValue', newVal)
})

// 计算属性：原内容统计
const originalStats = computed(() => {
  const content = props.originalContent || ''
  return {
    length: content.replace(/\s/g, '').length,
    lines: content.split('\n').length,
    words: content.split(/\s+/).filter(w => w).length,
  }
})

// 计算属性：排版后内容统计
const formattedStats = computed(() => {
  const content = formattedContent.value || ''
  // 确保 content 是字符串
  if (typeof content !== 'string') {
    console.warn('formattedContent 不是字符串:', typeof content)
    return { length: 0, lines: 0, words: 0 }
  }
  return {
    length: content.replace(/\s/g, '').length,
    lines: content.split('\n').length,
    words: content.split(/\s+/).filter(w => w).length,
  }
})

// 计算属性：渲染原内容
const renderedOriginal = computed(() => {
  try {
    const content = props.originalContent || ''
    if (typeof content !== 'string') {
      console.error('原内容不是字符串:', typeof content)
      return '<p>内容格式错误</p>'
    }
    // 使用同步的 marked.parse
    const html = marked.parse(content)
    return DOMPurify.sanitize(html)
  } catch (error) {
    console.error('渲染原内容失败:', error)
    return '<p>渲染失败</p>'
  }
})

// 计算属性：渲染排版后内容
const renderedFormatted = computed(() => {
  try {
    const content = formattedContent.value || ''
    // 确保 content 是字符串
    if (typeof content !== 'string') {
      console.error('排版后内容不是字符串:', typeof content)
      return '<p>内容格式错误</p>'
    }
    // 使用同步的 marked.parse
    const html = marked.parse(content)
    const sanitized = DOMPurify.sanitize(html)

    // 应用模板样式类
    return applyTemplateStyles(sanitized, selectedTemplate.value)
  } catch (error) {
    console.error('渲染排版后内容失败:', error)
    return '<p>渲染失败</p>'
  }
})

/**
   * 应用模板样式到 HTML
   */
const applyTemplateStyles = (html, templateName) => {
  if (!html) return html

  // 创建临时 DOM 元素
  const tempDiv = document.createElement('div')
  tempDiv.innerHTML = html

  // 为不同元素添加模板样式类
  const templateClass = templateName // 直接使用中文模板名

  // 标题
  tempDiv.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(el => {
    el.classList.add(`template-${templateClass}-heading`)
  })

  // 段落
  tempDiv.querySelectorAll('p').forEach(el => {
    el.classList.add(`template-${templateClass}-paragraph`)
  })

  // 引用块
  tempDiv.querySelectorAll('blockquote').forEach(el => {
    el.classList.add(`template-${templateClass}-blockquote`)
  })

  // 代码块
  tempDiv.querySelectorAll('pre').forEach(el => {
    el.classList.add(`template-${templateClass}-code`)
  })

  // 列表
  tempDiv.querySelectorAll('ul, ol').forEach(el => {
    el.classList.add(`template-${templateClass}-list`)
  })

  // 图片
  tempDiv.querySelectorAll('img').forEach(el => {
    el.classList.add(`template-${templateClass}-image`)
  })

  return tempDiv.innerHTML
}

// 初始化预览
const initPreview = async () => {
  try {
    // 获取模板配置
    const allTemplates = getAllTemplates()
    const template = allTemplates.find(t => t.name === selectedTemplate.value)
    const templateConfig = template ? template.config : null

    // 创建格式化引擎，传入模板配置
    formatEngine = new AutoFormatEngine(selectedTemplate.value, {}, templateConfig)

    // 执行格式化（现在是同步方法）
    const formatted = formatEngine.format(props.originalContent)

    // 确保格式化结果是字符串
    if (typeof formatted !== 'string') {
      throw new Error('格式化结果不是字符串')
    }

    formattedContent.value = formatted

    // 检测是否有变化
    hasChanges.value = formattedContent.value !== props.originalContent

    // 更新状态消息
    statusMessage.value = `排版完成，使用 ${selectedTemplate.value} 模板，${hasChanges.value ? '内容已优化' : '内容未发生变化'}`

    // 重置滚动位置
    await nextTick()
    if (originalContentRef.value) {
      originalContentRef.value.scrollTop = 0
    }
    if (formattedContentRef.value) {
      formattedContentRef.value.scrollTop = 0
    }
  } catch (error) {
    console.error('初始化预览失败:', error)
    statusMessage.value = '预览失败，请稍后重试'
    ElMessage.error('预览失败，请稍后重试')
    // 出错时使用原始内容
    formattedContent.value = props.originalContent
  }
}

// 对话框打开时的处理
const handleDialogOpened = async () => {
  await nextTick()

  // 将焦点设置到第一个可交互元素（模板选择器）
  const templateSelect = document.querySelector('.format-preview-dialog .el-select input')
  if (templateSelect) {
    templateSelect.focus()
  }

  // 更新状态消息
  statusMessage.value = '排版预览对话框已打开，可以使用 Tab 键导航，按 Esc 键关闭'
}

// 处理模板切换
const handleTemplateChange = async () => {
  try {
    // 获取模板配置
    const allTemplates = getAllTemplates()
    const template = allTemplates.find(t => t.name === selectedTemplate.value)
    const templateConfig = template ? template.config : null

    // 重新创建格式化引擎，传入模板配置
    formatEngine = new AutoFormatEngine(selectedTemplate.value, {}, templateConfig)

    // 重新格式化（现在是同步方法）
    const formatted = formatEngine.format(props.originalContent)

    // 确保格式化结果是字符串
    if (typeof formatted !== 'string') {
      throw new Error('格式化结果不是字符串')
    }

    formattedContent.value = formatted

    // 检测是否有变化
    hasChanges.value = formattedContent.value !== props.originalContent

    // 更新状态消息
    statusMessage.value = `已切换到 ${selectedTemplate.value} 模板`

    ElMessage.success(`已切换到 ${selectedTemplate.value} 模板`)
  } catch (error) {
    console.error('切换模板失败:', error)
    statusMessage.value = '切换模板失败'
    ElMessage.error('切换模板失败')
    // 出错时使用原始内容
    formattedContent.value = props.originalContent
  }
}

// 刷新预览
const refreshPreview = () => {
  initPreview()
  statusMessage.value = '预览已刷新'
  ElMessage.success('预览已刷新')
}

// 处理滚动同步
let isScrolling = false
const handleScroll = source => {
  if (!syncScroll.value || isScrolling) return

  isScrolling = true

  try {
    const sourceEl = source === 'original' ? originalContentRef.value : formattedContentRef.value
    const targetEl = source === 'original' ? formattedContentRef.value : originalContentRef.value

    if (!sourceEl || !targetEl) return

    // 计算滚动比例
    const scrollPercentage = sourceEl.scrollTop / (sourceEl.scrollHeight - sourceEl.clientHeight)

    // 同步目标滚动位置
    targetEl.scrollTop = scrollPercentage * (targetEl.scrollHeight - targetEl.clientHeight)
  } catch (error) {
    console.error('滚动同步失败:', error)
  } finally {
    setTimeout(() => {
      isScrolling = false
    }, 100)
  }
}

// 应用排版
const handleApply = async () => {
  if (!hasChanges.value) {
    statusMessage.value = '内容未发生变化'
    ElMessage.info('内容未发生变化')
    return
  }

  applying.value = true
  statusMessage.value = '正在应用排版...'

  try {
    // 检测内容丢失
    const lossCheck = formatEngine.detectContentLoss(
      props.originalContent,
      formattedContent.value,
    )

    if (lossCheck.hasLoss) {
      statusMessage.value = `检测到内容可能丢失 ${lossCheck.lossPercentage.toFixed(1)}%`
      ElMessage.warning(
        `检测到内容可能丢失 ${lossCheck.lossPercentage.toFixed(1)}%，请检查后再应用`,
      )
      applying.value = false
      return
    }

    // 触发应用事件
    emit('apply', {
      formatted: formattedContent.value,
      template: selectedTemplate.value,
      stats: formatEngine.getFormatStats(props.originalContent, formattedContent.value),
    })

    // 关闭对话框
    visible.value = false

    statusMessage.value = '排版已成功应用'
    ElMessage.success('排版已应用')
  } catch (error) {
    console.error('应用排版失败:', error)
    statusMessage.value = '应用排版失败'
    ElMessage.error('应用排版失败')
  } finally {
    applying.value = false
  }
}

// 取消
const handleCancel = () => {
  statusMessage.value = '已取消排版'
  emit('cancel')
  visible.value = false
}

// 关闭对话框
const handleClose = () => {
  statusMessage.value = '对话框已关闭'
  emit('cancel')
}

// 暴露方法给父组件
defineExpose({
  refreshPreview,
})
</script>

<style lang="scss" scoped>
  // 导入排版样式
  @use '@/styles/vditor-format.scss';

  // 屏幕阅读器专用样式（视觉上隐藏，但屏幕阅读器可读）
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border-width: 0;
  }

  .format-preview-dialog {
    :deep(.el-dialog__body) {
      padding: 0;
      height: 70vh;
      display: flex;
      flex-direction: column;
    }

    :deep(.el-dialog__footer) {
      padding: 16px 20px;
      border-top: 1px solid #e2e8f0;
    }
  }

  .preview-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 20px;
    border-bottom: 1px solid #e2e8f0;
    background-color: #f8fafc;

    .toolbar-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .toolbar-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }
  }

  .preview-container {
    flex: 1;
    display: flex;
    overflow: hidden;
  }

  .preview-pane {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;

    .pane-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 20px;
      border-bottom: 1px solid #e2e8f0;
      background-color: #ffffff;

      h3 {
        margin: 0;
        font-size: 14px;
        font-weight: 600;
        color: #1e293b;
      }
    }

    .pane-content {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
      background-color: #ffffff;

      &:focus {
        outline: 2px solid #3b82f6;
        outline-offset: -2px;
      }

      &::-webkit-scrollbar {
        width: 8px;
      }

      &::-webkit-scrollbar-track {
        background: #f1f5f9;
      }

      &::-webkit-scrollbar-thumb {
        background: #cbd5e1;
        border-radius: 4px;

        &:hover {
          background: #94a3b8;
        }
      }
    }
  }

  .original-pane {
    .pane-content {
      background-color: #fafafa;
    }
  }

  .formatted-pane {
    .pane-content {
      background-color: #ffffff;
    }
  }

  .preview-divider {
    width: 1px;
    background-color: #e2e8f0;
    flex-shrink: 0;
  }

  .dialog-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;

    .footer-left {
      display: flex;
      align-items: center;
    }

    .footer-right {
      display: flex;
      gap: 12px;
    }
  }

  // Markdown 样式
  .markdown-body {
    font-family:
      'Noto Sans TC',
      -apple-system,
      BlinkMacSystemFont,
      'Segoe UI',
      sans-serif;
    font-size: 16px;
    line-height: 1.8;
    color: #1e293b;

    h1,
    h2,
    h3,
    h4,
    h5,
    h6 {
      font-family: 'Noto Serif TC', serif;
      font-weight: 600;
      margin-top: 24px;
      margin-bottom: 16px;
      line-height: 1.4;
    }

    h1 {
      font-size: 24px;
    }

    h2 {
      font-size: 20px;
    }

    h3 {
      font-size: 18px;
    }

    p {
      margin-bottom: 16px;
    }

    blockquote {
      margin: 16px 0;
      padding: 12px 16px;
      border-left: 4px solid #4caf50;
      background-color: #f1f5f9;
      color: #475569;
      border-radius: 0 4px 4px 0;
    }

    code {
      padding: 2px 6px;
      background-color: #f1f5f9;
      color: #ef4444;
      border-radius: 3px;
      font-family: Monaco, Consolas, 'Courier New', monospace;
      font-size: 14px;
    }

    pre {
      margin: 16px 0;
      padding: 16px;
      background-color: #f5f5f5;
      border-radius: 4px;
      border: 1px solid #e2e8f0;
      overflow-x: auto;

      code {
        padding: 0;
        background-color: transparent;
        color: inherit;
      }
    }

    ul,
    ol {
      margin: 12px 0;
      padding-left: 20px;

      li {
        margin-bottom: 6px;
        line-height: 1.6;
      }
    }

    img {
      max-width: 100%;
      max-height: 800px;
      display: block;
      margin: 16px auto;
      border-radius: 4px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin: 16px 0;

      th,
      td {
        padding: 8px 12px;
        border: 1px solid #e2e8f0;
        text-align: left;
      }

      th {
        background-color: #f8fafc;
        font-weight: 600;
      }
    }

    hr {
      margin: 24px 0;
      border: none;
      border-top: 1px solid #e2e8f0;
    }

    a {
      color: #3b82f6;
      text-decoration: none;

      &:hover {
        text-decoration: underline;
      }
    }

    // 简约模板样式
    h1.template-简约-heading {
      font-size: 26px !important;
      margin-top: 32px !important;
      margin-bottom: 20px !important;
    }

    h2.template-简约-heading {
      font-size: 20px !important;
      margin-top: 28px !important;
      margin-bottom: 16px !important;
    }

    h3.template-简约-heading {
      font-size: 17px !important;
      margin-top: 24px !important;
      margin-bottom: 12px !important;
    }

    p.template-简约-paragraph {
      font-size: 17px !important;
      line-height: 2 !important;
      margin-bottom: 20px !important;
    }

    blockquote.template-简约-blockquote {
      border-left-color: #3b82f6 !important;
      background-color: #eff6ff !important;
      color: #1e40af !important;
    }

    // 商务模板样式
    h1.template-商务-heading {
      font-size: 22px !important;
      margin-top: 24px !important;
      margin-bottom: 14px !important;
    }

    h2.template-商务-heading {
      font-size: 17px !important;
      margin-top: 20px !important;
      margin-bottom: 12px !important;
    }

    h3.template-商务-heading {
      font-size: 15px !important;
      margin-top: 16px !important;
      margin-bottom: 10px !important;
    }

    p.template-商务-paragraph {
      font-size: 15px !important;
      line-height: 1.6 !important;
      margin-bottom: 12px !important;
    }

    blockquote.template-商务-blockquote {
      border-left-color: #64748b !important;
      background-color: #f8fafc !important;
      color: #334155 !important;
    }

    // 文艺模板样式
    h1.template-文艺-heading {
      font-size: 28px !important;
      margin-top: 36px !important;
      margin-bottom: 24px !important;
      font-weight: 600 !important;
    }

    h2.template-文艺-heading {
      font-size: 21px !important;
      margin-top: 32px !important;
      margin-bottom: 18px !important;
      font-weight: 600 !important;
    }

    h3.template-文艺-heading {
      font-size: 18px !important;
      margin-top: 28px !important;
      margin-bottom: 14px !important;
      font-weight: 600 !important;
    }

    p.template-文艺-paragraph {
      font-size: 17px !important;
      line-height: 2 !important;
      margin-bottom: 20px !important;
      text-indent: 2em !important;
    }

    blockquote.template-文艺-blockquote {
      border-left-color: #f59e0b !important;
      background-color: #fffbeb !important;
      color: #92400e !important;
      font-style: italic !important;
    }
  }

  // 排版后内容的特殊样式
  .markdown-body.formatted {
    // 可以添加排版后的特殊样式
  }

  // 响应式适配
  @media (max-width: 768px) {
    .format-preview-dialog {
      :deep(.el-dialog) {
        width: 95% !important;
      }

      :deep(.el-dialog__body) {
        height: 60vh;
      }
    }

    .preview-container {
      flex-direction: column;
    }

    .preview-divider {
      width: 100%;
      height: 1px;
    }

    .preview-toolbar {
      flex-direction: column;
      gap: 12px;
      align-items: stretch;

      .toolbar-left,
      .toolbar-right {
        justify-content: space-between;
      }
    }

    .dialog-footer {
      flex-direction: column;
      gap: 12px;

      .footer-left,
      .footer-right {
        width: 100%;
        justify-content: center;
      }
    }
  }
</style>
