/**
 * 文本处理工具函数
 */

export function truncateText(text, maxLength, suffix = '...') {
  if (!text) return ''
  if (maxLength <= 0) return text
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength) + suffix
}

export function truncateTextByWidth(text, maxWidth, suffix = '...') {
  if (!text) return ''
  if (maxWidth <= 0) return text

  let width = 0
  let result = ''

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    const charWidth = /[\u4e00-\u9fa5\uff00-\uffff]/.test(char) ? 2 : 1
    if (width + charWidth > maxWidth) {
      return result + suffix
    }
    width += charWidth
    result += char
  }

  return result
}

export function highlightKeyword(text, keyword, className = 'highlight') {
  if (!text || !keyword) return text
  const regex = new RegExp(`(${escapeRegExp(keyword)})`, 'gi')
  return text.replace(regex, `<span class="${className}">$1</span>`)
}

export function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function formatNumber(num) {
  if (typeof num !== 'number') return '0'
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

export function formatLargeNumber(num) {
  if (typeof num !== 'number') return '0'
  if (num < 1000) return num.toString()
  if (num < 1000000) return `${(num / 1000).toFixed(1)}k`
  if (num < 1000000000) return `${(num / 1000000).toFixed(1)}M`
  return `${(num / 1000000000).toFixed(1)}B`
}

export function stripHtml(html) {
  if (!html) return ''
  return html.replace(/<[^>]*>/g, '')
}

export function extractSummary(content, maxLength = 200) {
  if (!content) return ''
  const text = stripHtml(content)
  const cleaned = text.replace(/\s+/g, ' ').trim()
  return truncateText(cleaned, maxLength)
}

export function capitalize(str) {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1)
}

export function camelToKebab(str) {
  if (!str) return ''
  return str.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
}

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
  '“': '"',
  '”': '"',
  '‘': "'",
  '’': "'",
  '（': '(',
  '）': ')',
  '【': '[',
  '】': ']',
  '｛': '{',
  '｝': '}',
  '、': ',',
  '～': '~',
  '·': '`',
  '…': '^',
  '—': '_',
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

function getPasswordPolicy(policy) {
  return (
    policy || {
      min_length: 6,
      max_length: 50,
      require_letter: true,
      require_number: true,
      require_symbol: false,
      min_types: 2,
    }
  )
}

function validatePasswordLength(password, config, result) {
  if (!password) {
    result.message = '请输入密码'
    return false
  }
  if (password.length < config.min_length) {
    result.message = `密码长度至少 ${config.min_length} 个字符`
    return false
  }
  if (password.length > config.max_length) {
    result.message = `密码长度不能超过 ${config.max_length} 个字符`
    return false
  }
  return true
}

function getPasswordTypeState(password) {
  const hasLetter = /[a-zA-Z]/.test(password)
  const hasNumber = /[0-9]/.test(password)
  const hasSymbol = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password)
  const typeCount = Number(hasLetter) + Number(hasNumber) + Number(hasSymbol)
  return { hasLetter, hasNumber, hasSymbol, typeCount }
}

function buildTypeRequirementMessage(config) {
  const requiredTypes = []
  if (config.require_letter) requiredTypes.push('字母')
  if (config.require_number) requiredTypes.push('数字')
  if (config.require_symbol) requiredTypes.push('符号')

  if (requiredTypes.length > 0) {
    return `密码必须包含${requiredTypes.join('、')}中的至少 ${config.min_types} 种`
  }
  return `密码必须包含字母、数字、符号中的至少 ${config.min_types} 种`
}

function validatePasswordTypes(typeState, config, result) {
  if (typeState.typeCount < config.min_types) {
    result.message = buildTypeRequirementMessage(config)
    return false
  }
  if (config.require_letter && !typeState.hasLetter) {
    result.message = '密码必须包含字母'
    return false
  }
  if (config.require_number && !typeState.hasNumber) {
    result.message = '密码必须包含数字'
    return false
  }
  if (config.require_symbol && !typeState.hasSymbol) {
    result.message = '密码必须包含符号'
    return false
  }
  return true
}

function resolveStrengthLabel(score) {
  const labels = ['', '弱', '中', '强', '很强']
  return labels[score] || labels[labels.length - 1]
}

export function validatePasswordStrength(password, policy = null) {
  const result = {
    isValid: false,
    message: '',
    score: 0,
  }

  const config = getPasswordPolicy(policy)
  if (!validatePasswordLength(password, config, result)) {
    return result
  }

  const typeState = getPasswordTypeState(password)
  if (!validatePasswordTypes(typeState, config, result)) {
    return result
  }

  const lengthBonus = password.length >= 10 ? 1 : 0
  const rawScore = typeState.typeCount + lengthBonus
  result.isValid = true
  result.score = Math.min(4, rawScore)
  result.message = `密码强度：${resolveStrengthLabel(result.score)}`
  return result
}
