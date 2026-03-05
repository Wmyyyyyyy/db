const DEFAULT_TEMPLATE_CONFIG = {
  paragraph: {
    textIndent: '0',
  },
  image: {
    defaultAlt: '图片',
  },
}
function isListLine(trimmed) {
  return /^[-*+]\s/.test(trimmed) || /^\d+\.\s/.test(trimmed)
}
function canAutoInsertParagraphGap(nextLine) {
  if (!nextLine || nextLine === '') return false
  if (nextLine.startsWith('#')) return false
  if (nextLine.startsWith('>')) return false
  if (nextLine.startsWith('```')) return false
  if (isListLine(nextLine)) return false
  return true
}
function processCodeFenceLine(state, line, trimmed, output) {
  if (!trimmed.startsWith('```')) return false
  state.inCodeBlock = !state.inCodeBlock
  output.push(line)
  return true
}
function processQuoteLine(state, line, trimmed, output) {
  if (trimmed.startsWith('>')) {
    state.inBlockquote = true
    output.push(line)
    return true
  }
  if (state.inBlockquote) {
    output.push(line)
    if (trimmed === '') {
      state.inBlockquote = false
    }
    return true
  }
  return false
}
function processListLine(state, line, trimmed, output) {
  if (isListLine(trimmed)) {
    state.inList = true
    output.push(line)
    return true
  }
  if (state.inList) {
    output.push(line)
    if (trimmed === '') {
      state.inList = false
    }
    return true
  }
  return false
}
function processParagraphLine({ lines, index, line, trimmed, output }) {
  if (trimmed === '' || trimmed.startsWith('#') || trimmed.startsWith('>')) {
    output.push(line)
    return
  }
  output.push(line)
  if (index >= lines.length - 1) return
  const nextLine = lines[index + 1].trim()
  if (canAutoInsertParagraphGap(nextLine)) {
    output.push('')
  }
}
function formatParagraphContent(markdown) {
  const lines = markdown.split('\n')
  const state = {
    inCodeBlock: false,
    inBlockquote: false,
    inList: false,
  }
  const output = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()
    if (processCodeFenceLine(state, line, trimmed, output)) {
      continue
    }
    if (state.inCodeBlock) {
      output.push(line)
      continue
    }
    if (processQuoteLine(state, line, trimmed, output)) {
      continue
    }
    if (processListLine(state, line, trimmed, output)) {
      continue
    }
    processParagraphLine({
      lines,
      index: i,
      line,
      trimmed,
      output,
    })
  }
  return output.join('\n')
}
function normalizeHeadings(markdown) {
  let formatted = markdown
  formatted = formatted.replace(
    /^(#{1})\s+(.+)$/gm,
    (_, hashes, title) => `\n\n${hashes} ${title.trim()}\n\n`,
  )
  formatted = formatted.replace(
    /^(#{2})\s+(.+)$/gm,
    (_, hashes, title) => `\n\n${hashes} ${title.trim()}\n`,
  )
  formatted = formatted.replace(
    /^(#{3})\s+(.+)$/gm,
    (_, hashes, title) => `\n${hashes} ${title.trim()}\n`,
  )
  formatted = formatted.replace(
    /^(#{4,6})\s+(.+)$/gm,
    (_, hashes, title) => `\n${hashes} ${title.trim()}\n`,
  )
  return formatted
}
function normalizeQuotes(markdown) {
  return markdown.replace(/^(>\s*.+)$/gm, match => `\n${match}\n`).replace(/\n{3,}/g, '\n\n')
}
function normalizeCodeBlocks(markdown) {
  return markdown.replace(/(```[\s\S]*?```)/g, match => `\n${match}\n`).replace(/\n{3,}/g, '\n\n')
}
function normalizeLists(markdown) {
  const lines = markdown.split('\n')
  const output = []
  let inList = false
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()
    const listMatch = trimmed.match(/^([-*+]|\d+\.)\s/)
    if (listMatch) {
      const indent = line.match(/^\s*/)[0].length
      const level = Math.floor(indent / 2)
      const normalizedLine = level > 2 ? `${'  '.repeat(2)}${trimmed}` : line
      output.push(normalizedLine)
      if (!inList) {
        inList = true
        if (output.length > 1 && output[output.length - 2].trim() !== '') {
          output.splice(output.length - 1, 0, '')
        }
      }
      continue
    }
    if (trimmed === '' && inList) {
      inList = false
      output.push(line)
      if (i < lines.length - 1 && lines[i + 1].trim() !== '') {
        output.push('')
      }
      continue
    }
    if (inList && trimmed !== '') {
      inList = false
    }
    output.push(line)
  }
  return output.join('\n')
}
function normalizeImageGroups(markdown) {
  const lines = markdown.split('\n')
  const output = []
  const images = []
  const flushImages = () => {
    if (images.length === 0) return
    if (images.length >= 2 && images.length <= 4) {
      output.push('', '<!-- image-grid-start -->', ...images, '<!-- image-grid-end -->', '')
    } else {
      images.forEach(imageLine => {
        output.push('', imageLine, '')
      })
    }
    images.length = 0
  }
  lines.forEach(rawLine => {
    const line = rawLine.trim()
    if (/!\[([^\]]*)\]\(([^)]+)\)/.test(line)) {
      images.push(line)
      return
    }
    flushImages()
    if (line !== '') {
      output.push(rawLine)
    }
  })
  flushImages()
  return output.join('\n')
}
function normalizeImages(markdown, defaultAlt) {
  const withAlt = markdown.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, url) => {
    const altText = String(alt || '').trim() || defaultAlt
    return `\n\n![${altText}](${url})\n\n`
  })
  return normalizeImageGroups(withAlt).replace(/\n{4,}/g, '\n\n')
}
function normalizeExtraLines(markdown) {
  return markdown.replace(/\n{3,}/g, '\n\n').trim()
}
function detectMarkdownContent(content) {
  const patterns = [
    /^#{1,6}\s+/m,
    /^\*\*.*\*\*/m,
    /^_.*_/m,
    /^\[.*\]\(.*\)/m,
    /^!\[.*\]\(.*\)/m,
    /^```/m,
    /^>\s+/m,
    /^[-*+]\s+/m,
    /^\d+\.\s+/m,
  ]
  return patterns.some(pattern => pattern.test(content))
}
function convertPlainTextToMarkdown(text) {
  const lines = text.split('\n')
  const output = []
  let inParagraph = false
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()
    if (trimmed === '') {
      if (inParagraph) {
        output.push('')
        inParagraph = false
      }
      continue
    }
    const nextLine = i < lines.length - 1 ? lines[i + 1].trim() : ''
    const isLikelyTitle =
      trimmed.length < 50 &&
      (trimmed === trimmed.toUpperCase() ||
        nextLine === '' ||
        /^[一二三四五六七八九十、（）)]+$/.test(trimmed))
    if (isLikelyTitle && !inParagraph) {
      output.push(`## ${trimmed}`, '')
      continue
    }
    const listMatch = trimmed.match(/^([0-9]+[.、]|[①-⑩]|[一二三四五六七八九十][.、]|[•·])\s*(.+)/)
    if (listMatch) {
      output.push(`- ${listMatch[2]}`)
      inParagraph = false
      continue
    }
    if (
      trimmed.startsWith('——') ||
      trimmed.startsWith('“') ||
      /^(引用|摘自|来源)[：:]/.test(trimmed)
    ) {
      output.push(`> ${trimmed}`, '')
      inParagraph = false
      continue
    }
    output.push(trimmed)
    inParagraph = true
  }
  return output.join('\n')
}
export class AutoFormatEngine {
  constructor(template = 'default', options = {}, templateConfig = null) {
    this.template = template
    this.templateConfig = templateConfig || DEFAULT_TEMPLATE_CONFIG
    this.config = this.templateConfig
    this.options = {
      chunkSize: options.chunkSize || 5000,
      enableChunking: options.enableChunking !== false,
      progressCallback: options.progressCallback || null,
      enableLogging: options.enableLogging || false,
      ...options,
    }
    this.performanceData = {
      startTime: 0,
      endTime: 0,
      duration: 0,
      chunkCount: 0,
      processedChars: 0,
    }
  }
  reportProgress(progress, isError = false) {
    if (typeof this.options.progressCallback !== 'function') return
    this.options.progressCallback({
      progress,
      isError,
      processedChars: this.performanceData.processedChars,
      chunkCount: this.performanceData.chunkCount,
    })
  }
  splitIntoChunks(markdown) {
    const chunks = []
    const lines = markdown.split('\n')
    let current = []
    let size = 0
    lines.forEach(line => {
      current.push(line)
      size += line.length + 1
      if (size >= this.options.chunkSize) {
        chunks.push(current.join('\n'))
        current = []
        size = 0
      }
    })
    if (current.length > 0) {
      chunks.push(current.join('\n'))
    }
    return chunks
  }
  formatInChunksSync(markdown) {
    const chunks = this.splitIntoChunks(markdown)
    this.performanceData.chunkCount = chunks.length
    const formattedChunks = chunks.map((chunk, index) => {
      const formatted = this.formatContent(chunk)
      this.performanceData.processedChars += chunk.length
      const progress = Math.round(((index + 1) / chunks.length) * 100)
      this.reportProgress(progress)
      return formatted
    })
    return formattedChunks.join('\n\n')
  }
  formatContent(markdown) {
    let formatted = markdown
    // 1. 如果是纯文本，先转换为 Markdown
    if (!detectMarkdownContent(formatted)) {
      formatted = convertPlainTextToMarkdown(formatted)
    }
    
    // 2. 基础规范化
    formatted = normalizeHeadings(formatted)
    formatted = formatParagraphContent(formatted)
    formatted = normalizeQuotes(formatted)
    formatted = normalizeCodeBlocks(formatted)
    formatted = normalizeLists(formatted)
    formatted = normalizeImages(formatted, this.config.image?.defaultAlt || '图片')
    
    // 3. 中文排版优化（增加中英文空格、标点处理）
    // 这部分逻辑之前似乎缺失或依赖外部适配器，这里补充核心逻辑
    formatted = this.optimizeChineseLayout(formatted)

    // 4. 清理多余空行
    formatted = normalizeExtraLines(formatted)
    return formatted
  }

