import { ref, onMounted, onBeforeUnmount, watch, shallowRef } from 'vue'
import {
  BLOG_EDITOR_PREVIEW_LANGS,
  BLOG_EDITOR_EMOJIS,
  createBlogEditorToolbar,
  zhCNI18n,
  VDITOR_CDN_BASE,
  VDITOR_LOCAL_BASE,
  DEBOUNCE_DELAY,
  MAX_CONTENT_LENGTH,
  WARNING_THRESHOLD_RATIO,
  MOBILE_TOOLBAR,
} from '@/constants/blogEditor'
import { showFriendlyError, showWarning } from '@/utils/friendly-error'
import { trackPerformance } from '@/utils/performance-monitor'
import { useAutoFormat } from './useAutoFormat'
import { useImageUpload } from './useImageUpload'

let cachedVditorConstructor = null
let vditorStyleInjected = false

function getDebounceDelay() {
  if (typeof window === 'undefined') return DEBOUNCE_DELAY.desktop
  return window.innerWidth <= 767 ? DEBOUNCE_DELAY.mobile : DEBOUNCE_DELAY.desktop
}

function loadStyle(url) {
  return new Promise((resolve, reject) => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = url
    link.setAttribute('data-vditor-style', 'true')
    link.onload = () => resolve(true)
    link.onerror = () => reject(new Error(`Failed to load style: ${url}`))
    document.head.appendChild(link)
  })
}

async function ensureVditorStyle() {
  if (typeof document === 'undefined' || vditorStyleInjected) return

  const existing = document.querySelector('link[data-vditor-style="true"]')
  if (existing) {
    vditorStyleInjected = true
    return
  }

  // 尝试 CDN 加载
  try {
    await loadStyle(`${VDITOR_CDN_BASE}/dist/index.css`)
    vditorStyleInjected = true
  } catch (e) {
    console.warn('[Vditor] CDN style failed, falling back to local...', e)
    // CDN 失败，尝试本地加载
    try {
      await loadStyle(`${VDITOR_LOCAL_BASE}/dist/index.css`)
      vditorStyleInjected = true
    } catch (localError) {
      console.error('[Vditor] Style load failed', localError)
    }
  }
}

