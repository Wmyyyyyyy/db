<template>
  <div class="blog-editor">
    <div ref="editorRef" class="vditor-container"></div>

    <!-- 格式化预览对话框 -->
    <FormatPreviewDialog
      v-model="showFormatPreview"
      :original-content="originalContent"
      @apply="applyFormat"
      @cancel="cancelFormat"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import Vditor from 'vditor'
import 'vditor/dist/index.css'
import { uploadApi } from '@/api/upload'
import { ElMessage } from 'element-plus'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'
import { getGlobalHistory } from '@/utils/format-history'
import FormatPreviewDialog from './FormatPreviewDialog.vue'

// Props
const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  placeholder: {
    type: String,
    default: '请输入内容...',
  },
  height: {
    type: String,
    default: '500px',
  },
})

// Emits
const emit = defineEmits(['update:modelValue', 'change'])

// 编辑器实例
const editorRef = ref(null)
let vditor = null

// 格式化相关状态
const showFormatPreview = ref(false)
const originalContent = ref('')
const formatHistory = getGlobalHistory()

// 撤销/重做状态
const canUndoFormat = ref(false)
const canRedoFormat = ref(false)

// 初始化编辑器
const initEditor = () => {
  if (!editorRef.value) return

  vditor = new Vditor(editorRef.value, {
    height: props.height,
    placeholder: props.placeholder,
    theme: 'classic',
    icon: 'ant',
    mode: 'ir', // 即时渲染模式

    // 大纲配置（禁用以避免getElementById警告）
    outline: {
      enable: false,
    },

    // 自动保存配置（禁用以避免getElementById警告）
    cache: {
      enable: false,
    },

    // 字数统计
    counter: {
      enable: true,
      type: 'markdown',
    },

    // 调整大小
    resize: {
      enable: true,
      position: 'bottom',
    },

    // 预览配置
    preview: {
      delay: 300,
      mode: 'both',
      hljs: {
        enable: true,
        lineNumber: true,
        style: 'github',
        langs: [
          'python',
          'javascript',
          'typescript',
          'java',
          'go',
          'rust',
          'c',
          'cpp',
          'csharp',
          'php',
          'ruby',
          'sql',
          'bash',
          'shell',
          'json',
          'yaml',
          'xml',
          'html',
          'css',
          'scss',
          'markdown',
          'vue',
        ],
      },
      markdown: {
        toc: true,
        mark: true,
        footnotes: true,
        autoSpace: true,
      },
    },

    // 提示配置（丰富的表情包）
    hint: {
      delay: 200,
      emoji: {
        // 基础表情
        '+1': '👍',
        '-1': '👎',
        smile: '😄',
        laughing: '😆',
        blush: '😊',
        heart: '❤️',
        heart_eyes: '😍',
        kissing_heart: '😘',
        relaxed: '☺️',
        grin: '😁',
        wink: '😉',
        stuck_out_tongue_winking_eye: '😜',
        stuck_out_tongue: '😛',
        sleeping: '😴',
        worried: '😟',
        expressionless: '😑',
        sweat_smile: '😅',
        cold_sweat: '😰',
        joy: '😂',
        sob: '😭',
        angry: '😠',
        rage: '😡',
        mask: '😷',
        scream: '😱',
        sunglasses: '😎',
        confused: '😕',
        neutral_face: '😐',
        flushed: '😳',
        dizzy_face: '😵',
        astonished: '😲',
        zipper_mouth_face: '🤐',
        thinking_face: '🤔',
        face_with_raised_eyebrow: '🤨',
        exploding_head: '🤯',
        face_with_monocle: '🧐',

        // 手势
        thumbsup: '👍',
        thumbsdown: '👎',
        ok_hand: '👌',
        punch: '👊',
        fist: '✊',
        v: '✌️',
        wave: '👋',
        hand: '✋',
        raised_hand: '🙋',
        pray: '🙏',
        point_up: '☝️',
        point_down: '👇',
        point_left: '👈',
        point_right: '👉',
        clap: '👏',
        muscle: '💪',
        handshake: '🤝',
        crossed_fingers: '🤞',

        // 符号和物品
        rocket: '🚀',
        tada: '🎉',
        gift: '🎁',
        fire: '🔥',
        star: '⭐',
        sparkles: '✨',
        zap: '⚡',
        boom: '💥',
        bulb: '💡',
        crown: '👑',
        trophy: '🏆',
        medal: '🏅',
        gem: '💎',
        ring: '💍',
        bomb: '💣',
        hourglass: '⏳',
        alarm_clock: '⏰',
        stopwatch: '⏱️',
        timer_clock: '⏲️',

        // 食物和饮料
        coffee: '☕',
        tea: '🍵',
        beer: '🍺',
        wine_glass: '🍷',
        cake: '🍰',
        pizza: '🍕',
        hamburger: '🍔',
        fries: '🍟',
        apple: '🍎',
        banana: '🍌',
        watermelon: '🍉',
        grapes: '🍇',
        strawberry: '🍓',
        peach: '🍑',
        rice: '🍚',
        ramen: '🍜',
        sushi: '🍣',
        bento: '🍱',
        dumpling: '🥟',
        moon_cake: '🥮',

        // 学习和工作
        book: '📖',
        books: '📚',
        pencil: '✏️',
        memo: '📝',
        graduation: '🎓',
        school: '🏫',
        mortar_board: '🎓',
        briefcase: '💼',
        chart_with_upwards_trend: '📈',
        chart_with_downwards_trend: '📉',
        bar_chart: '📊',
        clipboard: '📋',
        pushpin: '📌',
        paperclip: '📎',

        // 科技
        computer: '💻',
        keyboard: '⌨️',
        computer_mouse: '🖱️',
        iphone: '📱',
        calling: '📲',
        email: '📧',
        inbox_tray: '📥',
        outbox_tray: '📤',
        bell: '🔔',
        no_bell: '🔕',
        loudspeaker: '📢',
        lock: '🔒',
        unlock: '🔓',
        key: '🔑',
        mag: '🔍',
        mag_right: '🔎',
        link: '🔗',
        battery: '🔋',
        electric_plug: '🔌',

        // 状态和标记
        warning: '⚠️',
        no_entry: '⛔',
        white_check_mark: '✅',
        x: '❌',
        o: '⭕',
        question: '❓',
        grey_question: '❔',
        exclamation: '❗',
        grey_exclamation: '❕',
        heavy_plus_sign: '➕',
        heavy_minus_sign: '➖',
        heavy_multiplication_x: '✖️',
        heavy_division_sign: '➗',
        arrow_right: '➡️',
        arrow_left: '⬅️',
        arrow_up: '⬆️',
        arrow_down: '⬇️',

        // 中国传统文化
        dragon: '🐉',
        dragon_face: '🐲',
        panda: '🐼',
        bamboo: '🎋',
        tanabata_tree: '🎋',
        lantern: '🏮',
        izakaya_lantern: '🏮',
        fireworks: '🎆',
        sparkler: '🎇',
        yin_yang: '☯️',
        om: '🕉️',

        // 自然和天气
        sunny: '☀️',
        cloud: '☁️',
        partly_sunny: '⛅',
        umbrella: '☂️',
        umbrella_with_rain_drops: '☔',
        snowflake: '❄️',
        snowman: '⛄',
        comet: '☄️',
        rainbow: '🌈',
        ocean: '🌊',
        droplet: '💧',
        mountain: '⛰️',
        mountain_snow: '🏔️',
        tree: '🌲',
        evergreen_tree: '🌲',
        deciduous_tree: '🌳',
        flower: '🌸',
        blossom: '🌼',
        sunflower: '🌻',
        rose: '🌹',
        tulip: '🌷',
        cherry_blossom: '🌸',
        hibiscus: '🌺',
        four_leaf_clover: '🍀',

        // 动物
        dog: '🐶',
        cat: '🐱',
        mouse: '🐭',
        hamster: '🐹',
        rabbit: '🐰',
        fox_face: '🦊',
        bear: '🐻',
        koala: '🐨',
        tiger: '🐯',
        lion: '🦁',
        cow: '🐮',
        pig: '🐷',
        frog: '🐸',
        monkey_face: '🐵',
        see_no_evil: '🙈',
        hear_no_evil: '🙉',
        speak_no_evil: '🙊',
        bird: '🐦',
        penguin: '🐧',
        eagle: '🦅',
        duck: '🦆',
        owl: '🦉',
        bat: '🦇',
        wolf: '🐺',
        unicorn: '🦄',
        bee: '🐝',
        bug: '🐛',
        butterfly: '🦋',
        snail: '🐌',
        shell: '🐚',
        fish: '🐟',
        dolphin: '🐬',
        whale: '🐋',
        octopus: '🐙',
        crab: '🦀',
      },
    },
    upload: {
      accept: 'image/*',
      max: 5 * 1024 * 1024, // 5MB
      handler: async files => {
        const file = files[0]
        if (!file) {
          console.warn('没有选择文件')
          return null
        }

        console.log('开始上传图片:', file.name)

        try {
          // 使用异步上传
          const response = await uploadApi.uploadImage(file)
          console.log('上传响应:', response)

          if (isSuccess(response)) {
            const data = getData(response)
            const imageUrl = data?.url

            console.log('获取到图片URL:', imageUrl)

            if (imageUrl) {
              // 构建完整URL - 使用后端服务器地址
              let fullUrl
              if (imageUrl.startsWith('http')) {
                fullUrl = imageUrl
              } else {
                // 图片在后端服务器，从API_BASE_URL提取基础URL
                const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
                if (!apiBaseUrl) {
                  console.error(
                    'VITE_API_BASE_URL is not configured. Please check your environment variables.',
                  )
                  return
                }
                const backendUrl = apiBaseUrl.replace(/\/api\/v1$/, '')
                fullUrl = `${backendUrl}${imageUrl}`
              }

              console.log('完整URL:', fullUrl)

              // 手动插入图片到编辑器
              if (vditor) {
                const markdown = `![${file.name}](${fullUrl})\n`
                vditor.insertValue(markdown)
                console.log('图片已插入编辑器')
                ElMessage.success('图片上传成功')
              } else {
                console.error('vditor实例不存在')
                ElMessage.error('编辑器未初始化')
              }

              // 返回null表示已手动处理
              return null
            } else {
              console.error('响应中没有URL')
              ElMessage.error('图片上传失败：未返回URL')
            }
          } else {
            const errorMsg = getErrorMessage(response)
            console.error('上传失败:', errorMsg)
            ElMessage.error(`图片上传失败：${errorMsg}`)
          }
        } catch (error) {
          console.error('图片上传异常:', error)
          ElMessage.error(`图片上传失败：${error.message || '未知错误'}`)
        }

        return null
      },
    },
    toolbar: [
      'emoji',
      'headings',
      'bold',
      'italic',
      'strike',
      '|',
      'line',
      'quote',
      'list',
      'ordered-list',
      'check',
      '|',
      'code',
      'inline-code',
      'insert-before',
      'insert-after',
      '|',
      'upload',
      'link',
      'table',
      '|',
      'undo',
      'redo',
      '|',
      {
        name: 'auto-format',
        tipPosition: 's',
        tip: '一键排版 (Ctrl+Shift+F)',
        className: 'vditor-toolbar__item--auto-format',
        // 使用更大的图标和星星效果
        icon: '<svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/></svg>',
        click: () => {
          handleAutoFormat()
        },
      },
      {
        name: 'undo-format',
        tipPosition: 's',
        tip: '撤销排版 (Ctrl+Alt+Z)',
        className: 'vditor-toolbar__item--undo-format',
        icon: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z"/></svg>',
        click: () => {
          handleUndoFormat()
        },
      },
      {
        name: 'redo-format',
        tipPosition: 's',
        tip: '重做排版 (Ctrl+Alt+Y)',
        className: 'vditor-toolbar__item--redo-format',
        icon: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M18.4 10.6C16.55 8.99 14.15 8 11.5 8c-4.65 0-8.58 3.03-9.96 7.22L3.9 16c1.05-3.19 4.05-5.5 7.6-5.5 1.95 0 3.73.72 5.12 1.88L13 16h9V7l-3.6 3.6z"/></svg>',
        click: () => {
          handleRedoFormat()
        },
      },
      '|',
      'edit-mode',
      'outline',
      'preview',
      'fullscreen',
      'help',
    ],
    after: () => {
      // 设置初始值
      if (props.modelValue) {
        vditor.setValue(props.modelValue)
      }

      // 初始化撤销/重做按钮状态
      updateUndoRedoState()

      // 添加键盘导航支持
      setupToolbarAccessibility()
    },
    input: value => {
      // 更新v-model
      emit('update:modelValue', value)
      emit('change', value)
    },
  })
}

