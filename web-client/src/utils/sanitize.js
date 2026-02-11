import DOMPurify from 'dompurify'

/**
 * 清理HTML内容，防止XSS攻击
 *
 * 使用DOMPurify库清理HTML，只保留白名单中的标签和属性
 *
 * @param {string} html - 待清理的HTML内容
 * @returns {string} - 清理后的安全HTML内容
 */
export function sanitizeHtml(html) {
  if (!html) {
    return ''
  }

  // 配置DOMPurify
  const config = {
    ALLOWED_TAGS: [
      'p',
      'br',
      'strong',
      'em',
      'u',
      'del',
      's',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'ul',
      'ol',
      'li',
      'a',
      'img',
      'code',
      'pre',
      'blockquote',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
      'hr',
      'span',
      'div',
    ],
    ALLOWED_ATTR: [
      'href',
      'title',
      'target',
      'rel',
      'src',
      'alt',
      'width',
      'height',
      'loading', // 添加 loading 属性
      'class',
    ],
    ALLOWED_URI_REGEXP:
      /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
    KEEP_CONTENT: true,
    RETURN_TRUSTED_TYPE: false,
  }

  // 清理HTML
  const cleanHtml = DOMPurify.sanitize(html, config)

  return cleanHtml
}

/**
 * 为外部链接添加安全属性，并为图片添加懒加载
 *
 * @param {string} html - HTML内容
 * @returns {string} - 处理后的HTML内容
 */
export function sanitizeHtmlWithLinks(html) {
  if (!html) {
    return ''
  }

  // 先清理HTML
  let cleanHtml = sanitizeHtml(html)

  // 创建临时DOM元素
  const div = document.createElement('div')
  div.innerHTML = cleanHtml

  // 为外部链接添加 rel="noopener noreferrer" 和 target="_blank"
  const links = div.querySelectorAll('a[href]')
  links.forEach(link => {
    const href = link.getAttribute('href')
    // 检查是否为外部链接
    if (href && !href.startsWith('/') && !href.startsWith('#')) {
      link.setAttribute('rel', 'noopener noreferrer')
      link.setAttribute('target', '_blank')
    }
  })

  // 为图片添加懒加载属性
  const images = div.querySelectorAll('img')
  images.forEach(img => {
    // 添加 loading="lazy" 属性实现原生懒加载
    img.setAttribute('loading', 'lazy')

    // 如果图片没有 alt 属性，添加一个空的 alt（提升无障碍性）
    if (!img.hasAttribute('alt')) {
      img.setAttribute('alt', '')
    }
  })

  return div.innerHTML
}

/**
 * 默认导出sanitizeHtml函数
 */
export default sanitizeHtml

// 导出别名以保持兼容性
export { sanitizeHtml as sanitizeHTML }
