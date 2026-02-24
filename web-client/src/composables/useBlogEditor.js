import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import Vditor from 'vditor'
import 'vditor/dist/index.css'
import { ElMessage } from 'element-plus'
import { uploadApi } from '@/api/upload'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'
import { getGlobalHistory } from '@/utils/format-history'
import {
  BLOG_EDITOR_PREVIEW_LANGS,
  BLOG_EDITOR_EMOJIS,
  createBlogEditorToolbar,
} from '@/constants/blogEditor'

function getBackendBaseURL() {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
  if (!apiBaseUrl) {
    throw new Error('VITE_API_BASE_URL is not configured')
  }
  return apiBaseUrl.replace(/\/api\/v1$/, '')
}

function toAbsoluteImageURL(imageUrl) {
  if (!imageUrl) return ''
  if (imageUrl.startsWith('http')) return imageUrl
  return `${getBackendBaseURL()}${imageUrl}`
}

function updateToolbarButtonState(selector, enabled) {
  const button = document.querySelector(selector)
  if (!button) return

  button.classList.toggle('vditor-toolbar__item--disabled', !enabled)
  button.setAttribute('aria-disabled', enabled ? 'false' : 'true')
}

function bindToolbarButtonKeyboard(selector, ariaLabel, handler, isEnabled = () => true) {
  const button = document.querySelector(selector)
  if (!button) return

  button.setAttribute('tabindex', '0')
  button.setAttribute('aria-label', ariaLabel)
  button.setAttribute('role', 'button')
  button.setAttribute('aria-disabled', String(!isEnabled()))

  button.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && isEnabled()) {
      event.preventDefault()
      handler()
    }
  })
}

