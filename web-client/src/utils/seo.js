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
    description = '静心启慧是一个专注于中国传统文化的社区博客平台，提供博客、问答、专栏等功能。',
    keywords = '传统文化,博客,问答,专栏,社区',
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

  return {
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
    link: [
      { rel: 'canonical', href: fullUrl },
    ],
  }
}

/**
 * 生成博客文章的 SEO 信息
 */
export function generateBlogSEO(blog) {
  if (!blog) return useSEO()

  // 提取标签名称
  const tags = blog.tags?.map(t => t.name || t).join(',') || '博客,文章'

  // 截取摘要（最多 160 字符）
  const description = blog.summary 
    ? blog.summary.substring(0, 160) 
    : blog.title

  return useSEO({
    title: blog.title,
    description,
    keywords: `${tags},博客,文章,传统文化`,
    image: blog.cover_image || '/og-image.jpg',
    url: `/blog/${blog.id}`,
  })
}

/**
 * 生成问答的 SEO 信息
 */
export function generateQuestionSEO(question) {
  if (!question) return useSEO()

  // 提取标签名称
  const tags = question.tags?.map(t => t.name || t).join(',') || '问答'

  // 截取内容（最多 160 字符）
  const description = question.content 
    ? question.content.substring(0, 160).replace(/<[^>]*>/g, '') 
    : question.title

  return useSEO({
    title: question.title,
    description,
    keywords: `${tags},问答,提问,回答`,
    url: `/qa/${question.id}`,
  })
}

/**
 * 生成专栏的 SEO 信息
 */
export function generateColumnSEO(column) {
  if (!column) return useSEO()

  // 截取描述（最多 160 字符）
  const description = column.description 
    ? column.description.substring(0, 160) 
    : column.name

  return useSEO({
    title: column.name,
    description,
    keywords: `专栏,${column.name},传统文化`,
    image: column.cover_image || '/og-image.jpg',
    url: `/columns/${column.id}`,
  })
}

/**
 * 生成用户主页的 SEO 信息
 */
export function generateUserSEO(user) {
  if (!user) return useSEO()

  // 截取简介（最多 160 字符）
  const description = user.bio 
    ? user.bio.substring(0, 160) 
    : `${user.username}在静心启慧的个人主页`

  return useSEO({
    title: `${user.username}的主页`,
    description,
    keywords: `用户,${user.username},个人主页`,
    image: user.avatar || '/og-image.jpg',
    url: `/user/${user.id}`,
  })
}

/**
 * 生成搜索结果页的 SEO 信息
 */
export function generateSearchSEO(keyword) {
  if (!keyword) return useSEO()

  return useSEO({
    title: `搜索: ${keyword}`,
    description: `在静心启慧搜索"${keyword}"的结果`,
    keywords: `搜索,${keyword}`,
    url: `/search?q=${encodeURIComponent(keyword)}`,
  })
}
