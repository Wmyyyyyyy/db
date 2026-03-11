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
    <div class="sr-only" role="status" aria-live="polite" aria-atomic="true">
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
          <SafeHtmlContent
            :html="renderedOriginal"
            :sanitize="false"
            content-class="markdown-body"
            :add-link-safety="true"
            :lazy-image="true"
          />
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
          <SafeHtmlContent
            :html="renderedFormatted"
            :sanitize="false"
            content-class="markdown-body formatted"
            :add-link-safety="true"
            :lazy-image="true"
          />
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
  import SafeHtmlContent from '@/components/common/SafeHtmlContent.vue'
  import { BASIC_HTML_SANITIZE_CONFIG } from '@/constants/sanitize'
  import { applyTemplateStyles } from '@/utils/formatPreviewStyle'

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
    formattedResult: {
      type: Object,
      default: null,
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
    }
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
      return DOMPurify.sanitize(html, BASIC_HTML_SANITIZE_CONFIG)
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
      const sanitized = DOMPurify.sanitize(html, BASIC_HTML_SANITIZE_CONFIG)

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

  // 初始化预览
  const initPreview = async () => {
    try {
      // 如果传入了格式化结果，直接使用
      if (props.formattedResult) {
        formattedContent.value =
          props.formattedResult.content || props.formattedResult.formatted || ''
        hasChanges.value = formattedContent.value !== props.originalContent
        statusMessage.value = `排版完成，使用 ${selectedTemplate.value} 模板，${hasChanges.value ? '内容已优化' : '内容未发生变化'}`

        await nextTick()
        if (originalContentRef.value) {
          originalContentRef.value.scrollTop = 0
        }
        if (formattedContentRef.value) {
          formattedContentRef.value.scrollTop = 0
        }
        return
      }

      // 否则使用本地格式化（向后兼容）
      const allTemplates = getAllTemplates()
      const template = allTemplates.find(t => t.name === selectedTemplate.value)
      const templateConfig = template ? template.config : null

      formatEngine = new AutoFormatEngine(selectedTemplate.value, {}, templateConfig)

      const formatted = formatEngine.format(props.originalContent)

      if (typeof formatted !== 'string') {
        throw new Error('格式化结果不是字符串')
      }

      formattedContent.value = formatted
      hasChanges.value = formattedContent.value !== props.originalContent
      statusMessage.value = `排版完成，使用 ${selectedTemplate.value} 模板，${hasChanges.value ? '内容已优化' : '内容未发生变化'}`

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
      // 如果使用了传入的格式化结果，切换模板时只改变样式，不重新格式化
      if (props.formattedResult) {
        formattedContent.value =
          props.formattedResult.content || props.formattedResult.formatted || ''
        hasChanges.value = formattedContent.value !== props.originalContent
        statusMessage.value = `已切换到 ${selectedTemplate.value} 模板`
        ElMessage.success(`已切换到 ${selectedTemplate.value} 模板`)
        return
      }

      // 向后兼容：使用本地格式化引擎
      const allTemplates = getAllTemplates()
      const template = allTemplates.find(t => t.name === selectedTemplate.value)
      const templateConfig = template ? template.config : null

      formatEngine = new AutoFormatEngine(selectedTemplate.value, {}, templateConfig)
      const formatted = formatEngine.format(props.originalContent)

      if (typeof formatted !== 'string') {
        throw new Error('格式化结果不是字符串')
      }

      formattedContent.value = formatted
      hasChanges.value = formattedContent.value !== props.originalContent
      statusMessage.value = `已切换到 ${selectedTemplate.value} 模板`

      ElMessage.success(`已切换到 ${selectedTemplate.value} 模板`)
    } catch (error) {
      console.error('切换模板失败:', error)
      statusMessage.value = '切换模板失败'
      ElMessage.error('切换模板失败')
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
        formattedContent.value
      )

      if (lossCheck.hasLoss) {
        statusMessage.value = `检测到内容可能丢失 ${lossCheck.lossPercentage.toFixed(1)}%`
        ElMessage.warning(
          `检测到内容可能丢失 ${lossCheck.lossPercentage.toFixed(1)}%，请检查后再应用`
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

<style lang="scss" scoped src="./FormatPreviewDialog.scss"></style>
