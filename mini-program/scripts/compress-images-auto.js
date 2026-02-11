/**
 * 自动图片压缩脚本
 * 使用sharp库进行高质量图片压缩
 */
const fs = require('fs')
const path = require('path')
const sharp = require('sharp')

// 压缩配置
const COMPRESSION_CONFIG = {
  // logo图片配置
  logo: {
    maxWidth: 800,
    maxHeight: 400,
    quality: 80,
    targetSize: 300 * 1024 // 300KB
  },
  
  // 图标配置
  icons: {
    maxWidth: 64,
    maxHeight: 64,
    quality: 85,
    targetSize: 5 * 1024 // 5KB
  },
  
  // 头像配置
  avatars: {
    maxWidth: 200,
    maxHeight: 200,
    quality: 85,
    targetSize: 20 * 1024 // 20KB
  },
  
  // 其他图片配置
  others: {
    maxWidth: 1200,
    maxHeight: 1200,
    quality: 80,
    targetSize: 100 * 1024 // 100KB
  }
}

/**
 * 获取图片类型
 */
function getImageType(filename, directory) {
  const name = filename.toLowerCase()
  
  if (name.includes('logo')) return 'logo'
  if (name.includes('avatar') || name.includes('default')) return 'avatars'
  if (directory.includes('icons')) return 'icons'
  return 'others'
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
 * 压缩单个图片
 */
async function compressImage(inputPath, outputPath, config) {
  try {
    const stats = fs.statSync(inputPath)
    console.log(`🔄 处理: ${path.basename(inputPath)} (${formatFileSize(stats.size)})`)
    
    // 创建临时输出文件
    const tempOutputPath = outputPath + '.temp'
    
    // 使用sharp进行压缩
    await sharp(inputPath)
      .resize(config.maxWidth, config.maxHeight, {
        fit: 'inside',
        withoutEnlargement: true
      })
      .png({ quality: config.quality })
      .toFile(tempOutputPath)
    
    // 替换原文件
    fs.renameSync(tempOutputPath, outputPath)
    
    const newStats = fs.statSync(outputPath)
    const compressionRate = ((1 - newStats.size / stats.size) * 100).toFixed(2)
    
    console.log(`   ✅ 压缩完成: ${formatFileSize(newStats.size)} (压缩率: ${compressionRate}%)`)
    
    return {
      originalSize: stats.size,
      compressedSize: newStats.size,
      compressionRate: parseFloat(compressionRate),
      success: true
    }
  } catch (error) {
    console.error(`   ❌ 压缩失败: ${error.message}`)
    return {
      success: false,
      error: error.message
    }
  }
}

/**
 * 批量压缩图片
 */
async function batchCompressImages(directory, config, fileType = 'others') {
  if (!fs.existsSync(directory)) {
    console.log(`目录不存在: ${directory}`)
    return []
  }
  
  const files = fs.readdirSync(directory)
  const results = []
  
  for (const file of files) {
    if (file.match(/\.(png|jpg|jpeg)$/i)) {
      const inputPath = path.join(directory, file)
      const outputPath = path.join(directory, file) // 覆盖原文件
      
      // 根据文件类型选择配置
      const imageType = getImageType(file, directory)
      const imageConfig = COMPRESSION_CONFIG[imageType] || config
      
      const result = await compressImage(inputPath, outputPath, imageConfig)
      result.filename = file
      result.type = imageType
      results.push(result)
    }
  }
  
  return results
}

/**
 * 生成压缩报告
 */
function generateCompressionReport(results) {
  const successful = results.filter(r => r.success)
  const failed = results.filter(r => !r.success)
  
  const totalOriginal = successful.reduce((sum, r) => sum + r.originalSize, 0)
  const totalCompressed = successful.reduce((sum, r) => sum + r.compressedSize, 0)
  const avgCompressionRate = successful.length > 0 ? 
    (successful.reduce((sum, r) => sum + r.compressionRate, 0) / successful.length).toFixed(2) : 0
  
  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      totalFiles: results.length,
      successful: successful.length,
      failed: failed.length,
      totalOriginalSize: totalOriginal,
      totalCompressedSize: totalCompressed,
      totalSaved: totalOriginal - totalCompressed,
      averageCompressionRate: parseFloat(avgCompressionRate)
    },
    details: results,
    recommendations: [
      '1. 检查压缩失败的文件',
      '2. 验证压缩后的视觉质量',
      '3. 测试小程序功能是否正常',
      '4. 如需进一步优化，可调整压缩参数'
    ]
  }
  
  const reportPath = path.join(__dirname, '../compression-results.json')
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2))
  console.log(`\n📋 压缩报告已生成: ${reportPath}`)
  
  return report
}

/**
 * 主执行函数
 */
async function main() {
  console.log('🚀 开始自动图片压缩...\n')
  
  const assetsPath = path.join(__dirname, '../subpages/assets')
  const results = []
  
  // 压缩images目录
  console.log('📁 处理 images 目录...')
  const imagesResults = await batchCompressImages(
    path.join(assetsPath, 'images'),
    COMPRESSION_CONFIG.others
  )
  results.push(...imagesResults)
  
  console.log('')
  
  // 压缩icons目录
  console.log('📁 处理 icons 目录...')
  const iconsResults = await batchCompressImages(
    path.join(assetsPath, 'icons'),
    COMPRESSION_CONFIG.icons
  )
  results.push(...iconsResults)
  
  // 生成报告
  const report = generateCompressionReport(results)
  
  // 输出总结
  console.log('\n📊 压缩总结:')
  console.log(`总文件数: ${report.summary.totalFiles}`)
  console.log(`成功: ${report.summary.successful}`)
  console.log(`失败: ${report.summary.failed}`)
  console.log(`原始总大小: ${formatFileSize(report.summary.totalOriginalSize)}`)
  console.log(`压缩后大小: ${formatFileSize(report.summary.totalCompressedSize)}`)
  console.log(`节省空间: ${formatFileSize(report.summary.totalSaved)}`)
  console.log(`平均压缩率: ${report.summary.averageCompressionRate}%`)
  
  if (report.summary.failed > 0) {
    console.log('\n❌ 压缩失败的文件:')
    results.filter(r => !r.success).forEach(r => {
      console.log(`   ${r.filename}: ${r.error}`)
    })
  }
  
  console.log('\n✅ 图片压缩完成!')
  console.log('💡 建议下一步:')
  console.log('1. 在微信开发者工具中重新编译项目')
  console.log('2. 测试各页面图片显示是否正常')
  console.log('3. 验证包大小是否符合要求')
  console.log('4. 进行真机调试测试')
}

// 检查是否安装了sharp
try {
  require('sharp')
  main().catch(console.error)
} catch (error) {
  console.error('❌ 未找到sharp库，请先安装:')
  console.error('npm install sharp')
  console.error('或者使用: yarn add sharp')
}