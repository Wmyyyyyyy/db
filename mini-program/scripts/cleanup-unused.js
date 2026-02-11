/**
 * 清理无用文件脚本
 * 移除生产环境不需要的文件
 */
const fs = require('fs')
const path = require('path')

// 需要清理的文件类型和目录
const CLEANUP_RULES = {
  // 开发文档文件
  devDocs: [
    '*.md',           // Markdown文档
    '*.txt',          // 文本文档
    '*.log',          // 日志文件
    '*.bak',          // 备份文件
    '*.tmp',          // 临时文件
    '*.placeholder'   // 占位符文件
  ],
  
  // 测试相关文件
  testFiles: [
    'test-*',
    '*-test.*',
    '*.test.js',
    'tests/',
    '__tests__/'
  ],
  
  // 开发工具文件
  devTools: [
    'scripts/',
    '.vscode/',
    '.idea/',
    '.git/'
  ],
  
  // 配置文件（生产环境不需要的）
  devConfigs: [
    '.env.development*',
    '.env.local*',
    'webpack.*',
    'vite.*'
  ]
}

/**
 * 检查文件是否应该保留
 */
function shouldKeepFile(filePath) {
  const filename = path.basename(filePath).toLowerCase()
  const dirname = path.dirname(filePath).toLowerCase()
  
  // 保留重要文件
  const keepFiles = [
    'app.js', 'app.json', 'app.wxss',
    'project.config.json', 'sitemap.json',
    'README.md'  // 可以考虑保留README
  ]
  
  if (keepFiles.includes(filename)) {
    return true
  }
  
  // 保留核心目录
  const keepDirs = [
    'pages', 'components', 'utils', 'api',
    'assets', 'styles', 'config', 'services'
  ]
  
  for (const dir of keepDirs) {
    if (dirname.includes(dir)) {
      return true
    }
  }
  
  return false
}

/**
 * 安全删除文件
 */
function safeDelete(filePath) {
  try {
    const stats = fs.statSync(filePath)
    
    if (stats.isDirectory()) {
      // 删除目录
      const files = fs.readdirSync(filePath)
      files.forEach(file => {
        safeDelete(path.join(filePath, file))
      })
      fs.rmdirSync(filePath)
      console.log(`🗑️  删除目录: ${filePath}`)
    } else {
      // 删除文件
      fs.unlinkSync(filePath)
      console.log(`🗑️  删除文件: ${filePath}`)
    }
  } catch (error) {
    console.error(`❌ 删除失败: ${filePath}`, error.message)
  }
}

/**
 * 扫描并清理文件
 */
function cleanupFiles(basePath, patterns) {
  patterns.forEach(pattern => {
    try {
      // 简单的glob匹配实现
      const files = fs.readdirSync(basePath)
      
      files.forEach(file => {
        const filePath = path.join(basePath, file)
        const stats = fs.statSync(filePath)
        
        // 检查是否匹配模式
        const matchesPattern = pattern.includes('*') ? 
          minimatch(file, pattern) : 
          file === pattern || file.startsWith(pattern.replace('*', ''))
        
        if (matchesPattern && !shouldKeepFile(filePath)) {
          safeDelete(filePath)
        }
        
        // 递归处理子目录
        if (stats.isDirectory() && !file.startsWith('.')) {
          cleanupFiles(filePath, patterns)
        }
      })
    } catch (error) {
      console.error(`扫描目录失败: ${basePath}`, error.message)
    }
  })
}

/**
 * 简单的glob匹配函数
 */
function minimatch(filename, pattern) {
  if (pattern === '*') return true
  if (pattern.includes('*')) {
    const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$')
    return regex.test(filename)
  }
  return filename === pattern
}

/**
 * 生成清理报告
 */
function generateCleanupReport(deletedFiles) {
  const report = {
    timestamp: new Date().toISOString(),
    deletedFiles: deletedFiles,
    summary: {
      totalDeleted: deletedFiles.length,
      freedSpace: '待计算'
    }
  }
  
  const reportPath = path.join(__dirname, '../cleanup-report.json')
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2))
  console.log(`📋 清理报告已生成: ${reportPath}`)
}

// 执行清理
console.log('🧹 开始清理无用文件...\n')

const basePath = path.join(__dirname, '..')
const deletedFiles = []

// 清理占位符文件
console.log('🔍 清理占位符文件...')
cleanupFiles(basePath, ['*.placeholder'])

// 清理多余的Markdown文档（除了README）
console.log('🔍 清理开发文档...')
const mdFiles = fs.readdirSync(basePath).filter(file => 
  file.endsWith('.md') && file !== 'README.md'
)
mdFiles.forEach(file => {
  const filePath = path.join(basePath, file)
  if (!shouldKeepFile(filePath)) {
    safeDelete(filePath)
    deletedFiles.push(filePath)
  }
})

// 清理测试相关文件
console.log('🔍 清理测试文件...')
cleanupFiles(basePath, CLEANUP_RULES.testFiles)

console.log('\n✅ 清理完成!')
console.log(`📊 已删除 ${deletedFiles.length} 个文件`)

// 生成报告
generateCleanupReport(deletedFiles)

console.log('\n📝 清理建议:')
console.log('1. 验证小程序功能是否正常')
console.log('2. 检查是否误删了必要文件')
console.log('3. 重新构建项目测试')
console.log('4. 如有问题可从版本控制恢复')
