import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import Vditor from 'vditor'
import 'vditor/dist/index.css'
import { ElMessage } from 'element-plus'
import { uploadApi } from '@/api/upload'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'
import { getGlobalHistory } from '@/utils/format-history'
import { toAbsoluteImageURL } from '@/utils/envConfig'
import {
  BLOG_EDITOR_PREVIEW_LANGS,
  BLOG_EDITOR_EMOJIS,
  createBlogEditorToolbar,
} from '@/constants/blogEditor'

const VDITOR_CDN_LIST = [
  'https://cdn.jsdelivr.net/npm/vditor@3.10.4',
  'https://unpkg.com/vditor@3.10.4',
  '/vditor',
]
const VDITOR_LOCAL_CDN = '/vditor'
const DEBOUNCE_DELAY = 150
const MAX_CONTENT_LENGTH = 50000

let cachedCdn = null

async function getAvailableCdn() {
  if (cachedCdn) return cachedCdn
  
  const testFile = '/dist/index.min.js'
  
  for (const cdn of VDITOR_CDN_LIST) {
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 3000)
      
      const response = await fetch(cdn + testFile, {
        method: 'HEAD',
        signal: controller.signal,
      })
      
      clearTimeout(timeoutId)
      
      if (response.ok) {
        cachedCdn = cdn
        console.log(`[Vditor] Using CDN: ${cdn}`)
        return cdn
      }
    } catch (e) {
      console.warn(`[Vditor] CDN ${cdn} not available:`, e.message)
    }
  }
  
  cachedCdn = VDITOR_LOCAL_CDN
  console.log(`[Vditor] Fallback to local: ${VDITOR_LOCAL_CDN}`)
  return VDITOR_LOCAL_CDN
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

function debounce(fn, delay) {
  let timer = null
  return function (...args) {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      fn.apply(this, args)
    }, delay)
  }
}

const zhCNI18n = {
  'alignCenter': '居中',
  'alignLeft': '居左',
  'alignRight': '居右',
  'alternateText': '替代文本',
  'bold': '粗体',
  'both': '编辑 & 预览',
  'cancelUpload': '取消上传',
  'check': '任务列表',
  'close': '关闭',
  'code': '代码块',
  'code-theme': '代码块主题预览',
  'column': '列',
  'comment': '评论',
  'confirm': '确定',
  'content-theme': '内容主题预览',
  'copied': '已复制',
  'copy': '复制',
  'delete-column': '删除列',
  'delete-row': '删除行',
  'devtools': '开发者工具',
  'down': '下',
  'downloadTip': '该浏览器不支持下载功能',
  'edit': '编辑',
  'edit-mode': '切换编辑模式',
  'emoji': '表情',
  'export': '导出',
  'fileTypeError': '文件类型不允许上传，请压缩后再试',
  'footnoteRef': '脚注标识',
  'fullscreen': '全屏切换',
  'generate': '生成中',
  'headings': '标题',
  'heading1': '一级标题',
  'heading2': '二级标题',
  'heading3': '三级标题',
  'heading4': '四级标题',
  'heading5': '五级标题',
  'heading6': '六级标题',
  'help': '帮助',
  'imageURL': '图片地址',
  'indent': '列表缩进',
  'info': '关于',
  'inline-code': '行内代码',
  'insert-after': '末尾插入行',
  'insert-before': '起始插入行',
  'insertColumnLeft': '在左边插入一列',
  'insertColumnRight': '在右边插入一列',
  'insertRowAbove': '在上方插入一行',
  'insertRowBelow': '在下方插入一行',
  'instantRendering': '即时渲染',
  'italic': '斜体',
  'language': '语言',
  'line': '分隔线',
  'link': '链接',
  'linkRef': '引用标识',
  'list': '无序列表',
  'more': '更多',
  'nameEmpty': '文件名不能为空',
  'ordered-list': '有序列表',
  'outdent': '列表反向缩进',
  'outline': '大纲',
  'over': '超过',
  'performanceTip': '实时预览需 ${x}ms，可点击编辑 & 预览按钮进行关闭',
  'preview': '预览',
  'quote': '引用',
  'record': '开始录音/结束录音',
  'record-tip': '该设备不支持录音功能',
  'recording': '录音中...',
  'redo': '重做',
  'remove': '删除',
  'row': '行',
  'spin': '旋转',
  'splitView': '分屏预览',
  'strike': '删除线',
  'table': '表格',
  'textIsNotEmpty': '文本（不能为空）',
  'title': '标题',
  'tooltipText': '提示文本',
  'undo': '撤销',
  'up': '上',
  'update': '更新',
  'upload': '上传图片或文件',
  'uploadError': '上传错误',
  'uploading': '上传中...',
  'wysiwyg': '所见即所得',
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
  const focus = () => {
    if (vditor) vditor.focus()
  }
  const blur = () => {
    if (vditor) vditor.blur()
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

    return null
  }

  const debouncedInput = debounce(value => {
    emit('update:modelValue', value)
    emit('change', value)
  }, DEBOUNCE_DELAY)

  const preloadCriticalResources = (cdn) => {
    const resources = [
      `${cdn}/dist/js/lute/lute.min.js`,
      `${cdn}/dist/js/icons/ant.js`,
    ]

    resources.forEach(url => {
      if (document.querySelector(`link[href="${url}"]`)) return
      const link = document.createElement('link')
      link.rel = 'preload'
      link.href = url
      link.as = 'script'
      link.crossOrigin = 'anonymous'
      document.head.appendChild(link)
    })
  }

  const initEditor = async () => {
    if (!editorRef.value) {
      console.error('[BlogEditor] Editor container not found')
      editorError.value = '编辑器容器未找到'
      return
    }

    try {
      const cdn = await getAvailableCdn()
      preloadCriticalResources(cdn)

      const theme = props.theme || 'classic'
      const mode = props.mode || 'ir'

      vditor = new Vditor(editorRef.value, {
        height: props.height,
        placeholder: props.placeholder,
        theme,
        icon: 'ant',
        mode,
        cdn,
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
            if (length > MAX_CONTENT_LENGTH * 0.9) {
              ElMessage.warning(`内容已接近最大限制 (${MAX_CONTENT_LENGTH} 字符)`)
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
          isEditorReady.value = true
          editorError.value = null
          if (props.modelValue) {
            vditor.setValue(props.modelValue)
          }
          updateUndoRedoState()
          setupToolbarAccessibility()
          emit('ready')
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
      console.error('[BlogEditor] Initialization failed:', error)
      editorError.value = error.message || '编辑器初始化失败'
      ElMessage.error('编辑器初始化失败，请刷新页面重试')
    }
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
    if (vditor) {
      vditor.destroy()
      vditor = null
    }
    isEditorReady.value = false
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
  }
}
