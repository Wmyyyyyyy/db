const { enableSensitiveLogging } = require('../config/index')

const SENSITIVE_FIELDS = [
  'token',
  'password',
  'secret',
  'authorization',
  'cookie',
  'session',
  'apikey',
  'api_key',
  'private_key'
]

function maskString(str, visibleChars = 4) {
  if (!str || typeof str !== 'string') {
    return str
  }
  
  if (str.length <= visibleChars) {
    return '***'
  }
  
  const prefix = str.substring(0, visibleChars)
  const suffix = str.substring(str.length - 2)
  const maskedLength = str.length - visibleChars - 2
  
  return `${prefix}${'*'.repeat(maskedLength)}${suffix}`
}

function sanitizeObject(obj) {
  if (!obj || typeof obj !== 'object') {
    return obj
  }
  
  const sanitized = {}
  
  Object.keys(obj).forEach(key => {
    const lowerKey = key.toLowerCase()
    
    if (SENSITIVE_FIELDS.some(field => lowerKey.includes(field))) {
      sanitized[key] = maskString(obj[key])
    } else if (typeof obj[key] === 'object') {
      sanitized[key] = sanitizeObject(obj[key])
    } else if (Array.isArray(obj[key])) {
      sanitized[key] = obj[key].map(item => 
        typeof item === 'object' ? sanitizeObject(item) : item
      )
    } else {
      sanitized[key] = obj[key]
    }
  })
  
  return sanitized
}

function sanitizeHeaders(headers) {
  if (!headers || typeof headers !== 'object') {
    return headers
  }
  
  const sanitized = { ...headers }
  
  if (sanitized.Authorization) {
    if (typeof sanitized.Authorization === 'string') {
      const parts = sanitized.Authorization.split(' ')
      if (parts.length === 2 && parts[0] === 'Bearer') {
        sanitized.Authorization = `Bearer ${maskString(parts[1])}`
      }
    }
  }
  
  if (sanitized.Cookie) {
    sanitized.Cookie = maskString(sanitized.Cookie, 8)
  }
  
  return sanitized
}

function sanitizeUrl(url) {
  if (!url || typeof url !== 'string') {
    return url
  }
  
  try {
    const urlObj = new URL(url)
    
    SENSITIVE_FIELDS.forEach(field => {
      if (urlObj.searchParams.has(field)) {
        urlObj.searchParams.set(field, maskString(urlObj.searchParams.get(field)))
      }
    })
    
    return urlObj.toString()
  } catch (error) {
    return url
  }
}

function logSensitive(tag, data) {
  if (!enableSensitiveLogging) {
    return
  }
  
  console.log(`[${tag}]`, data)
}

module.exports = {
  maskString,
  sanitizeObject,
  sanitizeHeaders,
  sanitizeUrl,
  logSensitive,
  SENSITIVE_FIELDS
}