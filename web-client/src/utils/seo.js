/**
 * SEO 工具函数
 * 用于管理页面的 meta 标签、title、description 等
 */

/**
 * 设置页面 SEO 信息
 * @param {Object} options - SEO 配置
 * @param {string} options.title - 页面标题
 * @param {string} options.description - 页面描述
 * @param {string} options.keywords - 关键词
 * @param {string} options.image - 分享图片
 * @param {string} options.url - 页面 URL
 */
export function useSEO(options = {}) {
  const {
    title = '静心启慧 - 心有所静,慧有所启',
    description = '静心启慧是一个专注于中国传统文化的社区博客平台，提供博客、专栏等功能。',
    keywords = '传统文化,博客,专栏,社区',
    image = '/og-image.jpg',
    url = '',
  } = options

  // 完整标题
  const fullTitle = title.includes('静心启慧') ? title : `${title} - 静心启慧`

  // 完整 URL（生产环境替换为实际域名）
  const baseUrl = import.meta.env.VITE_APP_URL || 'https://yourdomain.com'
  const fullUrl = url ? `${baseUrl}${url}` : baseUrl

  // 完整图片 URL
  const fullImage = image.startsWith('http') ? image : `${baseUrl}${image}`

  // 使用 JSON.parse(JSON.stringify()) 创建完全不可响应的对象
  return JSON.parse(
    JSON.stringify({
      title: fullTitle,
      meta: [
        // 基础 meta
        { name: 'description', content: description },
        { name: 'keywords', content: keywords },

        // Open Graph (Facebook, LinkedIn)
        { property: 'og:type', content: 'website' },
        { property: 'og:title', content: fullTitle },
        { property: 'og:description', content: description },
        { property: 'og:image', content: fullImage },
        { property: 'og:url', content: fullUrl },
        { property: 'og:site_name', content: '静心启慧' },
        { property: 'og:locale', content: 'zh_CN' },

        // Twitter Card
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: fullTitle },
        { name: 'twitter:description', content: description },
        { name: 'twitter:image', content: fullImage },

        // 移动端
        { name: 'viewport', content: 'width=device-width, initial-scale=1.0, maximum-scale=5.0' },
        { name: 'theme-color', content: '#5a7d6e' },

        // 搜索引擎
        { name: 'robots', content: 'index, follow' },
        { name: 'googlebot', content: 'index, follow' },
        { name: 'bingbot', content: 'index, follow' },

        // 作者和版权
        { name: 'author', content: '静心启慧' },
        { name: 'copyright', content: '静心启慧' },
      ],
      link: [{ rel: 'canonical', href: fullUrl }],
    }),
  )
}

/**
 * 安全地提取标签名称
 * @param {Array} tags - 标签数组
 * @returns {string} - 逗号分隔的标签名称
 */
function extractTagNames(tags) {
  if (!tags || !Array.isArray(tags)) {
    return '博客,文章'
  }
  try {
    const names = tags
      .map(t => {
        if (typeof t === 'string') return t
        if (t && typeof t === 'object' && t.name) return String(t.name)
        return ''
      })
      .filter(Boolean)
    return names.length > 0 ? names.join(',') : '博客,文章'
  } catch {
    return '博客,文章'
  }
}

/**
 * 安全地截取字符串
 * @param {string} str - 原字符串
 * @param {number} maxLength - 最大长度
 * @returns {string} - 截取后的字符串
 */
function safeSubstring(str, maxLength) {
  if (!str || typeof str !== 'string') return ''
  try {
    return str.substring(0, maxLength)
  } catch {
    return ''
  }
}

/**
 * 安全地获取字符串值
 * @param {any} value - 任意值
 * @param {string} defaultValue - 默认值
 * @returns {string} - 字符串值
 */
function safeString(value, defaultValue = '') {
  if (value === null || value === undefined) return defaultValue
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return defaultValue
}

/**
 * 生成博客文章的 SEO 信息
 */
export function generateBlogSEO(blog) {
  if (!blog || typeof blog !== 'object') {
    return useSEO()
  }

  const tags = extractTagNames(blog.tags)
  const description = safeSubstring(blog.summary, 160) || safeString(blog.title, '博客文章')
  const title = safeString(blog.title, '博客文章')
  const coverImage = safeString(blog.cover_image, '/og-image.jpg')
  const blogId = blog.id || ''

  return useSEO({
    title,
    description,
    keywords: `${tags},博客,文章,传统文化`,
    image: coverImage,
    url: `/blog/${blogId}`,
  })
}

/**
 * 生成专栏的 SEO 信息
 */
export function generateColumnSEO(column) {
  if (!column || typeof column !== 'object') {
    return useSEO()
  }

  const description = safeSubstring(column.description, 160) || safeString(column.name, '专栏')
  const name = safeString(column.name, '专栏')
  const coverImage = safeString(column.cover_image, '/og-image.jpg')
  const columnId = column.id || ''

  return useSEO({
    title: name,
    description,
    keywords: `专栏,${name},传统文化`,
    image: coverImage,
    url: `/columns/${columnId}`,
  })
}

/**
 * 生成用户主页的 SEO 信息
 */
export function generateUserSEO(user) {
  if (!user || typeof user !== 'object') {
    return useSEO()
  }

  const username = safeString(user.username, '用户')
  const description = safeSubstring(user.bio, 160) || `${username}在静心启慧的个人主页`
  const avatar = safeString(user.avatar, '/og-image.jpg')
  const userId = user.id || ''

  return useSEO({
    title: `${username}的主页`,
    description,
    keywords: `用户,${username},个人主页`,
    image: avatar,
    url: `/user/${userId}`,
  })
}

/**
 * 生成搜索结果页的 SEO 信息
 */
export function generateSearchSEO(keyword) {
  if (!keyword) return useSEO()

  const safeKeyword = safeString(keyword, '')

  return useSEO({
    title: `搜索: ${safeKeyword}`,
    description: `在静心启慧搜索"${safeKeyword}"的结果`,
    keywords: `搜索,${safeKeyword}`,
    url: `/search?q=${encodeURIComponent(safeKeyword)}`,
  })
}
