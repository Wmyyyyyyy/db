/* eslint-disable max-lines */
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { uploadApi } from '@/api/upload'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'
import { getGlobalHistory } from '@/utils/format-history'
import { toAbsoluteImageURL } from '@/utils/envConfig'
import {
  BLOG_EDITOR_PREVIEW_LANGS,
  BLOG_EDITOR_EMOJIS,
  createBlogEditorToolbar,
  zhCNI18n,
} from '@/constants/blogEditor'
import {
  showFriendlyError,
  showSuccess,
  showWarning,
  showLoading,
} from '@/utils/friendly-error'
import { fullFormat } from '@/utils/vditor-formatter-adapter'
import { trackPerformance } from '@/utils/performance-monitor'

const VDITOR_ASSET_BASE = '/vditor'
const VDITOR_STYLE_URL = `${VDITOR_ASSET_BASE}/dist/index.css`
const DEBOUNCE_DELAY = {
  desktop: 150,
  mobile: 300,
}
const MAX_CONTENT_LENGTH = 50000
const WARNING_THRESHOLD_RATIO = 0.9

let cachedVditorConstructor = null
let vditorStyleInjected = false

function getDebounceDelay() {
  if (typeof window === 'undefined') return DEBOUNCE_DELAY.desktop
  return window.innerWidth <= 767 ? DEBOUNCE_DELAY.mobile : DEBOUNCE_DELAY.desktop
}

function ensureVditorStyle() {
  if (typeof document === 'undefined' || vditorStyleInjected) return

  const existing = document.querySelector('link[data-vditor-style="true"]')
  if (existing) {
    vditorStyleInjected = true
    return
  }

  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = VDITOR_STYLE_URL
  link.setAttribute('data-vditor-style', 'true')
  link.onload = () => {
    vditorStyleInjected = true
  }
  link.onerror = () => {
    console.error('[Vditor] 样式文件加载失败')
  }
  document.head.appendChild(link)
}

async function loadVditorConstructor() {
  if (cachedVditorConstructor) return cachedVditorConstructor

  const module = await import('vditor')
  cachedVditorConstructor = module.default
  return cachedVditorConstructor
}

function findToolbarButton(rootElement, selector) {
  if (!rootElement) return document.querySelector(selector)
  return rootElement.querySelector(selector) || document.querySelector(selector)
}

function updateToolbarButtonState(rootElement, selector, enabled) {
  const button = findToolbarButton(rootElement, selector)
  if (!button) return

  button.classList.toggle('vditor-toolbar__item--disabled', !enabled)
  button.setAttribute('aria-disabled', enabled ? 'false' : 'true')
}

function bindToolbarButtonKeyboard( // eslint-disable-line max-params
  rootElement,
  selector,
  ariaLabel,
  handler,
  isEnabled = () => true,
) {
  const button = findToolbarButton(rootElement, selector)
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

function debounce(fn, delay) {
  let timer = null
  return function (...args) {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      fn.apply(this, args)
    }, delay)
  }
}


