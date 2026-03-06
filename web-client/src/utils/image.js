/**
 * 图片URL处理工具
 */

import { getBackendBaseURL, getMediaBaseURL, isDevelopment } from './envConfig'

/**
 * 获取完整的图片URL（带降级策略）
 * @param {string} imageUrl - 图片URL（可能是相对路径或完整 URL）
 * @param {string} defaultImage - 默认图片（可选）
 * @returns {string} 完整的图片URL
 */
export function getImageUrl(imageUrl, defaultImage = null) {
  if (!imageUrl) {
    return defaultImage || getDefaultAvatar()
  }

  let cleanedUrl = String(imageUrl).trim().replace(/^[`'"\s]+|[`'"\s]+$/g, '')

  // 已经是完整 URL
  if (cleanedUrl.startsWith('http://') || cleanedUrl.startsWith('https://')) {
    return cleanedUrl
  }

  // Base64
  if (cleanedUrl.startsWith('data:')) {
    return cleanedUrl
  }

  let path = cleanedUrl.startsWith('/') ? cleanedUrl : `/${cleanedUrl}`

  if (isDevelopment()) {
    console.log('[ImageURL] 开发环境，返回路径:', path)
    return path
  }

  // 优先使用媒体 CDN 配置
  const mediaBaseURL = getMediaBaseURL()
  if (mediaBaseURL && path.startsWith('/media/')) {
    const cleanPath = path.substring(7)
    return `${mediaBaseURL.replace(/\/$/, '')}/${cleanPath}`
  }

  // 降级策略：如果是 compressed 路径，记录警告
  if (path.includes('/compressed/')) {
    console.warn(`[ImageURL] 检测到 compressed 路径，可能失败：${path}`)
  }

  const backendBaseURL = getBackendBaseURL()
  return `${backendBaseURL}${path}`
}

/**
 * 获取可用的图片URL（带重试和降级）
 * @param {Object} imageObj - 图片对象（包含多个 URL）
 * @param {string} preferredSize - 首选尺寸
 * @returns {Promise<string>} 可用的图片URL
 */
export async function getAvailableImageUrl(imageObj, preferredSize = null) {
  if (!imageObj) return getDefaultAvatar()

  // 收集所有可能的 URL（按优先级排序）
  const urlCandidates = []

  // 1. 首选尺寸
  if (preferredSize && imageObj.size_variants?.[preferredSize]) {
    urlCandidates.push(imageObj.size_variants[preferredSize])
  }

  // 2. 压缩版本
  if (imageObj.compressed_url || imageObj.compressed_image) {
    urlCandidates.push(imageObj.compressed_url || imageObj.compressed_image)
  }

  // 3. 原始版本
  if (imageObj.original_url || imageObj.original_image) {
    urlCandidates.push(imageObj.original_url || imageObj.original_image)
  }

  // 如果没有候选 URL，返回默认头像
  if (urlCandidates.length === 0) {
    return getDefaultAvatar()
  }

  // 并行验证所有 URL
  const validationResults = await Promise.all(
    urlCandidates.map(async url => {
      try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 5000)

        const response = await fetch(url, {
          method: 'HEAD',
          signal: controller.signal,
        })
        clearTimeout(timeoutId)

        return { url, valid: response.ok }
      } catch {
        return { url, valid: false }
      }
    }),
  )

  // 返回第一个有效的 URL
  const validUrl = validationResults.find(r => r.valid)?.url
  if (validUrl) {
    console.log(`[ImageURL] 使用有效 URL: ${validUrl}`)
    return validUrl
  }

  // 如果都失败了，返回第一个 URL（让浏览器尝试）
  console.warn(`[ImageURL] 所有 URL 验证失败，使用第一个：${urlCandidates[0]}`)
  return urlCandidates[0]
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
    const url = getImageUrl(user.avatar_url)
    console.log('[getUserAvatarUrl] 用户头像URL:', {
      user: user.username,
      avatar_url: user.avatar_url,
      result: url,
    })
    return url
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