export function useBlogEditor(props, emit) {
  const editorRef = ref(null)
  const showFormatPreview = ref(false)
  const originalContent = ref('')
  const canUndoFormat = ref(false)
  const canRedoFormat = ref(false)

  let vditor = null
  let cleanupShortcuts = null

  const formatHistory = getGlobalHistory()

  const getValue = () => (vditor ? vditor.getValue() : '')
  const getHTML = () => (vditor ? vditor.getHTML() : '')
  const setValue = value => {
    if (vditor) vditor.setValue(value || '')
  }
  const clear = () => {
    if (vditor) vditor.setValue('')
  }

  const updateUndoRedoState = () => {
    canUndoFormat.value = formatHistory.canUndo()
    canRedoFormat.value = formatHistory.canRedo()
    updateToolbarButtonState('.vditor-toolbar__item--undo-format', canUndoFormat.value)
    updateToolbarButtonState('.vditor-toolbar__item--redo-format', canRedoFormat.value)
  }

  const handleAutoFormat = () => {
    if (!vditor) return
    const content = vditor.getValue()
    if (!content || content.trim().length === 0) {
      ElMessage.warning('编辑器内容为空，无需排版')
      return
    }

    originalContent.value = content
    showFormatPreview.value = true
  }

  const applyFormat = result => {
    if (!vditor || !result?.formatted) return

    formatHistory.push({
      original: originalContent.value,
      formatted: result.formatted,
      template: result.template || 'default',
      timestamp: new Date(),
    })

    vditor.setValue(result.formatted)
    updateUndoRedoState()
    showFormatPreview.value = false
    originalContent.value = ''
    ElMessage.success('排版已应用')
  }

  const cancelFormat = () => {
    showFormatPreview.value = false
    originalContent.value = ''
  }

  const handleUndoFormat = () => {
    if (!vditor) return
    if (!formatHistory.canUndo()) {
      ElMessage.warning('没有可撤销的排版操作')
      return
    }

    const record = formatHistory.undo()
    if (!record) return

    vditor.setValue(record.original)
    updateUndoRedoState()
    ElMessage.success('已撤销排版')
  }

  const handleRedoFormat = () => {
    if (!vditor) return
    if (!formatHistory.canRedo()) {
      ElMessage.warning('没有可重做的排版操作')
      return
    }

    const record = formatHistory.redo()
    if (!record) return

    vditor.setValue(record.formatted)
    updateUndoRedoState()
    ElMessage.success('已重做排版')
  }

  const setupKeyboardShortcuts = () => {
    const handleKeyDown = event => {
      const isCtrlLike = event.ctrlKey || event.metaKey

      if (isCtrlLike && event.shiftKey && event.key === 'F') {
        event.preventDefault()
        handleAutoFormat()
        return
      }

      if (isCtrlLike && event.altKey && event.key === 'z') {
        event.preventDefault()
        handleUndoFormat()
        return
      }

      if (isCtrlLike && event.altKey && event.key === 'y') {
        event.preventDefault()
        handleRedoFormat()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }

  const setupToolbarAccessibility = () => {
    bindToolbarButtonKeyboard(
      '.vditor-toolbar__item--auto-format',
      '一键排版 (Ctrl+Shift+F)',
      handleAutoFormat,
    )
    bindToolbarButtonKeyboard(
      '.vditor-toolbar__item--undo-format',
      '撤销排版 (Ctrl+Alt+Z)',
      handleUndoFormat,
      () => canUndoFormat.value,
    )
    bindToolbarButtonKeyboard(
      '.vditor-toolbar__item--redo-format',
      '重做排版 (Ctrl+Alt+Y)',
      handleRedoFormat,
      () => canRedoFormat.value,
    )
  }

  const handleUploadImage = async files => {
    const file = files?.[0]
    if (!file) return null

    try {
      const response = await uploadApi.uploadImage(file)
      if (!isSuccess(response)) {
        throw new Error(getErrorMessage(response))
      }

      const data = getData(response)
      const imageUrl = toAbsoluteImageURL(data?.url)
      if (!imageUrl) {
        throw new Error('图片上传失败：未返回 URL')
      }

      if (!vditor) {
        throw new Error('编辑器未初始化')
      }

      vditor.insertValue(`![${file.name}](${imageUrl})\n`)
      ElMessage.success('图片上传成功')
    } catch (error) {
      ElMessage.error(`图片上传失败：${error?.message || '未知错误'}`)
    }

    // 返回 null 表示已手动插入 markdown，不使用 vditor 默认上传回填
    return null
  }

  const initEditor = () => {
    if (!editorRef.value) return

    vditor = new Vditor(editorRef.value, {
      height: props.height,
      placeholder: props.placeholder,
      theme: 'classic',
      icon: 'ant',
      mode: 'ir',
      outline: { enable: false },
      cache: { enable: false },
      counter: {
        enable: true,
        type: 'markdown',
      },
      resize: {
        enable: true,
        position: 'bottom',
      },
      preview: {
        delay: 300,
        mode: 'both',
        hljs: {
          enable: true,
          lineNumber: true,
          style: 'github',
          langs: BLOG_EDITOR_PREVIEW_LANGS,
        },
        markdown: {
          toc: true,
          mark: true,
          footnotes: true,
          autoSpace: true,
        },
      },
      hint: {
        delay: 200,
        emoji: BLOG_EDITOR_EMOJIS,
      },
      upload: {
        accept: 'image/*',
        max: 5 * 1024 * 1024,
        handler: handleUploadImage,
      },
      toolbar: createBlogEditorToolbar({
        onAutoFormat: handleAutoFormat,
        onUndoFormat: handleUndoFormat,
        onRedoFormat: handleRedoFormat,
      }),
      after: () => {
        if (props.modelValue) {
          vditor.setValue(props.modelValue)
        }
        updateUndoRedoState()
        setupToolbarAccessibility()
      },
      input: value => {
        emit('update:modelValue', value)
        emit('change', value)
      },
    })
  }

  watch(
    () => props.modelValue,
    newValue => {
      if (!vditor) return
      if (vditor.getValue() === newValue) return
      vditor.setValue(newValue || '')
    },
  )

  onMounted(() => {
    initEditor()
    cleanupShortcuts = setupKeyboardShortcuts()
  })

  onBeforeUnmount(() => {
    if (cleanupShortcuts) {
      cleanupShortcuts()
      cleanupShortcuts = null
    }
    if (vditor) {
      vditor.destroy()
      vditor = null
    }
  })

  return {
    editorRef,
    showFormatPreview,
    originalContent,
    applyFormat,
    cancelFormat,
    getValue,
    getHTML,
    setValue,
    clear,
    handleAutoFormat,
  }
}