// 监听modelValue变化
watch(
  () => props.modelValue,
  newValue => {
    if (vditor && vditor.getValue() !== newValue) {
      vditor.setValue(newValue || '')
    }
  },
)

// 获取编辑器内容
const getValue = () => {
  return vditor ? vditor.getValue() : ''
}

// 获取HTML内容
const getHTML = () => {
  return vditor ? vditor.getHTML() : ''
}

// 设置编辑器内容
const setValue = value => {
  if (vditor) {
    vditor.setValue(value || '')
  }
}

// 清空编辑器
const clear = () => {
  if (vditor) {
    vditor.setValue('')
  }
}

// 一键排版功能
const handleAutoFormat = () => {
  if (!vditor) return

  const content = vditor.getValue()
  if (!content || content.trim().length === 0) {
    ElMessage.warning('编辑器内容为空，无需排版')
    return
  }

  try {
    // 保存原始内容
    originalContent.value = content

    // 显示预览对话框（FormatPreviewDialog会自己进行格式化）
    showFormatPreview.value = true
  } catch (error) {
    console.error('排版失败:', error)
    ElMessage.error('排版失败，请稍后重试')
  }
}

// 应用排版结果
const applyFormat = result => {
  if (vditor && result && result.formatted) {
    // 保存到历史记录
    formatHistory.push({
      original: originalContent.value,
      formatted: result.formatted,
      template: result.template || 'default',
      timestamp: new Date(),
    })

    // 应用排版
    vditor.setValue(result.formatted)

    // 更新撤销/重做状态
    updateUndoRedoState()

    ElMessage.success('排版已应用')
    showFormatPreview.value = false

    // 清空临时内容
    originalContent.value = ''
  }
}

