import { ref } from 'vue'
import { createHistory } from '@/utils/format-history'
import { showFriendlyError, showSuccess, showWarning, showLoading } from '@/utils/friendly-error'
import { fullFormat } from '@/utils/vditor-formatter-adapter'
import { trackPerformance } from '@/utils/performance-monitor'

export function useAutoFormat(vditorRef) {
  const showFormatPreview = ref(false)
  const originalContent = ref('')
  const canUndoFormat = ref(false)
  const canRedoFormat = ref(false)
  const formatHistory = createHistory(10)
  const formattedResult = ref(null)

  const updateUndoRedoState = (rootElement, updateToolbarButtonState) => {
    canUndoFormat.value = formatHistory.canUndo()
    canRedoFormat.value = formatHistory.canRedo()
    if (rootElement && updateToolbarButtonState) {
      updateToolbarButtonState(
        rootElement,
        '.vditor-toolbar__item--undo-format',
        canUndoFormat.value
      )
      updateToolbarButtonState(
        rootElement,
        '.vditor-toolbar__item--redo-format',
        canRedoFormat.value
      )
    }
  }

  const handleAutoFormat = () => {
    const vditor = vditorRef.value
    if (!vditor) return
    const content = vditor.getValue()
    if (!content || content.trim().length === 0) {
      showWarning('编辑器内容为空，无需排版')
      return
    }

    const startTime = performance.now()
    const loading = showLoading('正在智能排版中...')

    try {
      const result = fullFormat(content)

      trackPerformance('editor-format', {
        duration: Math.round(performance.now() - startTime),
        originalLength: content.length,
        formattedLength: result.content.length,
        optimization: result.stats.optimization,
      })

      originalContent.value = content
      formattedResult.value = result
      showFormatPreview.value = true

      loading?.close?.()
    } catch (error) {
      loading?.close?.()
      showFriendlyError('format-failed', error, {
        onRetry: handleAutoFormat,
      })
    }
  }

  const applyFormat = (result, updateUI) => {
    const vditor = vditorRef.value
    if (!vditor || !result?.formatted) return

    const startTime = performance.now()

    formatHistory.push({
      original: originalContent.value,
      formatted: result.formatted,
      template: result.template || 'default',
      timestamp: new Date(),
    })

    vditor.setValue(result.formatted)
    updateUI?.()
    showFormatPreview.value = false
    originalContent.value = ''
    formattedResult.value = null

    trackPerformance('editor-apply-format', {
      duration: Math.round(performance.now() - startTime),
      contentLength: result.formatted.length,
    })

    showSuccess('排版已应用')
  }

  const cancelFormat = () => {
    showFormatPreview.value = false
    originalContent.value = ''
    formattedResult.value = null
  }

  const handleUndoFormat = updateUI => {
    const vditor = vditorRef.value
    if (!vditor) return
    if (!formatHistory.canUndo()) {
      showWarning('没有可撤销的排版操作')
      return
    }

    const startTime = performance.now()
    const record = formatHistory.undo()
    if (!record) return

    vditor.setValue(record.original)
    updateUI?.()

    trackPerformance('editor-undo-format', {
      duration: Math.round(performance.now() - startTime),
    })

    showSuccess('已撤销排版')
  }

  const handleRedoFormat = updateUI => {
    const vditor = vditorRef.value
    if (!vditor) return
    if (!formatHistory.canRedo()) {
      showWarning('没有可重做的排版操作')
      return
    }

    const startTime = performance.now()
    const record = formatHistory.redo()
    if (!record) return

    vditor.setValue(record.formatted)
    updateUI?.()

    trackPerformance('editor-redo-format', {
      duration: Math.round(performance.now() - startTime),
    })

    showSuccess('已重做排版')
  }

  return {
    showFormatPreview,
    originalContent,
    formattedResult,
    canUndoFormat,
    canRedoFormat,
    handleAutoFormat,
    applyFormat,
    cancelFormat,
    handleUndoFormat,
    handleRedoFormat,
    updateUndoRedoState,
  }
}
