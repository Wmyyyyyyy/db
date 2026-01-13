/**
 * Vditor 自动排版引擎
 * 
 * 提供一键自动图文排版功能，包括文本、图片、布局的自动优化
 */

/**
 * 自动排版引擎类
 */
export class AutoFormatEngine {
  constructor(template = 'default', options = {}, templateConfig = null) {
    this.template = template
    this.templateConfig = templateConfig // 存储传入的模板配置
    this.config = this.loadTemplate(template)
    
    // 性能优化配置
    this.options = {
      chunkSize: options.chunkSize || 5000, // 大文档分块大小（字符数）
      enableChunking: options.enableChunking !== false, // 是否启用分块处理
      progressCallback: options.progressCallback || null, // 进度回调函数
      enableLogging: options.enableLogging || false, // 是否启用性能日志
      ...options
    }
    
    // 性能监控数据
    this.performanceData = {
      startTime: 0,
      endTime: 0,
      duration: 0,
      chunkCount: 0,
      processedChars: 0
    }
  }

  /**
   * 加载排版模板配置
   */
  loadTemplate(templateName) {
    // 从 format-templates.js 导入模板配置
    // 注意：这里需要在构造函数中传入模板配置，而不是在这里动态导入
    // 因为浏览器环境不支持 require()
    
    // 如果已经有配置，直接返回
    if (this.templateConfig) {
      return this.templateConfig
    }
    
    // 返回默认配置（将在构造函数中设置）
    return this.config
  }

  /**
   * 格式化整篇 Markdown 内容
   * @param {string} markdown - 原始 Markdown 内容
   * @returns {string} 格式化后的 Markdown 内容
   */
  format(markdown) {
    if (!markdown || typeof markdown !== 'string') {
      throw new Error('Invalid markdown content')
    }

    // 开始性能监控
    this.performanceData.startTime = performance.now()
    this.performanceData.processedChars = 0

    try {
      let formatted

      // 检查是否需要分块处理
      if (this.options.enableChunking && markdown.length > this.options.chunkSize) {
        // 大文档使用同步分块处理
        formatted = this.formatInChunksSync(markdown)
      } else {
        formatted = this.formatContent(markdown)
        this.reportProgress(100)
      }

      // 结束性能监控
      this.performanceData.endTime = performance.now()
      this.performanceData.duration = this.performanceData.endTime - this.performanceData.startTime

      // 记录性能日志
      if (this.options.enableLogging) {
        this.logPerformance(markdown, formatted)
      }

      return formatted
    } catch (error) {
      console.error('Format error:', error)
      
      // 错误处理：返回原始内容
      this.reportProgress(100, true)
      throw error
    }
  }

  /**
   * 同步分块处理大文档
   * @param {string} markdown - 原始 Markdown 内容
   * @returns {string} 格式化后的 Markdown 内容
   */
  formatInChunksSync(markdown) {
    const chunks = this.splitIntoChunks(markdown)
    this.performanceData.chunkCount = chunks.length
    
    const formattedChunks = []
    
    for (let i = 0; i < chunks.length; i++) {
      // 格式化当前块
      const formattedChunk = this.formatContent(chunks[i])
      formattedChunks.push(formattedChunk)
      
      // 更新进度
      this.performanceData.processedChars += chunks[i].length
      const progress = Math.round(((i + 1) / chunks.length) * 100)
      this.reportProgress(progress)
    }
    
    // 合并所有块
    return formattedChunks.join('\n\n')
  }

  /**
   * 将内容分割成块
   * @param {string} markdown - 原始 Markdown 内容
   * @returns {Array<string>} 内容块数组
   */
  splitIntoChunks(markdown) {
    const chunks = []
    const lines = markdown.split('\n')
    let currentChunk = []
    let currentSize = 0
    
    for (const line of lines) {
      currentChunk.push(line)
      currentSize += line.length + 1 // +1 for newline
      
      // 当块大小超过阈值时，创建新块
      if (currentSize >= this.options.chunkSize) {
        chunks.push(currentChunk.join('\n'))
        currentChunk = []
        currentSize = 0
      }
    }
    
    // 添加最后一块
    if (currentChunk.length > 0) {
      chunks.push(currentChunk.join('\n'))
    }
    
    return chunks
  }

