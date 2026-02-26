/**
 * 图片URL处理工具
 */

/**
 * 获取完整的图片URL
 * @param {string} imageUrl - 图片URL（可能是相对路径或完整URL）
 * @param {string} defaultImage - 默认图片（可选）
 * @returns {string} 完整的图片URL
 */
export function getImageUrl(imageUrl, defaultImage = null) {
  if (!imageUrl) {
    return defaultImage || getDefaultAvatar()
  }

  // 清理 URL，去除周围的空格、反引号等多余字符
  let cleanedUrl = String(imageUrl).trim().replace(/^[`'"\s]+|[`'"\s]+$/g, '')

  if (cleanedUrl.startsWith('http://') || cleanedUrl.startsWith('https://')) {
    return cleanedUrl
  }

  if (cleanedUrl.startsWith('data:')) {
    return cleanedUrl
  }

  let path = cleanedUrl.startsWith('/') ? cleanedUrl : `/${cleanedUrl}`

  if (import.meta.env.DEV) {
    return path
  }

  const mediaBaseURL = import.meta.env.VITE_MEDIA_BASE_URL

  if (mediaBaseURL) {
    const baseURL = mediaBaseURL.replace(/\/$/, '')
    if (path.startsWith('/media/')) {
      const cleanPath = path.substring(7)
      return `${baseURL}/${cleanPath}`
    }
    return `${baseURL}${path}`
  }

  const apiBaseURL = import.meta.env.VITE_API_BASE_URL

  if (!apiBaseURL) {
    console.error('VITE_API_BASE_URL is not configured. Please check your environment variables.')
    return defaultImage || getDefaultAvatar()
  }

  const serverURL = apiBaseURL.replace(/\/api\/v1\/?$/, '').replace(/\/api\/?$/, '')

  return `${serverURL}${path}`
}

/**
 * 获取默认头像（SVG格式）
 * @param {string} text - 显示的文字（可选）
 * @returns {string} Base64编码的SVG图片
 */
export function getDefaultAvatar(text = '用') {
  // 创建一个简单的SVG头像
  const svg = `
    <svg width="100" height="100" xmlns="http://www.w3.org/2000/svg">
      <rect width="100" height="100" fill="#e5e7eb"/>
      <text 
        x="50%" 
        y="50%" 
        font-size="40" 
        fill="#94a3b8" 
        text-anchor="middle" 
        dominant-baseline="middle"
        font-family="sans-serif"
      >${text}</text>
    </svg>
  `

  // 转换为 Base64
  const base64 = btoa(unescape(encodeURIComponent(svg)))
  return `data:image/svg+xml;base64,${base64}`
}

/**
 * 获取用户头像URL
 * @param {object} user - 用户对象
 * @returns {string} 头像URL
 */
export function getUserAvatarUrl(user) {
  if (!user) {
    return getDefaultAvatar()
  }

  // 如果有头像URL，使用头像URL
  if (user.avatar_url) {
    return getImageUrl(user.avatar_url)
  }

  // 否则使用用户名首字符作为默认头像
  const firstChar = user.username ? user.username.charAt(0).toUpperCase() : '用'
  return getDefaultAvatar(firstChar)
}

/**
 * 图片加载失败时的处理函数
 * @param {Event} event - 错误事件
 * @param {string} fallbackText - 备用文字
 */
export function handleImageError(event, fallbackText = '用') {
  event.target.src = getDefaultAvatar(fallbackText)
  // 防止无限循环
  event.target.onerror = null
}

/**
 * 预加载图片
 * @param {string} url - 图片URL
 * @returns {Promise} 加载完成的Promise
 */
export function preloadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = url
  })
}

/**
 * 获取图片尺寸
 * @param {string} url - 图片URL
 * @returns {Promise<{width: number, height: number}>} 图片尺寸
 */
export async function getImageSize(url) {
  const img = await preloadImage(url)
  return {
    width: img.naturalWidth,
    height: img.naturalHeight,
  }
}
