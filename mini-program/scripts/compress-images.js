/**
 * 图片压缩脚本
 * 优化小程序图片资源大小
 */
const fs = require('fs')
const path = require('path')

// 图片压缩配置
const COMPRESSION_CONFIG = {
  // PNG压缩质量 (0-100)
  pngQuality: 80,
  // JPEG压缩质量 (0-100)  
  jpgQuality: 85,
  // 最大大小限制 (bytes)
  maxSize: {
    logo: 500 * 1024,      // logo最大500KB
    avatar: 10 * 1024,     // 头像最大10KB
    icons: 5 * 1024,       // 图标最大5KB
    others: 50 * 1024      // 其他图片最大50KB
  }
}

/**
 * 获取图片类型分类
 */
function getImageCategory(filePath) {
  const filename = path.basename(filePath).toLowerCase()
  
  if (filename.includes('logo')) return 'logo'
  if (filename.includes('avatar') || filename.includes('default')) return 'avatar'
  if (path.dirname(filePath).includes('icons')) return 'icons'
  return 'others'
}

/**
 * 检查图片是否需要压缩
 */
function shouldCompress(filePath) {
  const stats = fs.statSync(filePath)
  const category = getImageCategory(filePath)
  const maxSize = COMPRESSION_CONFIG.maxSize[category] || COMPRESSION_CONFIG.maxSize.others
  
  return stats.size > maxSize
}

/**
 * 压缩单个图片文件
 */
function compressImage(filePath) {
  const category = getImageCategory(filePath)
  const originalSize = fs.statSync(filePath).size
  const maxSize = COMPRESSION_CONFIG.maxSize[category]
  
  console.log(`🔄 处理图片: ${path.basename(filePath)}`)
  console.log(`   类型: ${category}`)
  console.log(`   原始大小: ${(originalSize / 1024).toFixed(2)}KB`)
  console.log(`   目标大小: ${(maxSize / 1024).toFixed(2)}KB`)
  
  // 这里应该是实际的图片压缩逻辑
  // 由于Node.js原生不支持图片压缩，建议使用以下方案：
  
  if (shouldCompress(filePath)) {
    console.log(`   ⚠️  需要压缩 (${(originalSize / 1024).toFixed(2)}KB > ${(maxSize / 1024).toFixed(2)}KB)`)
    
    // 实际项目中可以使用：
    // 1. sharp库: npm install sharp
    // 2. imagemin库: npm install imagemin imagemin-pngquant
    // 3. 调用系统命令: pngquant, optipng等
    
    console.log(`   💡 建议使用工具压缩:`)
    console.log(`      - PNG: pngquant --quality=65-80 ${filePath}`)
    console.log(`      - WebP转换: cwebp ${filePath} -o ${filePath.replace('.png', '.webp')}`)
  } else {
    console.log(`   ✅ 无需压缩`)
  }
  
  console.log('')
}

/**
 * 扫描并压缩目录中的图片
 */
function compressImagesInDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    console.log(`目录不存在: ${dirPath}`)
    return
  }
  
  const files = fs.readdirSync(dirPath)
  
  files.forEach(file => {
    const filePath = path.join(dirPath, file)
    const stat = fs.statSync(filePath)
    
    if (stat.isDirectory()) {
      // 递归处理子目录
      compressImagesInDirectory(filePath)
    } else if (file.match(/\.(png|jpg|jpeg|gif)$/i)) {
      // 处理图片文件
      compressImage(filePath)
    }
  })
}

/**
 * 生成压缩报告
 */
function generateCompressionReport() {
  const report = {
    timestamp: new Date().toISOString(),
    config: COMPRESSION_CONFIG,
    recommendations: [
      '1. 使用pngquant压缩PNG图片',
      '2. 转换为WebP格式获得更好压缩率',
      '3. 移除未使用的图片资源',
      '4. 使用CDN托管大图片',
      '5. 实施按需加载策略'
    ],
    tools: [
      'pngquant - PNG压缩工具',
      'tinypng - 在线压缩服务',
      'imagemin - Node.js图片压缩库',
      'sharp - 高性能Node.js图片处理库'
    ]
  }
  
  const reportPath = path.join(__dirname, '../compression-report.json')
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2))
  console.log(`📋 压缩报告已生成: ${reportPath}`)
}

// 执行压缩
console.log('🚀 开始图片压缩优化...\n')

// 压缩assets目录下的所有图片
const assetsPath = path.join(__dirname, '../assets')
compressImagesInDirectory(assetsPath)

// 生成报告
generateCompressionReport()

console.log('✅ 图片压缩分析完成!')
console.log('\n📝 下一步建议:')
console.log('1. 安装压缩工具: npm install sharp 或使用在线工具')
console.log('2. 执行实际压缩操作')
console.log('3. 验证压缩效果')
console.log('4. 测试小程序功能是否正常')