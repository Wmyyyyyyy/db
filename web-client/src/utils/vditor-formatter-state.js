/**
 * 基于状态模式的 Markdown 排版引擎
 *
 * 使用状态模式重构排版逻辑，提高可维护性和可扩展性
 * 每个状态类负责处理特定类型的 Markdown 元素
 */

/**
 * 基础状态类
 */
class FormattingState {
  /**
   * 处理一行内容
   * @param {string} line - 当前行
   * @param {Object} context - 上下文信息
   * @returns {string|null} 下一个状态名称
   */
  process(_, __) {
    throw new Error('Method must be implemented in subclass')
  }

  /**
   * 状态进入时的钩子
   */
  onEnter(_context) {} // eslint-disable-line no-unused-vars

  /**
   * 状态退出时的钩子
   */
  onExit(_context) {} // eslint-disable-line no-unused-vars
}

/**
 * 正常段落状态
 */
class NormalState extends FormattingState {
  process(line, context) {
    const trimmed = line.trim()

    // 空行处理
    if (trimmed === '') {
      context.output.push(line)
      return 'normal'
    }

    // 代码块
    if (trimmed.startsWith('```')) {
      context.output.push(line)
      return 'codeBlock'
    }

    // 引用块
    if (trimmed.startsWith('>')) {
      context.output.push(line)
      return 'blockquote'
    }

    // 列表
    if (/^[-*+]\s/.test(trimmed) || /^\d+\.\s/.test(trimmed)) {
      context.output.push(line)
      return 'list'
    }

    // 标题
    if (/^#{1,6}\s/.test(trimmed)) {
      context.output.push(this.normalizeHeading(line))
      return 'normal'
    }

    // 普通段落
    context.output.push(line)

    // 自动添加段落间距
    const nextLine = context.lines[context.index + 1]
    if (nextLine && nextLine.trim() && !nextLine.trim().startsWith('#')) {
      context.output.push('')
    }

    return 'normal'
  }

  /**
   * 标准化标题格式
   */
  normalizeHeading(line) {
    const match = line.match(/^(#{1,6})\s+(.+)$/)
    if (!match) return line

    const [, hashes, title] = match
    const level = hashes.length

    // 标题前后空行规则
    const before = level <= 2 ? '\n\n' : '\n'
    const after = level <= 2 ? '\n\n' : '\n'

    return `${before}${hashes} ${title.trim()}${after}`
  }
}

/**
 * 代码块状态
 */
class CodeBlockState extends FormattingState {
  onEnter(context) {
    // 确保代码块前有换行
    if (context.output.length > 0 && context.output[context.output.length - 1] !== '') {
      context.output.push('')
    }
  }

  process(line, context) {
    context.output.push(line)

    // 检查是否结束代码块
    if (line.trim().startsWith('```') && context.output.length > 1) {
      context.output.push('')
      return 'normal'
    }

    return 'codeBlock'
  }
}

/**
 * 引用块状态
 */
class BlockquoteState extends FormattingState {
  onEnter(context) {
    // 确保引用块前有换行
    if (context.output.length > 0 && context.output[context.output.length - 1] !== '') {
      context.output.push('')
    }
  }

  process(line, context) {
    const trimmed = line.trim()

    // 继续引用
    if (trimmed.startsWith('>')) {
      context.output.push(line)
      return 'blockquote'
    }

    // 引用内的空行
    if (trimmed === '') {
      context.output.push(line)
      return 'blockquote'
    }

    // 结束引用
    context.output.push(line)
    context.output.push('')
    return 'normal'
  }
}

/**
 * 列表状态
 */
class ListState extends FormattingState {
  onEnter(context) {
    // 确保列表前有换行
    if (context.output.length > 0 && context.output[context.output.length - 1] !== '') {
      context.output.push('')
    }
  }

  process(line, context) {
    const trimmed = line.trim()

    // 继续列表项
    if (/^[-*+]\s/.test(trimmed) || /^\d+\.\s/.test(trimmed)) {
      // 规范化列表缩进
      const normalizedLine = this.normalizeListIndent(line)
      context.output.push(normalizedLine)
      return 'list'
    }

    // 列表内的空行
    if (trimmed === '') {
      context.output.push(line)
      return 'list'
    }

    // 结束列表
    context.output.push(line)
    context.output.push('')
    return 'normal'
  }

  /**
   * 规范化列表缩进
   */
  normalizeListIndent(line) {
    const indent = line.match(/^\s*/)[0].length
    const level = Math.floor(indent / 2)

    // 限制最大嵌套层级为 3
    if (level > 2) {
      return `${'  '.repeat(2)}${line.trim()}`
    }

    return line
  }
}

/**
 * 图片状态（处理图片分组）
 */
class ImageState extends FormattingState {
  constructor() {
    super()
    this.imageBuffer = []
  }

  process(line, context) {
    const trimmed = line.trim()

    // 检测图片
    if (/!\[([^\]]*)\]\(([^)]+)\)/.test(trimmed)) {
      this.imageBuffer.push(line)
      return 'image'
    }

    // 刷新图片缓冲
    this.flushImages(context)

    // 继续正常处理
    if (trimmed === '') {
      context.output.push(line)
      return 'normal'
    }

    context.output.push(line)
    return 'normal'
  }