export function useBlogEditor(props, emit) {
  const editorRef = ref(null)
  const showFormatPreview = ref(false)
  const originalContent = ref('')
  const canUndoFormat = ref(false)
  const canRedoFormat = ref(false)
  const isEditorReady = ref(false)
  const editorError = ref(null)

  let vditor = null
  let VditorConstructor = null
  let cleanupShortcuts = null

  const hasShownNearLimitWarning = ref(false)
  const formatHistory = getGlobalHistory()

  const getEditorRootElement = () => editorRef.value?.querySelector('.vditor') || null

  const isMobileViewport = () => {
    if (typeof window === 'undefined') return false
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia('(max-width: 767px)').matches
    }
    return window.innerWidth <= 767
  }

  const getValue = () => (vditor ? vditor.getValue() : '')
  const getHTML = () => (vditor ? vditor.getHTML() : '')
  const setValue = value => {
    if (vditor) vditor.setValue(value || '')
  }
  const clear = () => {
    if (vditor) vditor.setValue('')
  }
  const focus = () => {
    if (vditor && typeof vditor.focus === 'function') vditor.focus()
  }
  const blur = () => {
    if (vditor && typeof vditor.blur === 'function') vditor.blur()
  }

  const updateUndoRedoState = () => {
    canUndoFormat.value = formatHistory.canUndo()
    canRedoFormat.value = formatHistory.canRedo()
    const rootElement = getEditorRootElement()
    updateToolbarButtonState(rootElement, '.vditor-toolbar__item--undo-format', canUndoFormat.value)
    updateToolbarButtonState(rootElement, '.vditor-toolbar__item--redo-format', canRedoFormat.value)
  }

  const handleAutoFormat = () => {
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
      showFormatPreview.value = true
      
      setTimeout(() => {
        loading?.close?.()
      }, 300)
    } catch (error) {
      loading?.close?.()
      showFriendlyError('format-failed', error, {
        onRetry: handleAutoFormat,
      })
    }
  }

  const applyFormat = result => {
    if (!vditor || !result?.formatted) return

    const startTime = performance.now()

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

    trackPerformance('editor-apply-format', {
      duration: Math.round(performance.now() - startTime),
      contentLength: result.formatted.length,
    })

    showSuccess('排版已应用')
  }

  const cancelFormat = () => {
    showFormatPreview.value = false
    originalContent.value = ''
  }

  const handleUndoFormat = () => {
    if (!vditor) return
    if (!formatHistory.canUndo()) {
      showWarning('没有可撤销的排版操作')
      return
    }

    const startTime = performance.now()
    const record = formatHistory.undo()
    if (!record) return

    vditor.setValue(record.original)
    updateUndoRedoState()

    trackPerformance('editor-undo-format', {
      duration: Math.round(performance.now() - startTime),
    })

    showSuccess('已撤销排版')
  }

  const handleRedoFormat = () => {
    if (!vditor) return
    if (!formatHistory.canRedo()) {
      showWarning('没有可重做的排版操作')
      return
    }

    const startTime = performance.now()
    const record = formatHistory.redo()
    if (!record) return

    vditor.setValue(record.formatted)
    updateUndoRedoState()

    trackPerformance('editor-redo-format', {
      duration: Math.round(performance.now() - startTime),
    })

    showSuccess('已重做排版')
  }

  const setupKeyboardShortcuts = () => {
    const shouldIgnoreShortcut = event => {
      const target = event.target
      if (!(target instanceof HTMLElement)) return false

      const rootElement = getEditorRootElement()
      const isInsideEditor = Boolean(rootElement?.contains(target))
      if (isInsideEditor) return false

      const isTypingContext =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable

      return isTypingContext
    }

    const handleKeyDown = event => {
      if (shouldIgnoreShortcut(event)) return

      const isCtrlLike = event.ctrlKey || event.metaKey
      if (!isCtrlLike) return

      const key = String(event.key || '').toLowerCase()

      if (event.shiftKey && key === 'f') {
        event.preventDefault()
        handleAutoFormat()
        return
      }

      if (event.altKey && key === 'z') {
        event.preventDefault()
        handleUndoFormat()
        return
      }

      if (event.altKey && key === 'y') {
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
    const rootElement = getEditorRootElement()
    bindToolbarButtonKeyboard(
      rootElement,
      '.vditor-toolbar__item--auto-format',
      '一键排版 (Ctrl+Shift+F)',
      handleAutoFormat,
    )
    bindToolbarButtonKeyboard(
      rootElement,
      '.vditor-toolbar__item--undo-format',
      '撤销排版 (Ctrl+Alt+Z)',
      handleUndoFormat,
      () => canUndoFormat.value,
    )
    bindToolbarButtonKeyboard(
      rootElement,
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
      showSuccess('图片上传成功')
    } catch (error) {
      showFriendlyError('upload-failed', error, {
        onRetry: () => handleUploadImage(files),
      })
    }

    return null
  }

  const debouncedInput = debounce(value => {
    emit('update:modelValue', value)
    emit('change', value)
  }, Number.isFinite(props.debounceDelay) && props.debounceDelay >= 0 ? props.debounceDelay : getDebounceDelay())

  const destroyEditor = () => {
    if (!vditor) return

    vditor.destroy()
    vditor = null
    isEditorReady.value = false
  }

  const initEditor = async () => {
    if (!editorRef.value) {
      console.error('[BlogEditor] Editor container not found')
      editorError.value = '编辑器容器未找到'
      return
    }

    destroyEditor()

    const initStartTime = performance.now()

    try {
      ensureVditorStyle()
      VditorConstructor = VditorConstructor || (await loadVditorConstructor())

      const theme = props.theme || 'classic'
      const mode = props.mode || 'ir'

      vditor = new VditorConstructor(editorRef.value, {
        height: props.height,
        placeholder: props.placeholder,
        theme,
        icon: 'ant',
        mode,
        cdn: VDITOR_ASSET_BASE,
        lang: 'zh_CN',
        i18n: zhCNI18n,
        outline: { enable: false },
        cache: {
          enable: false,
        },
        counter: {
          enable: true,
          type: 'markdown',
          max: MAX_CONTENT_LENGTH,
          after: length => {
            if (length <= MAX_CONTENT_LENGTH * (WARNING_THRESHOLD_RATIO - 0.1)) {
              hasShownNearLimitWarning.value = false
              return
            }

            if (length > MAX_CONTENT_LENGTH * WARNING_THRESHOLD_RATIO && !hasShownNearLimitWarning.value) {
              hasShownNearLimitWarning.value = true
              showWarning(`内容已接近最大限制 (${MAX_CONTENT_LENGTH} 字符)，建议分段保存`)
            }
          },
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
            sanitize: true,
          },
          math: {
            engine: 'KaTeX',
            inlineDigit: true,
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
          const initDuration = Math.round(performance.now() - initStartTime)
          
          trackPerformance('editor-init', {
            duration: initDuration,
            theme,
            mode,
          })

          isEditorReady.value = true
          editorError.value = null
          if (props.modelValue) {
            vditor.setValue(props.modelValue)
          }
          updateUndoRedoState()
          setupToolbarAccessibility()
          emit('ready')

          const shouldAutoFocus = Boolean(props.autoFocus) && !isMobileViewport()
          if (shouldAutoFocus && typeof vditor.focus === 'function') {
            vditor.focus()
          }
        },
        input: debouncedInput,
        focus: value => {
          emit('focus', value)
        },
        blur: value => {
          emit('blur', value)
        },
      })
    } catch (error) {
      const initDuration = Math.round(performance.now() - initStartTime)
      
      trackPerformance('editor-init-error', {
        duration: initDuration,
        error: error.message,
      })

      console.error('[BlogEditor] Initialization failed:', error)
      editorError.value = error.message || '编辑器初始化失败'
      showFriendlyError('init-failed', error, {
        onRetry: retryInit,
      })
    }
  }

  const retryInit = async () => {
    editorError.value = null
    await initEditor()
  }

  watch(
    () => props.modelValue,
    newValue => {
      if (!vditor) return
      if (vditor.getValue() === newValue) return
      vditor.setValue(newValue || '')
    },
  )

  watch(
    () => props.theme,
    newTheme => {
      if (vditor && newTheme) {
        vditor.setTheme(newTheme)
      }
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

    destroyEditor()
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
    focus,
    blur,
    handleAutoFormat,
    isEditorReady,
    editorError,
    retryInit,
  }
}
