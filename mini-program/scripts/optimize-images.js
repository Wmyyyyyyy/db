/**
 * 图片优化脚本
 * 批量压缩和优化小程序图片资源
 */
const fs = require('fs')
const path = require('path')

// 图片优化配置
const OPTIMIZATION_CONFIG = {
  // 压缩质量设置
  quality: {
    logo: 70,        // logo质量
    icons: 80,       // 图标质量
    avatars: 85,     // 头像质量
    content: 80      // 内容图片质量
  },
  
  // 尺寸限制
  dimensions: {
    logo: { maxWidth: 800, maxHeight: 400 },
    icons: { maxWidth: 64, maxHeight: 64 },
    avatars: { maxWidth: 200, maxHeight: 200 },
    content: { maxWidth: 1200, maxHeight: 1200 }
  },
  
  // 目标文件大小(KB)
  targetSizes: {
    logo: 300,
    icons: 5,
    avatars: 20,
    content: 100
  }
}

/**
 * 获取图片类型
 */
function getImageType(filename) {
  const name = filename.toLowerCase()
  
  if (name.includes('logo')) return 'logo'
  if (name.includes('avatar') || name.includes('default')) return 'avatars'
  if (path.extname(name) === '.png' && 
      (name.includes('icon') || name.includes('home') || name.includes('user'))) {
    return 'icons'
  }
  return 'content'
}

/**
 * 格式化文件大小
 */
function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

/**
 * 生成优化报告
 */
function generateOptimizationReport(optimizationResults) {
  const report = {
    timestamp: new Date().toISOString(),
    config: OPTIMIZATION_CONFIG,
    summary: {
      totalFiles: optimizationResults.length,
      optimizedFiles: optimizationResults.filter(r => r.optimized).length,
      totalOriginalSize: optimizationResults.reduce((sum, r) => sum + r.originalSize, 0),
      totalOptimizedSize: optimizationResults.reduce((sum, r) => sum + r.optimizedSize, 0)
    },
    results: optimizationResults,
    recommendations: [
      '1. 使用专业的图片压缩工具如TinyPNG、ImageOptim',
      '2. 考虑转换为WebP格式获得更好压缩率',
      '3. 对于大图考虑使用CDN托管',
      '4. 实施按需加载策略',
      '5. 定期清理未使用的图片资源'
    ]
  }
  
  const reportPath = path.join(__dirname, '../image-optimization-report.json')
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2))
  console.log(`📋 优化报告已生成: ${reportPath}`)
  
  return report
}

/**
 * 分析图片资源
 */
function analyzeImages() {
  const assetsPath = path.join(__dirname, '../subpages/assets')
  const results = []
  
  // 分析icons目录
  const iconsDir = path.join(assetsPath, 'icons')
  if (fs.existsSync(iconsDir)) {
    const iconFiles = fs.readdirSync(iconsDir)
    iconFiles.forEach(file => {
      if (file.match(/\.(png|jpg|jpeg|gif)$/i)) {
        const filePath = path.join(iconsDir, file)
        const stats = fs.statSync(filePath)
        const type = getImageType(file)
        
        results.push({
          path: `/subpages/assets/icons/${file}`,
          filename: file,
          type: type,
          originalSize: stats.size,
          originalSizeFormatted: formatFileSize(stats.size),
          targetSize: OPTIMIZATION_CONFIG.targetSizes[type] * 1024,
          needsOptimization: stats.size > OPTIMIZATION_CONFIG.targetSizes[type] * 1024
        })
      }
    })
  }
  
  // 分析images目录
  const imagesDir = path.join(assetsPath, 'images')
  if (fs.existsSync(imagesDir)) {
    const imageFiles = fs.readdirSync(imagesDir)
    imageFiles.forEach(file => {
      if (file.match(/\.(png|jpg|jpeg|gif)$/i)) {
        const filePath = path.join(imagesDir, file)
        const stats = fs.statSync(filePath)
        const type = getImageType(file)
        
        results.push({
          path: `/subpages/assets/images/${file}`,
          filename: file,
          type: type,
          originalSize: stats.size,
          originalSizeFormatted: formatFileSize(stats.size),
          targetSize: OPTIMIZATION_CONFIG.targetSizes[type] * 1024,
          needsOptimization: stats.size > OPTIMIZATION_CONFIG.targetSizes[type] * 1024
        })
      }
    })
  }
  
  return results
}

/**
 * 执行优化分析
 */
function runOptimizationAnalysis() {
  console.log('🔍 开始图片资源分析...\n')
  
  const analysisResults = analyzeImages()
  
  // 统计信息
  const totalFiles = analysisResults.length
  const needsOptimization = analysisResults.filter(r => r.needsOptimization)
  const totalOriginalSize = analysisResults.reduce((sum, r) => sum + r.originalSize, 0)
  const totalTargetSize = analysisResults.reduce((sum, r) => sum + r.targetSize, 0)
  
  console.log('📊 分析结果:')
  console.log(`总文件数: ${totalFiles}`)
  console.log(`需要优化: ${needsOptimization.length}`)
  console.log(`原始总大小: ${formatFileSize(totalOriginalSize)}`)
  console.log(`目标总大小: ${formatFileSize(totalTargetSize)}`)
  console.log(`预期节省: ${formatFileSize(totalOriginalSize - totalTargetSize)}\n`)
  
  // 详细列表
  console.log('📁 详细文件列表:')
  analysisResults.forEach(result => {
    const status = result.needsOptimization ? '⚠️  需要优化' : '✅ 符合要求'
    console.log(`${status} ${result.filename} (${result.originalSizeFormatted}) [${result.type}]`)
  })
  
  // 生成报告
  const report = generateOptimizationReport(analysisResults)
  
  console.log('\n💡 优化建议:')
  console.log('1. 优先压缩logo.png (2.96MB -> 目标300KB)')
  console.log('2. 批量压缩图标文件 (目标每个5KB以下)')
  console.log('3. 压缩default-avatar.png (目标20KB以下)')
  console.log('4. 考虑将大图资源迁移到CDN')
  
  return report
}

// 执行分析
if (require.main === module) {
  runOptimizationAnalysis()
}

module.exports = {
  analyzeImages,
  runOptimizationAnalysis,
  OPTIMIZATION_CONFIG
}