  /**
   * 刷新图片缓冲区
   */
  flushImages(context) {
    if (this.imageBuffer.length === 0) return

    // 2-4 张图片使用网格布局
    if (this.imageBuffer.length >= 2 && this.imageBuffer.length <= 4) {
      context.output.push(
        '',
        '<!-- image-grid-start -->',
        ...this.imageBuffer,
        '<!-- image-grid-end -->',
        ''
      )
    } else {
      // 单张或过多图片，单独显示
      this.imageBuffer.forEach(imageLine => {
        context.output.push('', imageLine, '')
      })
    }

    this.imageBuffer = []
  }

  onExit(context) {
    this.flushImages(context)
  }
}

/**
 * 状态模式排版引擎
 */
export class StateBasedFormatEngine {
  constructor() {
    this.states = {
      normal: new NormalState(),
      codeBlock: new CodeBlockState(),
      blockquote: new BlockquoteState(),
      list: new ListState(),
      image: new ImageState(),
    }
    this.currentState = this.states.normal
  }

  /**
   * 格式化 Markdown 内容
   * @param {string} markdown - 原始 Markdown
   * @returns {string} 格式化后的 Markdown
   */
  format(markdown) {
    const lines = markdown.split('\n')
    const context = {
      lines,
      index: 0,
      output: [],
    }

    this.currentState = this.states.normal

    for (let i = 0; i < lines.length; i++) {
      context.index = i
      const line = lines[i]

      const nextState = this.currentState.process(line, context)
      if (
        nextState &&
        nextState !== this.currentState.constructor.name.replace('State', '').toLowerCase()
      ) {
        this.currentState.onExit?.(context)
        this.currentState = this.states[nextState]
        this.currentState.onEnter?.(context)
      }
    }

    // 退出最终状态
    this.currentState.onExit?.(context)

    // 清理多余空行
    return this.cleanExtraNewlines(context.output.join('\n'))
  }

  /**
   * 清理多余空行
   */
  cleanExtraNewlines(text) {
    return text.replace(/\n{3,}/g, '\n\n').trim()
  }

  /**
   * 分块格式化（适合大文件）
   * @param {string} markdown - 原始 Markdown
   * @param {number} chunkSize - 块大小
   * @returns {string} 格式化后的 Markdown
   */
  formatInChunks(markdown, chunkSize = 5000) {
    if (markdown.length <= chunkSize) {
      return this.format(markdown)
    }

    const chunks = this.splitIntoChunks(markdown, chunkSize)
    const results = chunks.map(chunk => this.format(chunk))

    return results.join('\n\n')
  }