// 取消排版
const cancelFormat = () => {
  showFormatPreview.value = false
  originalContent.value = ''
}

// 撤销排版
const handleUndoFormat = () => {
  if (!vditor) return

  if (!formatHistory.canUndo()) {
    ElMessage.warning('没有可撤销的排版操作')
    return
  }

  try {
    const record = formatHistory.undo()
    if (record) {
      vditor.setValue(record.original)
      ElMessage.success('已撤销排版')
      updateUndoRedoState()
    }
  } catch (error) {
    console.error('撤销排版失败:', error)
    ElMessage.error('撤销失败')
  }
}

// 重做排版
const handleRedoFormat = () => {
  if (!vditor) return

  if (!formatHistory.canRedo()) {
    ElMessage.warning('没有可重做的排版操作')
    return
  }

  try {
    const record = formatHistory.redo()
    if (record) {
      vditor.setValue(record.formatted)
      ElMessage.success('已重做排版')
      updateUndoRedoState()
    }
  } catch (error) {
    console.error('重做排版失败:', error)
    ElMessage.error('重做失败')
  }
}

// 更新撤销/重做按钮状态
const updateUndoRedoState = () => {
  canUndoFormat.value = formatHistory.canUndo()
  canRedoFormat.value = formatHistory.canRedo()

  // 更新工具栏按钮的禁用状态
  if (vditor) {
    const undoBtn = document.querySelector('.vditor-toolbar__item--undo-format')
    const redoBtn = document.querySelector('.vditor-toolbar__item--redo-format')

    if (undoBtn) {
      if (canUndoFormat.value) {
        undoBtn.classList.remove('vditor-toolbar__item--disabled')
        undoBtn.setAttribute('aria-disabled', 'false')
      } else {
        undoBtn.classList.add('vditor-toolbar__item--disabled')
        undoBtn.setAttribute('aria-disabled', 'true')
      }
    }

    if (redoBtn) {
      if (canRedoFormat.value) {
        redoBtn.classList.remove('vditor-toolbar__item--disabled')
        redoBtn.setAttribute('aria-disabled', 'false')
      } else {
        redoBtn.classList.add('vditor-toolbar__item--disabled')
        redoBtn.setAttribute('aria-disabled', 'true')
      }
    }
  }
}