  /**
   * 让出主线程（使用 setTimeout 模拟）
   * @returns {Promise<void>}
   */
  yieldToMainThread() {
    return new Promise(resolve => setTimeout(resolve, 0))
  }

  /**
   * 报告进度
   * @param {number} progress - 进度百分比 (0-100)
   * @param {boolean} isError - 是否为错误状态
   */
  reportProgress(progress, isError = false) {
    if (this.options.progressCallback && typeof this.options.progressCallback === 'function') {
      this.options.progressCallback({
        progress,
        isError,
        processedChars: this.performanceData.processedChars,
        chunkCount: this.performanceData.chunkCount
      })
    }
  }

  /**
   * 记录性能日志
   * @param {string} original - 原始内容
   * @param {string} formatted - 格式化后的内容
   */
  logPerformance(original, formatted) {
    const stats = this.getFormatStats(original, formatted)
    
    console.group('📊 排版性能统计')
    console.log('⏱️  处理时间:', `${this.performanceData.duration.toFixed(2)}ms`)
    console.log('📝 原始长度:', stats.originalLength, '字符')
    console.log('📝 格式化后长度:', stats.formattedLength, '字符')
    console.log('📄 原始行数:', stats.originalLines)
    console.log('📄 格式化后行数:', stats.formattedLines)
    console.log('🖼️  图片数量:', stats.imageCount)
    console.log('📌 标题数量:', stats.headingCount)
    console.log('💻 代码块数量:', stats.codeBlockCount)
    
    if (this.performanceData.chunkCount > 0) {
      console.log('🔢 分块数量:', this.performanceData.chunkCount)
      console.log('⚡ 平均每块处理时间:', 
        `${(this.performanceData.duration / this.performanceData.chunkCount).toFixed(2)}ms`)
    }
    
    console.groupEnd()
  }

  /**
   * 格式化内容（核心逻辑）
   * @param {string} markdown - Markdown 内容
   * @returns {string} 格式化后的内容
   */
  formatContent(markdown) {
    let formatted = markdown

    // 检测内容类型
    const contentType = this.detectContentType(formatted)
    
    // 如果是纯文本，先转换为 Markdown
    if (contentType === 'plain-text') {
      formatted = this.convertPlainTextToMarkdown(formatted)
    }

    // 1. 格式化标题
    formatted = this.formatHeadings(formatted)

    // 2. 格式化段落
    formatted = this.formatParagraphs(formatted)

    // 3. 格式化引用
    formatted = this.formatQuotes(formatted)

    // 4. 格式化代码块
    formatted = this.formatCodeBlocks(formatted)

    // 5. 格式化列表
    formatted = this.formatLists(formatted)

    // 6. 格式化图片
    formatted = this.formatImages(formatted)

    // 7. 清理多余空行
    formatted = this.cleanupExtraLines(formatted)

    return formatted
  }