  /**
   * 分割内容为块
   */
  splitIntoChunks(markdown, chunkSize) {
    const lines = markdown.split('\n')
    const chunks = []
    let currentChunk = []
    let currentSize = 0

    for (const line of lines) {
      currentChunk.push(line)
      currentSize += line.length

      if (currentSize >= chunkSize) {
        chunks.push(currentChunk.join('\n'))
        currentChunk = []
        currentSize = 0
      }
    }

    if (currentChunk.length > 0) {
      chunks.push(currentChunk.join('\n'))
    }

    return chunks
  }
}

/**
 * 中文标点优化器
 */
export class ChinesePunctuationOptimizer {
  /**
   * 优化中文标点符号
   * @param {string} markdown - 原始 Markdown
   * @returns {string} 优化后的 Markdown
   */
  static optimize(markdown) {
    return (
      markdown
        // 统一省略号
        .replace(/\.{3,}/g, '……')
        // 统一破折号
        .replace(/-{2,}/g, '——')
        // 中英文之间添加空格
        .replace(/([\u4e00-\u9fa5])([a-zA-Z])/g, '$1 $2')
        .replace(/([a-zA-Z])([\u4e00-\u9fa5])/g, '$1 $2')
        // 中文与数字之间添加空格
        .replace(/([\u4e00-\u9fa5])(\d)/g, '$1 $2')
        .replace(/(\d)([\u4e00-\u9fa5])/g, '$1 $2')
        // 优化中文引号
        .replace(/"([^"]+)"/g, '"$1"')
        .replace(/'([^']+)'/g, '"$1"')
        // 优化中文括号
        .replace(/\(([^)]+)\)/g, '（$1）')
        // 移除中文标点前的空格
        .replace(/\s+([,.!?;:,,.!?])/g, '$1')
        // 优化连续空格
        .replace(/[ \t]+/g, ' ')
    )
  }

  /**
   * 优化段落间距（针对中文排版）
   * @param {string} markdown - 原始 Markdown
   * @returns {string} 优化后的 Markdown
   */
  static optimizeParagraphSpacing(markdown) {
    const lines = markdown.split('\n')
    const output = []

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      output.push(line)

      // 在中文字符段落后添加空行
      if (/[\u4e00-\u9fa5]$/.test(line.trim()) && i < lines.length - 1) {
        const nextLine = lines[i + 1].trim()
        if (
          nextLine &&
          !nextLine.startsWith('#') &&
          !nextLine.startsWith('>') &&
          !/^[-*+]/.test(nextLine)
        ) {
          output.push('')
        }
      }
    }

    return output.join('\n')
  }
}

/**
 * 组合排版引擎（状态模式 + 中文优化）
 */
export class CombinedFormatEngine {
  constructor(options = {}) {
    this.options = {
      enableChineseOptimization: true,
      enableChunking: false,
      chunkSize: 5000,
      ...options,
    }
    this.stateEngine = new StateBasedFormatEngine()
  }

  /**
   * 格式化 Markdown
   * @param {string} markdown - 原始 Markdown
   * @returns {Object} 格式化结果和统计信息
   */
  format(markdown) {
    const startTime = performance.now()
    const originalLength = markdown.length

    let result = markdown

    // 1. 基础格式化（状态模式）
    if (this.options.enableChunking) {
      result = this.stateEngine.formatInChunks(result, this.options.chunkSize)
    } else {
      result = this.stateEngine.format(result)
    }

    // 2. 中文优化
    if (this.options.enableChineseOptimization) {
      result = ChinesePunctuationOptimizer.optimize(result)
      result = ChinesePunctuationOptimizer.optimizeParagraphSpacing(result)
    }

    // 3. 最终清理
    result = result.replace(/\n{3,}/g, '\n\n').trim()

    const duration = performance.now() - startTime
    const formattedLength = result.length

    return {
      content: result,
      stats: {
        originalLength,
        formattedLength,
        duration: Math.round(duration),
        optimization: formattedLength - originalLength,
      },
    }
  }
}
