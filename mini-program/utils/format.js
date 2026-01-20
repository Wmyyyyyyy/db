/**
 * 格式化工具
 * 提供各种数据格式化功能
 */

/**
 * 格式化日期时间
 * @param {String|Date} date - 日期对象或字符串
 * @param {String} format - 格式模板，默认 'YYYY-MM-DD HH:mm:ss'
 * @returns {String} 格式化后的日期字符串
 */
function formatDate(date, format = 'YYYY-MM-DD HH:mm:ss') {
  if (!date) return ''
  
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''
  
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hour = String(d.getHours()).padStart(2, '0')
  const minute = String(d.getMinutes()).padStart(2, '0')
  const second = String(d.getSeconds()).padStart(2, '0')
  
  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hour)
    .replace('mm', minute)
    .replace('ss', second)
}

/**
 * 格式化相对时间（多久之前）
 * @param {String|Date} date - 日期对象或字符串
 * @returns {String} 相对时间字符串
 */
function formatRelativeTime(date) {
  if (!date) return ''
  
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''
  
  const now = new Date()
  const diff = now - d
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  const months = Math.floor(days / 30)
  const years = Math.floor(days / 365)
  
  if (seconds < 60) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 30) return `${days}天前`
  if (months < 12) return `${months}个月前`
  return `${years}年前`
}

/**
 * 格式化数字（添加千分位）
 * @param {Number} num - 数字
 * @returns {String} 格式化后的数字字符串
 */
function formatNumber(num) {
  if (num === null || num === undefined) return '0'
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

/**
 * 格式化大数字（如：1.2万、3.5亿）
 * @param {Number} num - 数字
 * @returns {String} 格式化后的数字字符串
 */
function formatLargeNumber(num) {
  if (num === null || num === undefined) return '0'
  
  const absNum = Math.abs(num)
  
  if (absNum < 10000) {
    return num.toString()
  } else if (absNum < 100000000) {
    return (num / 10000).toFixed(1) + '万'
  } else {
    return (num / 100000000).toFixed(1) + '亿'
  }
}

/**
 * 截断文本
 * @param {String} text - 文本
 * @param {Number} maxLength - 最大长度
 * @param {String} suffix - 后缀，默认 '...'
 * @returns {String} 截断后的文本
 */
function truncateText(text, maxLength, suffix = '...') {
  if (!text) return ''
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + suffix
}

/**
 * 格式化文件大小
 * @param {Number} bytes - 字节数
 * @returns {String} 格式化后的文件大小
 */
function formatFileSize(bytes) {
  if (bytes === 0) return '0 B'
  
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return (bytes / Math.pow(k, i)).toFixed(2) + ' ' + sizes[i]
}

/**
 * 格式化手机号（隐藏中间4位）
 * @param {String} phone - 手机号
 * @returns {String} 格式化后的手机号
 */
function formatPhone(phone) {
  if (!phone) return ''
  return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
}

/**
 * 格式化邮箱（隐藏部分字符）
 * @param {String} email - 邮箱
 * @returns {String} 格式化后的邮箱
 */
function formatEmail(email) {
  if (!email) return ''
  const [name, domain] = email.split('@')
  if (name.length <= 3) {
    return `${name[0]}***@${domain}`
  }
  return `${name.substring(0, 3)}***@${domain}`
}

/**
 * 格式化价格
 * @param {Number} price - 价格
 * @param {String} currency - 货币符号，默认 '¥'
 * @returns {String} 格式化后的价格
 */
function formatPrice(price, currency = '¥') {
  if (price === null || price === undefined) return `${currency}0.00`
  return `${currency}${price.toFixed(2)}`
}

/**
 * 格式化百分比
 * @param {Number} value - 数值（0-1之间）
 * @param {Number} decimals - 小数位数，默认2
 * @returns {String} 格式化后的百分比
 */
function formatPercent(value, decimals = 2) {
  if (value === null || value === undefined) return '0%'
  return `${(value * 100).toFixed(decimals)}%`
}

/**
 * 高亮搜索关键词
 * @param {String} text - 文本
 * @param {String} keyword - 关键词
 * @returns {String} 高亮后的文本（使用<em>标签）
 */
function highlightKeyword(text, keyword) {
  if (!text || !keyword) return text
  
  const regex = new RegExp(`(${keyword})`, 'gi')
  return text.replace(regex, '<em class="highlight">$1</em>')
}

/**
 * 移除HTML标签
 * @param {String} html - HTML字符串
 * @returns {String} 纯文本
 */
function stripHtml(html) {
  if (!html) return ''
  return html.replace(/<[^>]+>/g, '')
}

/**
 * 格式化URL参数
 * @param {Object} params - 参数对象
 * @returns {String} URL参数字符串
 */
function formatUrlParams(params) {
  if (!params || Object.keys(params).length === 0) return ''
  
  return Object.keys(params)
    .filter(key => params[key] !== null && params[key] !== undefined)
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
    .join('&')
}

/**
 * 解析URL参数
 * @param {String} url - URL字符串
 * @returns {Object} 参数对象
 */
function parseUrlParams(url) {
  if (!url) return {}
  
  const params = {}
  const queryString = url.split('?')[1]
  
  if (!queryString) return params
  
  queryString.split('&').forEach(param => {
    const [key, value] = param.split('=')
    params[decodeURIComponent(key)] = decodeURIComponent(value || '')
  })
  
  return params
}

/**
 * 验证手机号
 * @param {String} phone - 手机号
 * @returns {Boolean} 是否有效
 */
function isValidPhone(phone) {
  return /^1[3-9]\d{9}$/.test(phone)
}

/**
 * 验证邮箱
 * @param {String} email - 邮箱
 * @returns {Boolean} 是否有效
 */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

/**
 * 验证身份证号
 * @param {String} idCard - 身份证号
 * @returns {Boolean} 是否有效
 */
function isValidIdCard(idCard) {
  return /(^\d{15}$)|(^\d{18}$)|(^\d{17}(\d|X|x)$)/.test(idCard)
}

/**
 * 格式化时间（通知专用）
 * @param {String|Date} date - 日期对象或字符串
 * @returns {String} 格式化后的时间字符串
 */
function formatTime(date) {
  if (!date) return ''
  
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''
  
  const now = new Date()
  const diff = now - d
  
  // 1分钟内
  if (diff < 60 * 1000) {
    return '刚刚'
  }
  
  // 1小时内
  if (diff < 60 * 60 * 1000) {
    return `${Math.floor(diff / (60 * 1000))}分钟前`
  }
  
  // 24小时内
  if (diff < 24 * 60 * 60 * 1000) {
    return `${Math.floor(diff / (60 * 60 * 1000))}小时前`
  }
  
  // 7天内
  if (diff < 7 * 24 * 60 * 60 * 1000) {
    return `${Math.floor(diff / (24 * 60 * 60 * 1000))}天前`
  }
  
  // 超过7天，显示具体日期
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hour = String(d.getHours()).padStart(2, '0')
  const minute = String(d.getMinutes()).padStart(2, '0')
  
  return `${year}-${month}-${day} ${hour}:${minute}`
}

module.exports = {
  formatDate,
  formatRelativeTime,
  formatTime,
  formatNumber,
  formatLargeNumber,
  truncateText,
  formatFileSize,
  formatPhone,
  formatEmail,
  formatPrice,
  formatPercent,
  highlightKeyword,
  stripHtml,
  formatUrlParams,
  parseUrlParams,
  isValidPhone,
  isValidEmail,
  isValidIdCard
}