  /**
   * 检测内容类型
   * @param {string} content - 内容
   * @returns {string} 'markdown' | 'plain-text'
   */
  detectContentType(content) {
    // 检测是否包含 Markdown 语法
    const markdownPatterns = [
      /^#{1,6}\s+/m,           // 标题
      /^\*\*.*\*\*/m,          // 粗体
      /^_.*_/m,                // 斜体
      /^\[.*\]\(.*\)/m,        // 链接
      /^!\[.*\]\(.*\)/m,       // 图片
      /^```/m,                 // 代码块
      /^>\s+/m,                // 引用
      /^[-*+]\s+/m,            // 无序列表
      /^\d+\.\s+/m             // 有序列表
    ]

    for (const pattern of markdownPatterns) {
      if (pattern.test(content)) {
        return 'markdown'
      }
    }

    return 'plain-text'
  }

  /**
   * 将纯文本转换为 Markdown
   * @param {string} text - 纯文本
   * @returns {string} Markdown 格式
   */
  convertPlainTextToMarkdown(text) {
    let lines = text.split('\n')
    let result = []
    let inParagraph = false

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      const trimmed = line.trim()

      // 空行
      if (trimmed === '') {
        if (inParagraph) {
          result.push('')
          inParagraph = false
        }
        continue
      }

      // 检测可能的标题（全大写、较短、后面跟空行）
      const nextLine = i < lines.length - 1 ? lines[i + 1].trim() : ''
      const isLikelyTitle = (
        trimmed.length < 50 &&
        (trimmed === trimmed.toUpperCase() || // 全大写
         nextLine === '' || // 后面是空行
         /^[一二三四五六七八九十、（）()]+$/.test(trimmed)) // 中文序号
      )

      if (isLikelyTitle && !inParagraph) {
        // 转换为二级标题
        result.push(`## ${trimmed}`)
        result.push('')
        continue
      }

      // 检测列表项（以数字、字母、符号开头）
      const listMatch = trimmed.match(/^([0-9]+[.、)]|[①-⑩]|[一二三四五六七八九十][.、)]|[•·-])\s*(.+)/)
      if (listMatch) {
        // 转换为 Markdown 列表
        result.push(`- ${listMatch[2]}`)
        inParagraph = false
        continue
      }

      // 检测引用（以"引用"、"摘自"、"——"等开头）
      if (trimmed.startsWith('——') || 
          trimmed.startsWith('—') ||
          trimmed.match(/^(引用|摘自|来源)[：:]/)) {
        result.push(`> ${trimmed}`)
        result.push('')
        inParagraph = false
        continue
      }

      // 普通段落
      result.push(trimmed)
      inParagraph = true
    }

    return result.join('\n')
  }

  /**
   * 格式化选中的 Markdown 内容
   * @param {string} markdown - 选中的 Markdown 内容
   * @returns {string} 格式化后的 Markdown 内容
   */
  formatSelection(markdown) {
    // 选中内容的格式化逻辑与整篇相同
    return this.format(markdown)
  }

  /**
   * 格式化标题
   */
  formatHeadings(markdown) {
    // 确保标题前后有适当的空行
    let formatted = markdown

    // 根据模板配置调整标题格式
    const h1Config = this.config.headings?.h1
    const h2Config = this.config.headings?.h2
    const h3Config = this.config.headings?.h3

    // H1 标题格式化（添加更多空行以突出）
    formatted = formatted.replace(/^(#{1})\s+(.+)$/gm, (match, hashes, title) => {
      return `\n\n${hashes} ${title.trim()}\n\n`
    })

    // H2 标题格式化
    formatted = formatted.replace(/^(#{2})\s+(.+)$/gm, (match, hashes, title) => {
      return `\n\n${hashes} ${title.trim()}\n`
    })

    // H3 标题格式化
    formatted = formatted.replace(/^(#{3})\s+(.+)$/gm, (match, hashes, title) => {
      return `\n${hashes} ${title.trim()}\n`
    })

    // H4-H6 标题格式化（保持一致性）
    formatted = formatted.replace(/^(#{4,6})\s+(.+)$/gm, (match, hashes, title) => {
      return `\n${hashes} ${title.trim()}\n`
    })

    return formatted
  }

  /**
   * 格式化段落
   */
  formatParagraphs(markdown) {
    // 确保段落之间有适当的间距
    let lines = markdown.split('\n')
    let formatted = []
    let inCodeBlock = false
    let inList = false
    let inBlockquote = false

    // 获取段落配置
    const paragraphConfig = this.config.paragraph || {}
    const hasTextIndent = paragraphConfig.textIndent && paragraphConfig.textIndent !== '0'

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      const trimmed = line.trim()

      // 检测代码块
      if (trimmed.startsWith('```')) {
        inCodeBlock = !inCodeBlock
        formatted.push(line)
        continue
      }

      // 代码块内部不处理
      if (inCodeBlock) {
        formatted.push(line)
        continue
      }

      // 检测引用块
      if (trimmed.startsWith('>')) {
        inBlockquote = true
        formatted.push(line)
        continue
      } else if (inBlockquote && trimmed === '') {
        inBlockquote = false
      }

      // 引用块内部不处理
      if (inBlockquote) {
        formatted.push(line)
        continue
      }

      // 检测列表
      if (trimmed.match(/^[-*+]\s/) || trimmed.match(/^\d+\.\s/)) {
        inList = true
        formatted.push(line)
        continue
      } else if (inList && trimmed === '') {
        inList = false
      }

      // 列表内部不处理
      if (inList) {
        formatted.push(line)
        continue
      }

      // 普通段落：确保非空段落后有空行
      if (trimmed !== '' && !trimmed.startsWith('#') && !trimmed.startsWith('>')) {
        // 文艺模板：为段落添加首行缩进标记（通过特殊注释）
        if (hasTextIndent && !trimmed.startsWith('!') && !trimmed.startsWith('[')) {
          // 添加段落标记，用于后续CSS处理
          formatted.push(line)
        } else {
          formatted.push(line)
        }
        
        // 如果下一行不是空行且不是特殊行，添加空行
        if (i < lines.length - 1) {
          const nextLine = lines[i + 1].trim()
          if (nextLine !== '' && !nextLine.startsWith('#') && !nextLine.startsWith('>') && !nextLine.startsWith('```')) {
            formatted.push('')
          }
        }
      } else {
        formatted.push(line)
      }
    }

    return formatted.join('\n')
  }

  /**
   * 格式化引用
   */
  formatQuotes(markdown) {
    // 确保引用块前后有空行
    let formatted = markdown.replace(/^(>\s*.+)$/gm, (match) => {
      return `\n${match}\n`
    })

    // 清理多余的空行
    formatted = formatted.replace(/\n{3,}/g, '\n\n')

    return formatted
  }

  /**
   * 格式化代码块
   */
  formatCodeBlocks(markdown) {
    // 确保代码块前后有空行
    let formatted = markdown.replace(/(```[\s\S]*?```)/g, (match) => {
      return `\n${match}\n`
    })

    // 清理多余的空行
    formatted = formatted.replace(/\n{3,}/g, '\n\n')

    return formatted
  }

  /**
   * 格式化列表
   */
  formatLists(markdown) {
    let lines = markdown.split('\n')
    let formatted = []
    let inList = false
    let listLevel = 0

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      const trimmed = line.trim()

      // 检测列表项
      const listMatch = trimmed.match(/^([-*+]|\d+\.)\s/)
      
      if (listMatch) {
        // 计算缩进级别
        const indent = line.match(/^\s*/)[0].length
        const currentLevel = Math.floor(indent / 2)

        // 限制嵌套层级不超过 2 级
        if (currentLevel > 2) {
          // 将深层嵌套降级到 2 级
          const newIndent = '  '.repeat(2)
          formatted.push(newIndent + trimmed)
        } else {
          formatted.push(line)
        }

        if (!inList) {
          inList = true
          // 列表前添加空行
          if (formatted.length > 1 && formatted[formatted.length - 2].trim() !== '') {
            formatted.splice(formatted.length - 1, 0, '')
          }
        }
        listLevel = currentLevel
      } else if (trimmed === '' && inList) {
        // 列表结束
        inList = false
        formatted.push(line)
        // 列表后添加空行
        if (i < lines.length - 1 && lines[i + 1].trim() !== '') {
          formatted.push('')
        }
      } else {
        if (inList && trimmed !== '') {
          inList = false
        }
        formatted.push(line)
      }
    }

    return formatted.join('\n')
  }

  /**
   * 格式化图片
   */
  formatImages(markdown) {
    // 匹配 Markdown 图片语法: ![alt](url)
    let formatted = markdown.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (match, alt, url) => {
      // 如果没有 alt 文本，添加默认值
      const altText = alt.trim() || this.config.image.defaultAlt

      // 确保图片前后有空行，实现居中效果
      return `\n\n![${altText}](${url})\n\n`
    })

    // 处理连续多张图片的情况
    formatted = this.formatMultipleImages(formatted)

    // 清理多余的空行
    formatted = formatted.replace(/\n{4,}/g, '\n\n')

    return formatted
  }

  /**
   * 处理连续多张图片（2-4张时使用网格布局）
   */
  formatMultipleImages(markdown) {
    // 检测连续的图片
    const imagePattern = /!\[([^\]]*)\]\(([^)]+)\)/g
    let lines = markdown.split('\n')
    let formatted = []
    let consecutiveImages = []

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim()
      
      if (line.match(imagePattern)) {
        consecutiveImages.push(line)
      } else {
        // 处理累积的连续图片
        if (consecutiveImages.length > 0) {
          if (consecutiveImages.length >= 2 && consecutiveImages.length <= 4) {
            // 2-4张图片：添加网格布局标记（通过 HTML 注释）
            formatted.push('')
            formatted.push('<!-- image-grid-start -->')
            consecutiveImages.forEach(img => formatted.push(img))
            formatted.push('<!-- image-grid-end -->')
            formatted.push('')
          } else {
            // 单张或超过4张：正常排列
            consecutiveImages.forEach(img => {
              formatted.push('')
              formatted.push(img)
              formatted.push('')
            })
          }
          consecutiveImages = []
        }
        
        if (line !== '') {
          formatted.push(lines[i])
        }
      }
    }

    // 处理末尾的图片
    if (consecutiveImages.length > 0) {
      if (consecutiveImages.length >= 2 && consecutiveImages.length <= 4) {
        formatted.push('')
        formatted.push('<!-- image-grid-start -->')
        consecutiveImages.forEach(img => formatted.push(img))
        formatted.push('<!-- image-grid-end -->')
        formatted.push('')
      } else {
        consecutiveImages.forEach(img => {
          formatted.push('')
          formatted.push(img)
          formatted.push('')
        })
      }
    }

    return formatted.join('\n')
  }

  /**
   * 清理多余的空行
   */
  cleanupExtraLines(markdown) {
    // 将3个或更多连续空行替换为2个空行
    let formatted = markdown.replace(/\n{3,}/g, '\n\n')

    // 清理开头和结尾的空行
    formatted = formatted.trim()

    return formatted
  }

  /**
   * 检测内容长度变化（用于防止内容丢失）
   */
  detectContentLoss(original, formatted) {
    const originalLength = original.replace(/\s/g, '').length
    const formattedLength = formatted.replace(/\s/g, '').length
    
    // 如果格式化后内容减少超过 10%，可能存在内容丢失
    const lossPercentage = (originalLength - formattedLength) / originalLength
    
    return {
      hasLoss: lossPercentage > 0.1,
      lossPercentage: lossPercentage * 100,
      originalLength,
      formattedLength
    }
  }

  /**
   * 获取格式化统计信息
   */
  getFormatStats(original, formatted) {
    return {
      originalLength: original.length,
      formattedLength: formatted.length,
      originalLines: original.split('\n').length,
      formattedLines: formatted.split('\n').length,
      imageCount: (formatted.match(/!\[([^\]]*)\]\(([^)]+)\)/g) || []).length,
      headingCount: (formatted.match(/^#{1,6}\s+.+$/gm) || []).length,
      codeBlockCount: (formatted.match(/```[\s\S]*?```/g) || []).length
    }
  }
}

