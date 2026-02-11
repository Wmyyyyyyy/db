/**
 * 代码风格检查脚本
 * 检查常见的代码风格问题
 * 
 * 使用方法:
 * node scripts/check-code-style.js
 * 
 * @author Kiro AI Assistant
 * @date 2026-01-29
 */

const fs = require('fs')
const path = require('path')

// 检查规则配置
const rules = [
  {
    name: 'requestAnimationFrame使用',
    pattern: /requestAnimationFrame\s*\(/g,
    severity: 'error',
    message: '❌ 不应使用requestAnimationFrame，请使用setTimeout(fn, 16)替代',
    suggestion: '// 使用 setTimeout 替代 requestAnimationFrame（小程序环境兼容）\nsetTimeout(callback, 16) // 约60fps'
  },
  {
    name: '组件选择器可能错误',
    pattern: /selectAll\s*\(\s*['"]\.[\w-]+['"]\s*\)/g,
    severity: 'warning',
    message: '⚠️  组件选择器使用了点号，请确认是否应该使用类选择器',
    suggestion: '// 组件选择器不带点号\nquery.selectAll(\'component-name\')\n// 类选择器带点号\nquery.selectAll(\'.class-name\')'
  },
  {
    name: 'window对象使用',
    pattern: /\bwindow\./g,
    severity: 'error',
    message: '❌ 不应使用window对象，小程序环境不支持',
    suggestion: '使用小程序API替代，如 wx.getSystemInfo() 等'
  },
  {
    name: 'document对象使用',
    pattern: /\bdocument\./g,
    severity: 'error',
    message: '❌ 不应使用document对象，请使用wx.createSelectorQuery()',
    suggestion: 'const query = wx.createSelectorQuery().in(this)\nquery.select(\'#id\').boundingClientRect()'
  },
  {
    name: 'localStorage使用',
    pattern: /\blocalStorage\./g,
    severity: 'error',
    message: '❌ 不应使用localStorage，请使用wx.setStorageSync()或wx.setStorage()',
    suggestion: '// 同步方式\nwx.setStorageSync(\'key\', value)\n// 异步方式\nawait wx.setStorage({ key: \'key\', data: value })'
  },
  {
    name: 'console.log过多',
    pattern: /console\.log\(/g,
    severity: 'info',
    message: 'ℹ️  发现console.log，生产环境建议移除或使用条件编译',
    suggestion: '// 使用条件编译\n// #ifdef DEBUG\nconsole.log(\'debug info\')\n// #endif'
  },
  {
    name: '缺少函数注释',
    pattern: /^(?!.*\/\*\*).*function\s+\w+\s*\(/gm,
    severity: 'warning',
    message: '⚠️  函数缺少JSDoc注释',
    suggestion: '/**\n * 函数功能描述\n * @param {Type} param - 参数说明\n * @returns {Type} 返回值说明\n */\nfunction functionName(param) { }'
  },
  {
    name: 'TODO标记',
    pattern: /\/\/\s*TODO:/g,
    severity: 'info',
    message: 'ℹ️  发现TODO标记，记得处理',
    suggestion: null
  },
  {
    name: 'FIXME标记',
    pattern: /\/\/\s*FIXME:/g,
    severity: 'warning',
    message: '⚠️  发现FIXME标记，需要修复',
    suggestion: null
  }
]

// 统计信息
const stats = {
  totalFiles: 0,
  checkedFiles: 0,
  errorCount: 0,
  warningCount: 0,
  infoCount: 0,
  issuesByFile: {}
}

/**
 * 检查单个文件
 * @param {String} filePath - 文件路径
 * @returns {Array} 问题列表
 */
function checkFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8')
    const issues = []
    
    rules.forEach(rule => {
      const matches = content.match(rule.pattern)
      if (matches) {
        // 获取每个匹配的行号
        const lines = content.split('\n')
        const matchedLines = []
        
        lines.forEach((line, index) => {
          if (rule.pattern.test(line)) {
            matchedLines.push(index + 1)
          }
        })
        
        issues.push({
          rule: rule.name,
          severity: rule.severity,
          count: matches.length,
          lines: matchedLines,
          message: rule.message,
          suggestion: rule.suggestion
        })
        
        // 更新统计
        if (rule.severity === 'error') {
          stats.errorCount += matches.length
        } else if (rule.severity === 'warning') {
          stats.warningCount += matches.length
        } else {
          stats.infoCount += matches.length
        }
      }
    })
    
    return issues
  } catch (error) {
    console.error(`读取文件失败: ${filePath}`, error.message)
    return []
  }
}

/**
 * 扫描目录
 * @param {String} dir - 目录路径
 * @param {Array} excludeDirs - 排除的目录
 * @returns {Object} 检查结果
 */
function scanDirectory(dir, excludeDirs = ['node_modules', 'miniprogram_npm', '.git']) {
  const results = {}
  
  try {
    const files = fs.readdirSync(dir)
    
    files.forEach(file => {
      // 跳过排除的目录
      if (excludeDirs.includes(file)) {
        return
      }
      
      const filePath = path.join(dir, file)
      const stat = fs.statSync(filePath)
      
      if (stat.isDirectory()) {
        // 递归扫描子目录
        Object.assign(results, scanDirectory(filePath, excludeDirs))
      } else if (file.endsWith('.js')) {
        // 检查JS文件
        stats.totalFiles++
        const issues = checkFile(filePath)
        
        if (issues.length > 0) {
          stats.checkedFiles++
          results[filePath] = issues
          stats.issuesByFile[filePath] = issues.length
        }
      }
    })
  } catch (error) {
    console.error(`扫描目录失败: ${dir}`, error.message)
  }
  
  return results
}

/**
 * 格式化输出结果
 * @param {Object} results - 检查结果
 */
function formatOutput(results) {
  console.log('\n' + '='.repeat(80))
  console.log('📋 代码风格检查报告')
  console.log('='.repeat(80) + '\n')
  
  // 输出统计信息
  console.log('📊 统计信息:')
  console.log(`   总文件数: ${stats.totalFiles}`)
  console.log(`   检查文件数: ${stats.checkedFiles}`)
  console.log(`   ❌ 错误: ${stats.errorCount}`)
  console.log(`   ⚠️  警告: ${stats.warningCount}`)
  console.log(`   ℹ️  提示: ${stats.infoCount}`)
  console.log()
  
  if (Object.keys(results).length === 0) {
    console.log('✅ 未发现问题！代码风格良好。\n')
    return
  }
  
  // 按严重程度排序文件
  const sortedFiles = Object.keys(results).sort((a, b) => {
    const aErrors = results[a].filter(i => i.severity === 'error').length
    const bErrors = results[b].filter(i => i.severity === 'error').length
    return bErrors - aErrors
  })
  
  // 输出详细问题
  console.log('📄 问题详情:\n')
  
  sortedFiles.forEach((file, index) => {
    const relativePath = path.relative(process.cwd(), file)
    console.log(`${index + 1}. ${relativePath}`)
    console.log('   ' + '-'.repeat(76))
    
    results[file].forEach(issue => {
      console.log(`   ${issue.message}`)
      console.log(`   规则: ${issue.rule}`)
      console.log(`   出现次数: ${issue.count}`)
      console.log(`   行号: ${issue.lines.join(', ')}`)
      
      if (issue.suggestion) {
        console.log(`   建议:`)
        issue.suggestion.split('\n').forEach(line => {
          console.log(`      ${line}`)
        })
      }
      console.log()
    })
  })
  
  // 输出优先级建议
  console.log('='.repeat(80))
  console.log('🎯 修复优先级建议:\n')
  
  if (stats.errorCount > 0) {
    console.log('1. ❌ 优先修复错误级别问题（影响功能）')
  }
  if (stats.warningCount > 0) {
    console.log('2. ⚠️  其次修复警告级别问题（影响质量）')
  }
  if (stats.infoCount > 0) {
    console.log('3. ℹ️  最后处理提示级别问题（优化建议）')
  }
  
  console.log('\n' + '='.repeat(80) + '\n')
}

/**
 * 生成修复报告
 * @param {Object} results - 检查结果
 */
function generateReport(results) {
  const reportPath = path.join(__dirname, '../CODE_STYLE_CHECK_REPORT.md')
  
  let report = '# 代码风格检查报告\n\n'
  report += `**生成时间**: ${new Date().toLocaleString('zh-CN')}\n\n`
  report += '---\n\n'
  
  // 统计信息
  report += '## 📊 统计信息\n\n'
  report += `- 总文件数: ${stats.totalFiles}\n`
  report += `- 检查文件数: ${stats.checkedFiles}\n`
  report += `- ❌ 错误: ${stats.errorCount}\n`
  report += `- ⚠️  警告: ${stats.warningCount}\n`
  report += `- ℹ️  提示: ${stats.infoCount}\n\n`
  
  if (Object.keys(results).length === 0) {
    report += '✅ **未发现问题！代码风格良好。**\n'
  } else {
    // 问题详情
    report += '## 📄 问题详情\n\n'
    
    Object.keys(results).forEach((file, index) => {
      const relativePath = path.relative(process.cwd(), file)
      report += `### ${index + 1}. ${relativePath}\n\n`
      
      results[file].forEach(issue => {
        report += `**${issue.message}**\n\n`
        report += `- 规则: ${issue.rule}\n`
        report += `- 出现次数: ${issue.count}\n`
        report += `- 行号: ${issue.lines.join(', ')}\n`
        
        if (issue.suggestion) {
          report += `- 建议:\n\`\`\`javascript\n${issue.suggestion}\n\`\`\`\n`
        }
        report += '\n'
      })
    })
    
    // 修复优先级
    report += '## 🎯 修复优先级建议\n\n'
    
    if (stats.errorCount > 0) {
      report += '1. ❌ **优先修复错误级别问题**（影响功能）\n'
    }
    if (stats.warningCount > 0) {
      report += '2. ⚠️  **其次修复警告级别问题**（影响质量）\n'
    }
    if (stats.infoCount > 0) {
      report += '3. ℹ️  **最后处理提示级别问题**（优化建议）\n'
    }
  }
  
  report += '\n---\n\n'
  report += '**检查工具**: scripts/check-code-style.js\n'
  
  fs.writeFileSync(reportPath, report, 'utf-8')
  console.log(`📝 详细报告已保存到: ${reportPath}\n`)
}

/**
 * 主函数
 */
function main() {
  console.log('🔍 开始检查代码风格...\n')
  
  // 获取项目根目录
  const projectRoot = path.join(__dirname, '..')
  
  // 扫描目录
  const results = scanDirectory(projectRoot)
  
  // 输出结果
  formatOutput(results)
  
  // 生成报告
  generateReport(results)
  
  // 返回退出码
  if (stats.errorCount > 0) {
    process.exit(1) // 有错误时返回非0
  } else {
    process.exit(0) // 无错误时返回0
  }
}

// 执行检查
main()
