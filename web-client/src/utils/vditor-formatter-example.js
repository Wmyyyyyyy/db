/**
 * Vditor 格式化引擎使用示例
 * 
 * 演示如何使用性能优化和错误处理功能
 */

import { 
  AutoFormatEngine, 
  safeFormat, 
  checkBrowserCompatibility,
  setupUnloadProtection
} from './vditor-formatter'

/**
 * 示例 1: 基础使用（小文档）
 */
export async function example1_BasicUsage() {
  console.log('=== 示例 1: 基础使用 ===')
  
  const markdown = `
# 我的博客标题

这是第一段内容。

这是第二段内容。

![示例图片](https://example.com/image.jpg)

\`\`\`javascript
console.log('Hello World')
\`\`\`
  `.trim()
  
  const formatter = new AutoFormatEngine('default', {
    enableLogging: true
  })
  
  const formatted = await formatter.format(markdown)
  
  console.log('原始内容长度:', markdown.length)
  console.log('格式化后长度:', formatted.length)
  console.log('处理时间:', formatter.performanceData.duration.toFixed(2), 'ms')
  
  return formatted
}

/**
 * 示例 2: 大文档分块处理
 */
export async function example2_LargeDocument() {
  console.log('\n=== 示例 2: 大文档分块处理 ===')
  
  // 生成一个大文档（超过 5000 字符）
  const largeMarkdown = '# 大文档标题\n\n' + 
    Array(500).fill('这是一段测试内容，用于演示大文档的分块处理功能。\n\n').join('')
  
  console.log('文档大小:', largeMarkdown.length, '字符')
  
  const formatter = new AutoFormatEngine('default', {
    chunkSize: 2000, // 每块 2000 字符
    enableLogging: true,
    progressCallback: ({ progress, chunkCount }) => {
      console.log(`进度: ${progress}% (共 ${chunkCount} 块)`)
    }
  })
  
  const formatted = await formatter.format(largeMarkdown)
  
  console.log('分块数量:', formatter.performanceData.chunkCount)
  console.log('处理时间:', formatter.performanceData.duration.toFixed(2), 'ms')
  
  return formatted
}

/**
 * 示例 3: 使用安全格式化（带错误处理）
 */
export async function example3_SafeFormat() {
  console.log('\n=== 示例 3: 安全格式化 ===')
  
  const markdown = `
# 测试标题

测试内容。

![图片](url)
  `.trim()
  
  const result = await safeFormat(markdown, {
    enableLogging: true,
    progressCallback: ({ progress }) => {
      console.log(`进度: ${progress}%`)
    }
  })
  
  if (result.success) {
    console.log('✅ 格式化成功')
    console.log('统计信息:', result.stats)
    console.log('性能数据:', result.performanceData)
  } else {
    console.log('❌ 格式化失败:', result.error.message)
    console.log('已回滚到原始内容')
  }
  
  return result
}

/**
 * 示例 4: 内容丢失检测
 */
export async function example4_ContentLossDetection() {
  console.log('\n=== 示例 4: 内容丢失检测 ===')
  
  const formatter = new AutoFormatEngine('default')
  
  const original = 'A'.repeat(1000)
  const formatted = 'A'.repeat(800) // 模拟丢失 20%
  
  const detection = formatter.detectContentLoss(original, formatted)
  
  console.log('原始长度:', detection.originalLength)
  console.log('格式化后长度:', detection.formattedLength)
  console.log('丢失百分比:', detection.lossPercentage.toFixed(2), '%')
  console.log('是否有丢失:', detection.hasLoss ? '是' : '否')
  
  return detection
}

/**
 * 示例 5: 浏览器兼容性检查
 */
export function example5_BrowserCompatibility() {
  console.log('\n=== 示例 5: 浏览器兼容性检查 ===')
  
  const compatibility = checkBrowserCompatibility()
  
  console.log('是否支持:', compatibility.isSupported ? '是' : '否')
  console.log('特性支持:')
  Object.entries(compatibility.features).forEach(([feature, supported]) => {
    console.log(`  - ${feature}:`, supported ? '✓' : '✗')
  })
  
  if (compatibility.warnings.length > 0) {
    console.log('警告:')
    compatibility.warnings.forEach(warning => {
      console.log(`  ⚠️  ${warning}`)
    })
  }
  
  return compatibility
}

/**
 * 示例 6: 页面关闭保护
 */
export function example6_UnloadProtection() {
  console.log('\n=== 示例 6: 页面关闭保护 ===')
  
  // 开始格式化时启用保护
  console.log('启用页面关闭保护...')
  setupUnloadProtection(true)
  
  // 模拟格式化过程
  setTimeout(() => {
    console.log('格式化完成，移除页面关闭保护...')
    setupUnloadProtection(false)
  }, 3000)
  
  console.log('尝试关闭页面将会看到提示')
}

/**
 * 示例 7: 实时进度更新（模拟 UI 集成）
 */
export async function example7_ProgressUI() {
  console.log('\n=== 示例 7: 实时进度更新 ===')
  
  const largeMarkdown = '# 标题\n\n' + 
    Array(300).fill('段落内容。\n\n').join('')
  
  // 模拟进度条 UI
  const progressBar = {
    value: 0,
    update(progress) {
      this.value = progress
      const bar = '█'.repeat(Math.floor(progress / 5)) + '░'.repeat(20 - Math.floor(progress / 5))
      console.log(`[${bar}] ${progress}%`)
    }
  }
  
  const formatter = new AutoFormatEngine('default', {
    chunkSize: 1000,
    progressCallback: ({ progress }) => {
      progressBar.update(progress)
    }
  })
  
  const formatted = await formatter.format(largeMarkdown)
  
  console.log('✅ 格式化完成')
  
  return formatted
}

/**
 * 示例 8: 错误恢复
 */
export async function example8_ErrorRecovery() {
  console.log('\n=== 示例 8: 错误恢复 ===')
  
  // 测试各种错误情况
  const testCases = [
    { name: 'null 输入', input: null },
    { name: 'undefined 输入', input: undefined },
    { name: '空字符串', input: '' },
    { name: '正常输入', input: '# 标题\n\n内容' }
  ]
  
  for (const testCase of testCases) {
    console.log(`\n测试: ${testCase.name}`)
    const result = await safeFormat(testCase.input)
    
    if (result.success) {
      console.log('  ✅ 成功')
    } else {
      console.log('  ❌ 失败:', result.error.message)
      console.log('  🔄 已回滚:', result.rollback ? '是' : '否')
    }
  }
}

/**
 * 运行所有示例
 */
export async function runAllExamples() {
  console.log('🚀 开始运行所有示例...\n')
  
  try {
    await example1_BasicUsage()
    await example2_LargeDocument()
    await example3_SafeFormat()
    await example4_ContentLossDetection()
    example5_BrowserCompatibility()
    example6_UnloadProtection()
    await example7_ProgressUI()
    await example8_ErrorRecovery()
    
    console.log('\n✅ 所有示例运行完成')
  } catch (error) {
    console.error('\n❌ 示例运行失败:', error)
  }
}

// 如果直接运行此文件
if (import.meta.url === `file://${process.argv[1]}`) {
  runAllExamples()
}