  // 新增：中文排版优化
  optimizeChineseLayout(text) {
    let result = text
    
    // 中英文之间增加空格
    // 中文后跟英文/数字
    result = result.replace(/([\u4e00-\u9fa5])([A-Za-z0-9])/g, '$1 $2')
    // 英文/数字后跟中文
    result = result.replace(/([A-Za-z0-9])([\u4e00-\u9fa5])/g, '$1 $2')
    
    return result
  }

  format(markdown) {
    if (!markdown || typeof markdown !== 'string') {
      throw new Error('Invalid markdown content')
    }
    this.performanceData.startTime = performance.now()
    this.performanceData.processedChars = 0
    const shouldChunk = this.options.enableChunking && markdown.length > this.options.chunkSize
    const formatted = shouldChunk ? this.formatInChunksSync(markdown) : this.formatContent(markdown)
    if (!shouldChunk) {
      this.reportProgress(100)
    }
    this.performanceData.endTime = performance.now()
    this.performanceData.duration = this.performanceData.endTime - this.performanceData.startTime
    return formatted
  }
  formatSelection(markdown) {
    return this.format(markdown)
  }
  detectContentLoss(original, formatted) {
    const originalLength = original.replace(/\s/g, '').length
    const formattedLength = formatted.replace(/\s/g, '').length
    const lossPercentage = (originalLength - formattedLength) / originalLength
    return {
      hasLoss: lossPercentage > 0.1,
      lossPercentage: lossPercentage * 100,
      originalLength,
      formattedLength,
    }
  }
  getFormatStats(original, formatted) {
    return {
      originalLength: original.length,
      formattedLength: formatted.length,
      originalLines: original.split('\n').length,
      formattedLines: formatted.split('\n').length,
      imageCount: (formatted.match(/!\[([^\]]*)\]\(([^)]+)\)/g) || []).length,
      headingCount: (formatted.match(/^#{1,6}\s+.+$/gm) || []).length,
      codeBlockCount: (formatted.match(/```[\s\S]*?```/g) || []).length,
    }
  }
}
export function createFormatter(template = 'default', options = {}, templateConfig = null) {
  return new AutoFormatEngine(template, options, templateConfig)
}
export function quickFormat(markdown, options = {}, templateConfig = null) {
  return new AutoFormatEngine('default', options, templateConfig).format(markdown)
}
export function safeFormat(markdown, options = {}, templateConfig = null) {
  const original = markdown
  try {
    const formatter = new AutoFormatEngine(
      options.template || 'default',
      {
        ...options,
        enableLogging: options.enableLogging !== false,
      },
      templateConfig,
    )
    const formatted = formatter.format(markdown)
    const lossDetection = formatter.detectContentLoss(original, formatted)
    if (lossDetection.hasLoss && lossDetection.lossPercentage > 10) {
      return {
        success: false,
        formatted: original,
        original,
        error: new Error(
          `内容丢失超过 ${lossDetection.lossPercentage.toFixed(1)}%，已回滚到原始内容`,
        ),
        stats: formatter.getFormatStats(original, original),
        rollback: true,
      }
    }
    return {
      success: true,
      formatted,
      original,
      error: null,
      stats: formatter.getFormatStats(original, formatted),
      performanceData: formatter.performanceData,
    }
  } catch (error) {
    return {
      success: false,
      formatted: original,
      original,
      error,
      stats: null,
      rollback: true,
    }
  }
}
export function checkBrowserCompatibility() {
  const compatibility = {
    isSupported: true,
    features: {
      performance: typeof performance !== 'undefined' && typeof performance.now === 'function',
      promise: typeof Promise !== 'undefined',
      async: true,
      localStorage: typeof localStorage !== 'undefined',
    },
    warnings: [],
  }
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
export default {
  AutoFormatEngine,
  createFormatter,
  quickFormat,
}