// 快捷键支持
const setupKeyboardShortcuts = () => {
  const handleKeyDown = e => {
    // Ctrl+Shift+F (Windows) 或 Cmd+Shift+F (Mac) - 一键排版
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'F') {
      e.preventDefault()
      handleAutoFormat()
    }

    // Ctrl+Alt+Z (Windows) 或 Cmd+Alt+Z (Mac) - 撤销排版
    if ((e.ctrlKey || e.metaKey) && e.altKey && e.key === 'z') {
      e.preventDefault()
      handleUndoFormat()
    }

    // Ctrl+Alt+Y (Windows) 或 Cmd+Alt+Y (Mac) - 重做排版
    if ((e.ctrlKey || e.metaKey) && e.altKey && e.key === 'y') {
      e.preventDefault()
      handleRedoFormat()
    }
  }

  document.addEventListener('keydown', handleKeyDown)

  return () => {
    document.removeEventListener('keydown', handleKeyDown)
  }
}

// 设置工具栏可访问性
const setupToolbarAccessibility = () => {
  // 为自定义工具栏按钮添加可访问性属性
  const autoFormatBtn = document.querySelector('.vditor-toolbar__item--auto-format')
  const undoFormatBtn = document.querySelector('.vditor-toolbar__item--undo-format')
  const redoFormatBtn = document.querySelector('.vditor-toolbar__item--redo-format')

  if (autoFormatBtn) {
    // 添加 tabindex 使按钮可通过 Tab 键聚焦
    autoFormatBtn.setAttribute('tabindex', '0')
    // 添加 aria-label 用于屏幕阅读器
    autoFormatBtn.setAttribute('aria-label', '一键排版 (Ctrl+Shift+F)')
    // 添加 role 属性
    autoFormatBtn.setAttribute('role', 'button')

    // 添加键盘事件监听
    autoFormatBtn.addEventListener('keydown', e => {
      // Enter 或 Space 键触发点击
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        handleAutoFormat()
      }
    })
  }

  if (undoFormatBtn) {
    undoFormatBtn.setAttribute('tabindex', '0')
    undoFormatBtn.setAttribute('aria-label', '撤销排版 (Ctrl+Alt+Z)')
    undoFormatBtn.setAttribute('role', 'button')
    undoFormatBtn.setAttribute('aria-disabled', !canUndoFormat.value)

    undoFormatBtn.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && canUndoFormat.value) {
        e.preventDefault()
        handleUndoFormat()
      }
    })
  }

  if (redoFormatBtn) {
    redoFormatBtn.setAttribute('tabindex', '0')
    redoFormatBtn.setAttribute('aria-label', '重做排版 (Ctrl+Alt+Y)')
    redoFormatBtn.setAttribute('role', 'button')
    redoFormatBtn.setAttribute('aria-disabled', !canRedoFormat.value)

    redoFormatBtn.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && canRedoFormat.value) {
        e.preventDefault()
        handleRedoFormat()
      }
    })
  }
}