async function loadVditorConstructor() {
  if (cachedVditorConstructor) return cachedVditorConstructor

  try {
    // 优先尝试动态导入（通常打包工具会处理）
    // 如果想要完全控制 CDN 加载，可能需要使用 script 标签加载 UMD 版本
    // 这里我们保持 import('vditor') 因为它通常由构建工具处理
    // 但我们可以通过配置 Vditor 的 CDN 选项来控制其内部资源的加载
    const module = await import('vditor')
    cachedVditorConstructor = module.default
    return cachedVditorConstructor
  } catch (e) {
    console.error('[Vditor] Failed to load module', e)
    throw e
  }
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
  isEnabled = () => true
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
  const isEditorReady = ref(false)
  const editorError = ref(null)

  // 使用 shallowRef 避免 Vditor 实例被深度响应式代理
  const vditorInstance = shallowRef(null)
  let VditorConstructor = null
  let cleanupShortcuts = null

  const hasShownNearLimitWarning = ref(false)

  // 子模块
  const {
    showFormatPreview,
    originalContent,
    formattedResult,
    canUndoFormat,
    canRedoFormat,
    handleAutoFormat,
    applyFormat: applyFormatInternal,
    cancelFormat,
    handleUndoFormat: handleUndoFormatInternal,
    handleRedoFormat: handleRedoFormatInternal,
    updateUndoRedoState,
  } = useAutoFormat(vditorInstance)

  const { handleUploadImage } = useImageUpload(vditorInstance)

  const getEditorRootElement = () => editorRef.value?.querySelector('.vditor') || null

  const isMobileViewport = () => {
    if (typeof window === 'undefined') return false
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia('(max-width: 767px)').matches
    }
    return window.innerWidth <= 767
  }

  const getToolbarConfig = () => {
    if (isMobileViewport()) {
      return MOBILE_TOOLBAR
    }
    return createBlogEditorToolbar({
      onAutoFormat: handleAutoFormat,
      onUndoFormat: handleUndoFormat,
      onRedoFormat: handleRedoFormat,
    })
  }

  const updateUI = () => {
    const rootElement = getEditorRootElement()
    updateUndoRedoState(rootElement, updateToolbarButtonState)
  }

  const applyFormat = result => applyFormatInternal(result, updateUI)
  const handleUndoFormat = () => handleUndoFormatInternal(updateUI)
  const handleRedoFormat = () => handleRedoFormatInternal(updateUI)

  const getValue = () => (vditorInstance.value ? vditorInstance.value.getValue() : '')
  const getHTML = () => (vditorInstance.value ? vditorInstance.value.getHTML() : '')
  const setValue = value => {
    if (vditorInstance.value) vditorInstance.value.setValue(value || '')
  }
  const clear = () => {
    if (vditorInstance.value) vditorInstance.value.setValue('')
  }
  const focus = () => {
    if (vditorInstance.value && typeof vditorInstance.value.focus === 'function')
      vditorInstance.value.focus()
  }
  const blur = () => {
    if (vditorInstance.value && typeof vditorInstance.value.blur === 'function')
      vditorInstance.value.blur()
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
      handleAutoFormat
    )
    bindToolbarButtonKeyboard(
      rootElement,
      '.vditor-toolbar__item--undo-format',
      '撤销排版 (Ctrl+Alt+Z)',
      handleUndoFormat,
      () => canUndoFormat.value
    )
    bindToolbarButtonKeyboard(
      rootElement,
      '.vditor-toolbar__item--redo-format',
      '重做排版 (Ctrl+Alt+Y)',
      handleRedoFormat,
      () => canRedoFormat.value
    )
  }

  const debouncedInput = debounce(
    value => {
      emit('update:modelValue', value)
      emit('change', value)
    },
    Number.isFinite(props.debounceDelay) && props.debounceDelay >= 0
      ? props.debounceDelay
      : getDebounceDelay()
  )

  const destroyEditor = () => {
    if (!vditorInstance.value) return

    // 清理可能的全局事件监听器
    if (typeof vditorInstance.value.destroy === 'function') {
      vditorInstance.value.destroy()
    }

    // 清理 DOM 引用
    const element = editorRef.value
    if (element) {
      element.innerHTML = ''
    }

    vditorInstance.value = null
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

      vditorInstance.value = new VditorConstructor(editorRef.value, {
        height: props.height,
        placeholder: props.placeholder,
        theme,
        icon: 'ant',
        mode,
        cdn: VDITOR_CDN_BASE, // 优先使用 CDN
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

            if (
              length > MAX_CONTENT_LENGTH * WARNING_THRESHOLD_RATIO &&
              !hasShownNearLimitWarning.value
            ) {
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
        toolbar: getToolbarConfig(),
        after: () => {
          const initDuration = Math.round(performance.now() - initStartTime)

          trackPerformance('editor-init', {
            duration: initDuration,
            theme,
            mode,
          })

          isEditorReady.value = true
          editorError.value = null
          if (props.modelValue && vditorInstance.value) {
            vditorInstance.value.setValue(props.modelValue)
          }
          updateUI()
          setupToolbarAccessibility()
          emit('ready')

          const shouldAutoFocus = Boolean(props.autoFocus) && !isMobileViewport()
          if (
            shouldAutoFocus &&
            vditorInstance.value &&
            typeof vditorInstance.value.focus === 'function'
          ) {
            vditorInstance.value.focus()
          }
        },
        input: debouncedInput,
        focus: value => {
          emit('focus', value)
        },
        blur: value => {
          emit('blur', value)
        },
        select: value => {
          emit('select', value)
        },
        esc: value => {
          emit('esc', value)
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
      if (!vditorInstance.value) return
      if (vditorInstance.value.getValue() === newValue) return
      vditorInstance.value.setValue(newValue || '')
    }
  )

  watch(
    () => props.theme,
    newTheme => {
      if (vditorInstance.value && newTheme) {
        vditorInstance.value.setTheme(newTheme)
      }
    }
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
    formattedResult,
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