/**
 * 创建格式化引擎实例
 */
export function createFormatter(template = 'default', options = {}, templateConfig = null) {
  return new AutoFormatEngine(template, options, templateConfig)
}

/**
 * 快速格式化（使用默认模板）
 * @param {string} markdown - Markdown 内容
 * @param {Object} options - 可选配置
 * @param {Object} templateConfig - 模板配置
 * @returns {string} 格式化后的内容
 */
export function quickFormat(markdown, options = {}, templateConfig = null) {
  const formatter = new AutoFormatEngine('default', options, templateConfig)
  return formatter.format(markdown)
}

export default {
  AutoFormatEngine,
  createFormatter,
  quickFormat
}

/**
 * 安全格式化包装器（带错误处理和回滚）
 * @param {string} markdown - 原始 Markdown 内容
 * @param {Object} options - 格式化选项
 * @param {Object} templateConfig - 模板配置
 * @returns {Object} 格式化结果 { success, formatted, original, error, stats }
 */
export function safeFormat(markdown, options = {}, templateConfig = null) {
  const original = markdown
  
  try {
    // 创建格式化引擎
    const formatter = new AutoFormatEngine(
      options.template || 'default',
      {
        ...options,
        enableLogging: options.enableLogging !== false
      },
      templateConfig
    )
    
    // 执行格式化
    const formatted = formatter.format(markdown)
    
    // 检测内容丢失
    const lossDetection = formatter.detectContentLoss(original, formatted)
    
    if (lossDetection.hasLoss) {
      console.warn('⚠️ 检测到内容可能丢失:', lossDetection)
      
      // 如果内容丢失超过阈值，返回原始内容
      if (lossDetection.lossPercentage > 10) {
        return {
          success: false,
          formatted: original,
          original,
          error: new Error(`内容丢失超过 ${lossDetection.lossPercentage.toFixed(1)}%，已回滚到原始内容`),
          stats: formatter.getFormatStats(original, original),
          rollback: true
        }
      }
    }
    
    // 获取统计信息
    const stats = formatter.getFormatStats(original, formatted)
    
    return {
      success: true,
      formatted,
      original,
      error: null,
      stats,
      performanceData: formatter.performanceData
    }
  } catch (error) {
    console.error('❌ 格式化失败:', error)
    
    // 返回原始内容（回滚）
    return {
      success: false,
      formatted: original,
      original,
      error,
      stats: null,
      rollback: true
    }
  }
}

