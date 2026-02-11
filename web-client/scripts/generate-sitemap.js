import { writeFileSync } from 'fs'
import { resolve } from 'path'

/**
 * 生成 sitemap.xml
 *
 * 这个脚本会在构建后自动运行，生成网站地图
 */
function generateSitemap() {
  // 网站基础 URL（生产环境替换为实际域名）
  const baseUrl = process.env.VITE_APP_URL || 'https://yourdomain.com'

  // 静态路由配置
  const staticRoutes = [
    {
      path: '/',
      priority: 1.0,
      changefreq: 'daily',
      title: '首页',
    },
    {
      path: '/blog',
      priority: 0.9,
      changefreq: 'daily',
      title: '博客列表',
    },
    {
      path: '/qa',
      priority: 0.9,
      changefreq: 'daily',
      title: '问答列表',
    },
    {
      path: '/columns',
      priority: 0.8,
      changefreq: 'weekly',
      title: '专栏列表',
    },
    {
      path: '/about',
      priority: 0.5,
      changefreq: 'monthly',
      title: '关于我们',
    },
    {
      path: '/dynamics',
      priority: 0.7,
      changefreq: 'daily',
      title: '动态',
    },
  ]

  // 获取当前日期（ISO 格式）
  const today = new Date().toISOString().split('T')[0]

  // 生成 XML 内容
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
${staticRoutes
    .map(
      route => `  <url>
    <loc>${baseUrl}${route.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`,
    )
    .join('\n')}
</urlset>`

  // 写入文件到 dist 目录
  const outputPath = resolve(process.cwd(), 'dist/sitemap.xml')

  try {
    writeFileSync(outputPath, xml, 'utf-8')
    console.log('✅ Sitemap generated successfully:', outputPath)
    console.log(`📊 Total URLs: ${staticRoutes.length}`)
  } catch (error) {
    console.error('❌ Failed to generate sitemap:', error)
    process.exit(1)
  }
}

// 执行生成
generateSitemap()
