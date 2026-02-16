/**
 * 文本处理工具函数
 */

/**
 * 截断文本
 * @param {string} text - 要截断的文本
 * @param {number} maxLength - 最大长度
 * @param {string} suffix - 后缀（默认为'...'）
 * @returns {string} 截断后的文本
 */
export function truncateText(text, maxLength, suffix = '...') {
  if (!text) return ''
  if (maxLength <= 0) return text
  if (text.length <= maxLength) return text

  return text.slice(0, maxLength) + suffix
}

/**
 * 截断文本（按字符宽度，中文算2个字符）
 * @param {string} text - 要截断的文本
 * @param {number} maxWidth - 最大宽度
 * @param {string} suffix - 后缀（默认为'...'）
 * @returns {string} 截断后的文本
 */
export function truncateTextByWidth(text, maxWidth, suffix = '...') {
  if (!text) return ''
  if (maxWidth <= 0) return text

  let width = 0
  let result = ''

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    // 中文字符、全角字符算2个宽度
    const charWidth = /[\u4e00-\u9fa5\uff00-\uffff]/.test(char) ? 2 : 1

    if (width + charWidth > maxWidth) {
      return result + suffix
    }

    width += charWidth
    result += char
  }

  return result
}

/**
 * 高亮关键词
 * @param {string} text - 原文本
 * @param {string} keyword - 关键词
 * @param {string} className - 高亮类名
 * @returns {string} 带高亮标记的HTML
 */
export function highlightKeyword(text, keyword, className = 'highlight') {
  if (!text || !keyword) return text

  const regex = new RegExp(`(${escapeRegExp(keyword)})`, 'gi')
  return text.replace(regex, `<span class="${className}">$1</span>`)
}

/**
 * 转义正则表达式特殊字符
 * @param {string} string - 要转义的字符串
 * @returns {string} 转义后的字符串
 */
export function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * 格式化数字（添加千分位）
 * @param {number} num - 数字
 * @returns {string} 格式化后的字符串
 */
export function formatNumber(num) {
  if (typeof num !== 'number') return '0'
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

/**
 * 格式化大数字（如：1.2k, 3.5M）
 * @param {number} num - 数字
 * @returns {string} 格式化后的字符串
 */
export function formatLargeNumber(num) {
  if (typeof num !== 'number') return '0'

  if (num < 1000) return num.toString()
  if (num < 1000000) return (num / 1000).toFixed(1) + 'k'
  if (num < 1000000000) return (num / 1000000).toFixed(1) + 'M'
  return (num / 1000000000).toFixed(1) + 'B'
}

/**
 * 移除HTML标签
 * @param {string} html - HTML字符串
 * @returns {string} 纯文本
 */
export function stripHtml(html) {
  if (!html) return ''
  return html.replace(/<[^>]*>/g, '')
}

/**
 * 提取摘要
 * @param {string} content - 内容
 * @param {number} maxLength - 最大长度
 * @returns {string} 摘要
 */
export function extractSummary(content, maxLength = 200) {
  if (!content) return ''

  // 移除HTML标签
  const text = stripHtml(content)

  // 移除多余空白
  const cleaned = text.replace(/\s+/g, ' ').trim()

  // 截断
  return truncateText(cleaned, maxLength)
}

/**
 * 首字母大写
 * @param {string} str - 字符串
 * @returns {string} 首字母大写的字符串
 */
export function capitalize(str) {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1)
}

/**
 * 驼峰转短横线
 * @param {string} str - 驼峰字符串
 * @returns {string} 短横线字符串
 */
export function camelToKebab(str) {
  if (!str) return ''
  return str.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
}

/**
 * 短横线转驼峰
 * @param {string} str - 短横线字符串
 * @returns {string} 驼峰字符串
 */
export function kebabToCamel(str) {
  if (!str) return ''
  return str.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())
}

const CHINESE_TO_ENGLISH_SYMBOLS = {
  '，': ',',
  '。': '.',
  '！': '!',
  '？': '?',
  '；': ';',
  '：': ':',
  '\u201c': '\u0022',
  '\u201d': '\u0022',
  '\u2018': '\u0027',
  '\u2019': '\u0027',
  '（': '(',
  '）': ')',
  '【': '[',
  '】': ']',
  '｛': '{',
  '｝': '}',
  '、': ',',
  '～': '~',
  '·': '`',
  '……': '^',
  '——': '_',
  '￥': '$',
}

export function convertChineseToEnglishSymbols(text) {
  if (!text) return ''
  
  let result = text
  for (const [chinese, english] of Object.entries(CHINESE_TO_ENGLISH_SYMBOLS)) {
    result = result.split(chinese).join(english)
  }
  return result
}

export function validatePasswordStrength(password, policy = null) {
  const result = {
    isValid: false,
    message: '',
    score: 0,
  }
  
  const config = policy || {
    min_length: 6,
    max_length: 50,
    require_letter: true,
    require_number: true,
    require_symbol: false,
    min_types: 2,
  }
  
  if (!password) {
    result.message = '请输入密码'
    return result
  }
  
  if (password.length < config.min_length) {
    result.message = `密码长度至少 ${config.min_length} 个字符`
    return result
  }
  
  if (password.length > config.max_length) {
    result.message = `密码长度不能超过 ${config.max_length} 个字符`
    return result
  }
  
  const hasLetter = /[a-zA-Z]/.test(password)
  const hasNumber = /[0-9]/.test(password)
  const hasSymbol = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password)
  
  const typeCount = (hasLetter ? 1 : 0) + (hasNumber ? 1 : 0) + (hasSymbol ? 1 : 0)
  
  if (typeCount < config.min_types) {
    const typeNames = []
    if (config.require_letter) typeNames.push('字母')
    if (config.require_number) typeNames.push('数字')
    if (config.require_symbol) typeNames.push('符号')
    
    if (typeNames.length > 0) {
      result.message = `密码必须包含${typeNames.join('、')}中的至少 ${config.min_types} 种`
    } else {
      result.message = `密码必须包含字母、数字、符号中的至少 ${config.min_types} 种`
    }
    return result
  }
  
  if (config.require_letter && !hasLetter) {
    result.message = '密码必须包含字母'
    return result
  }
  
  if (config.require_number && !hasNumber) {
    result.message = '密码必须包含数字'
    return result
  }
  
  if (config.require_symbol && !hasSymbol) {
    result.message = '密码必须包含符号'
    return result
  }
  
  result.isValid = true
  result.score = typeCount + (password.length >= 10 ? 1 : 0)
  
  const strengthLabels = ['', '弱', '中', '强', '很强']
  result.message = `密码强度：${strengthLabels[result.score]}`
  
  return result
}