/**
 * 浏览器兼容性检查
 * @returns {Object} 兼容性信息
 */
export function checkBrowserCompatibility() {
  const compatibility = {
    isSupported: true,
    features: {
      performance: typeof performance !== 'undefined' && typeof performance.now === 'function',
      promise: typeof Promise !== 'undefined',
      async: true, // 现代浏览器都支持
      localStorage: typeof localStorage !== 'undefined'
    },
    warnings: []
  }
  
  // 检查必需特性
  if (!compatibility.features.performance) {
    compatibility.warnings.push('Performance API 不可用，性能监控将被禁用')
  }
  
  if (!compatibility.features.promise) {
    compatibility.isSupported = false
    compatibility.warnings.push('Promise 不可用，无法使用异步格式化')
  }
  
  if (!compatibility.features.localStorage) {
    compatibility.warnings.push('LocalStorage 不可用，无法保存自定义模板')
  }
  
  return compatibility
}

/**
 * 页面关闭保护
 * @param {boolean} isFormatting - 是否正在格式化
 */
export function setupUnloadProtection(isFormatting) {
  if (isFormatting) {
    window.addEventListener('beforeunload', handleBeforeUnload)
  } else {
    window.removeEventListener('beforeunload', handleBeforeUnload)
  }
}

/**
 * 处理页面关闭事件
 * @param {Event} event - beforeunload 事件
 */
function handleBeforeUnload(event) {
  const message = '正在进行排版操作，确定要离开吗？未保存的更改将丢失。'
  event.preventDefault()
  event.returnValue = message
  return message
}