// 暴露方法给父组件
defineExpose({
  getValue,
  getHTML,
  setValue,
  clear,
  handleAutoFormat,
})

// 生命周期
onMounted(() => {
  initEditor()
  // 设置快捷键
  const cleanupShortcuts = setupKeyboardShortcuts()

  // 组件卸载时清理
  onBeforeUnmount(() => {
    cleanupShortcuts()
  })
})

onBeforeUnmount(() => {
  if (vditor) {
    vditor.destroy()
    vditor = null
  }
})
</script>

<style scoped>
  .blog-editor {
    width: 100%;
  }

  .vditor-container {
    border-radius: 8px;
    overflow: hidden;
  }

  /* 自定义Vditor样式 */
  :deep(.vditor) {
    border: 1px solid #e2e8f0;
    border-radius: 8px;
  }

  :deep(.vditor-toolbar) {
    background-color: #f8fafc;
    border-bottom: 1px solid #e2e8f0;
  }

  :deep(.vditor-toolbar__item) {
    color: #475569;
  }

  :deep(.vditor-toolbar__item:hover) {
    background-color: #e2e8f0;
  }

  :deep(.vditor-ir) {
    font-family: 'Noto Sans SC', sans-serif;
  }

  :deep(.vditor-ir pre.vditor-reset) {
    font-family: 'Noto Serif SC', serif;
    line-height: 1.8;
    color: #1e293b;
  }

  /* 自定义排版按钮样式 - 更醒目 */
  :deep(.vditor-toolbar__item--auto-format) {
    color: #f97316; /* 使用橙色（点睛橙）更醒目 */
    background-color: #fff7ed; /* 浅橙色背景 */
    border-radius: 4px;
    margin: 0 2px;
    position: relative;
  }

  :deep(.vditor-toolbar__item--auto-format:hover) {
    background-color: #ffedd5;
    color: #ea580c;
    transform: scale(1.05); /* 悬停时轻微放大 */
    transition: all 0.2s ease;
  }

  :deep(.vditor-toolbar__item--auto-format:focus) {
    outline: 2px solid #f97316;
    outline-offset: 2px;
    background-color: #ffedd5;
  }

  :deep(.vditor-toolbar__item--auto-format svg) {
    fill: currentColor;
    width: 18px;
    height: 18px;
  }

  /* 为所有工具栏按钮添加统一的 tooltip 样式 */
  :deep(.vditor-toolbar__item) {
    position: relative;
  }

  /* 使用 Vditor 自带的 tooltip 机制，只需要确保样式统一 */
  :deep(.vditor-tooltipped) {
    position: relative;
  }

  /* 自定义 Vditor tooltip 样式 */
  :deep(.vditor-tooltipped::after) {
    background-color: #1e293b !important;
    color: #fff !important;
    padding: 4px 8px !important;
    border-radius: 4px !important;
    font-size: 12px !important;
    white-space: nowrap !important;
    z-index: 1000 !important;
  }

  :deep(.vditor-tooltipped::before) {
    border-bottom-color: #1e293b !important;
    z-index: 1001 !important;
  }

  /* 撤销排版按钮样式 */
  :deep(.vditor-toolbar__item--undo-format) {
    color: #64748b;
  }

  :deep(.vditor-toolbar__item--undo-format:hover:not(.vditor-toolbar__item--disabled)) {
    background-color: #f1f5f9;
    color: #475569;
  }

  :deep(.vditor-toolbar__item--undo-format:focus:not(.vditor-toolbar__item--disabled)) {
    outline: 2px solid #64748b;
    outline-offset: 2px;
    background-color: #f1f5f9;
  }

  :deep(.vditor-toolbar__item--undo-format.vditor-toolbar__item--disabled) {
    opacity: 0.4;
    cursor: not-allowed;
  }

  /* 重做排版按钮样式 */
  :deep(.vditor-toolbar__item--redo-format) {
    color: #64748b;
  }

  :deep(.vditor-toolbar__item--redo-format:hover:not(.vditor-toolbar__item--disabled)) {
    background-color: #f1f5f9;
    color: #475569;
  }

  :deep(.vditor-toolbar__item--redo-format:focus:not(.vditor-toolbar__item--disabled)) {
    outline: 2px solid #64748b;
    outline-offset: 2px;
    background-color: #f1f5f9;
  }

  :deep(.vditor-toolbar__item--redo-format.vditor-toolbar__item--disabled) {
    opacity: 0.4;
    cursor: not-allowed;
  }
</style>
