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
let cdnAvailable = true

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

    let timeoutId = null
    const TIMEOUT = 10000 // 10秒超时

    const cleanup = () => {
      if (timeoutId) clearTimeout(timeoutId)
      link.onload = null
      link.onerror = null
    }

    link.onload = () => {
      cleanup()
      resolve(true)
    }

    link.onerror = () => {
      cleanup()
      reject(new Error(`Failed to load style: ${url}`))
    }

    timeoutId = setTimeout(() => {
      cleanup()
      // 从DOM中移除link元素
      if (link.parentNode === document.head) {
        document.head.removeChild(link)
      }
      reject(new Error(`Style load timeout: ${url}`))
    }, TIMEOUT)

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

  try {
    await loadStyle(`${VDITOR_CDN_BASE}/dist/index.css`)
    vditorStyleInjected = true
  } catch (e) {
    console.warn('[Vditor] CDN style failed, falling back to local...', e)
    cdnAvailable = false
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
    const module = await import('vditor')
    cachedVditorConstructor = module.default
    return cachedVditorConstructor
  } catch (e) {
    console.error('[Vditor] Failed to load module', e)
    throw e
  }
}

/**
 * 预加载Vditor资源
 * 在浏览器空闲时开始加载CSS和JS，加速后续编辑器初始化
 */
function preloadVditorResources() {
  // 避免重复预加载
  if (window.__VDITOR_PRELOAD_STARTED__) return
  window.__VDITOR_PRELOAD_STARTED__ = true

  // 使用requestIdleCallback在浏览器空闲时加载
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(
      () => {
        startPreload()
      },
      { timeout: 3000 }
    ) // 最多等待3秒
  } else {
    // 不支持requestIdleCallback时，延迟1秒加载
    setTimeout(startPreload, 1000)
  }

  function startPreload() {
    // 静默预加载CSS（CDN优先，本地回退）
    const preloadCSS = async () => {
      if (vditorStyleInjected) return

      try {
        await loadStyle(`${VDITOR_CDN_BASE}/dist/index.css`)
        vditorStyleInjected = true
      } catch (e) {
        // CDN失败，静默尝试本地
        try {
          await loadStyle(`${VDITOR_LOCAL_BASE}/dist/index.css`)
          vditorStyleInjected = true
        } catch (localError) {
          // 静默忽略预加载错误
        }
      }
    }

    // 静默预加载JS构造函数
    const preloadJS = async () => {
      if (cachedVditorConstructor) return

      try {
        const module = await import('vditor')
        cachedVditorConstructor = module.default
      } catch (e) {
        // 静默忽略预加载错误
      }
    }

    // 并行预加载，不等待完成
    Promise.allSettled([preloadCSS(), preloadJS()])
      .then(() => {
        window.__VDITOR_PRELOAD_COMPLETED__ = true
      })
      .catch(() => {
        // 静默忽略错误
      })
  }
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

  const vditorInstance = shallowRef(null)
  let VditorConstructor = null
  let cleanupShortcuts = null

  const hasShownNearLimitWarning = ref(false)

  const { handleAutoFormat } = useAutoFormat(vditorInstance)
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
    })
  }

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
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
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

    if (typeof vditorInstance.value.destroy === 'function') {
      vditorInstance.value.destroy()
    }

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
      // 并行加载CSS和JS构造函数
      const [_, constructor] = await Promise.all([
        ensureVditorStyle(),
        VditorConstructor || loadVditorConstructor(),
      ])
      VditorConstructor = constructor

      const theme = props.theme || 'classic'
      const mode = props.mode || 'ir'

      vditorInstance.value = new VditorConstructor(editorRef.value, {
        height: props.height,
        placeholder: props.placeholder,
        theme,
        icon: 'ant',
        mode,
        cdn: cdnAvailable ? VDITOR_CDN_BASE : VDITOR_LOCAL_BASE,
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

// 导出预加载函数
export { preloadVditorResources }
