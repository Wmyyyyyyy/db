/**
 * 安全工具函数
 */

/**
 * 设置Content Security Policy头部
 */
export function setCSPHeaders() {
  const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  
  if (import.meta.env.MODE === 'production' && isLocalhost) {
    return
  }

  const isDevelopment = import.meta.env.MODE === 'development'
  
  const cspPolicy = `
    default-src 'self';
    script-src 'self' 'unsafe-inline' ${isDevelopment ? '\'unsafe-eval\'' : ''} https://www.googletagmanager.com https://www.google-analytics.com https://unpkg.com https://cdn.jsdelivr.net;
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com https://cdn.jsdelivr.net;
    img-src 'self' data: https: blob: ${isDevelopment ? 'http://localhost:8000' : ''};
    font-src 'self' https://fonts.gstatic.com https://fonts.googleapis.com https://unpkg.com https://cdn.jsdelivr.net;
    connect-src 'self' ${isDevelopment ? 'ws: http://localhost:8000' : ''} wss: https://api.example.com https://unpkg.com https://cdn.jsdelivr.net;
    media-src 'self' blob:;
    object-src 'none';
    child-src 'self';
    form-action 'self';
    base-uri 'self';
    ${isDevelopment ? '' : 'upgrade-insecure-requests;'}
  `
    .replace(/\s+/g, ' ')
    .trim()

  const meta = document.createElement('meta')
  meta.httpEquiv = 'Content-Security-Policy'
  meta.content = cspPolicy
  document.head.appendChild(meta)
}

/**
 * XSS防护 - 清理HTML内容
 * @param {string} html - 待清理的HTML
 * @returns {string} - 清理后的HTML
 */
export function sanitizeHTML(html) {
  if (!html) return ''

  // 使用DOMPurify进行HTML清理
  const DOMPurify = window.DOMPurify
  if (DOMPurify) {
    return DOMPurify.sanitize(html, {
      ALLOWED_TAGS: [
        'p',
        'br',
        'strong',
        'em',
        'u',
        'del',
        'h1',
        'h2',
        'h3',
        'h4',
        'h5',
        'h6',
        'ul',
        'ol',
        'li',
        'blockquote',
        'code',
        'pre',
        'a',
        'img',
        'hr',
        'div',
        'span',
      ],
      ALLOWED_ATTR: ['href', 'title', 'alt', 'src', 'class', 'style', 'target', 'rel'],
      ADD_ATTR: ['target'],
      FORBID_ATTR: ['onclick', 'onmouseover', 'onload'],
      FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form'],
    })
  }

  // 降级处理：简单的HTML转义
  return String(html)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

/**
 * 生成CSRF Token
 * @returns {string} CSRF Token
 */
export function generateCSRFToken() {
  return btoa(Math.random().toString(36).substring(2) + Date.now().toString(36)).substring(0, 32)
}

/**
 * 存储CSRF Token
 * @param {string} token - CSRF Token
 */
export function storeCSRFToken(token) {
  sessionStorage.setItem('csrf_token', token)
}

/**
 * 获取CSRF Token
 * @returns {string|null} CSRF Token
 */
export function getCSRFToken() {
  return sessionStorage.getItem('csrf_token')
}

/**
 * 验证URL安全性
 * @param {string} url - 待验证的URL
 * @returns {boolean} 是否安全
 */
export function isSafeURL(url) {
  try {
    const parsed = new URL(url, window.location.origin)
    // 只允许同源或HTTPS协议的外部链接
    return parsed.origin === window.location.origin || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * 安全的JSON解析
 * @param {string} str - JSON字符串
 * @returns {any} 解析结果或null
 */
export function safeJSONParse(str) {
  try {
    return JSON.parse(str)
  } catch {
    return null
  }
}

/**
 * 防止点击劫持
 */
export function preventClickjacking() {
  if (window.self !== window.top) {
    document.body.style.display = 'none'
    // 或者重定向到顶层窗口
    // window.top.location = window.location
  }
}

/**
 * 启用所有安全措施
 */
export function enableSecurityMeasures() {
  // 设置CSP
  setCSPHeaders()

  // 防止点击劫持
  preventClickjacking()

  // 禁用右键菜单（可选）
  // document.addEventListener('contextmenu', e => e.preventDefault())

  // 禁用拖拽（可选）
  // document.addEventListener('dragstart', e => e.preventDefault())
}
