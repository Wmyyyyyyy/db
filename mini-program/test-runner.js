#!/usr/bin/env node

/**
 * 微信小程序测试运行器
 * 提供便捷的测试执行和报告功能
 */

const { spawn } = require('child_process')
const path = require('path')
const fs = require('fs')

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
}

function colorLog(color, message) {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

function printHeader(title) {
  console.log('\n' + '='.repeat(60))
  colorLog('cyan', `  ${title}`)
  console.log('='.repeat(60))
}

function printSection(title) {
  console.log('\n' + '-'.repeat(40))
  colorLog('yellow', `  ${title}`)
  console.log('-'.repeat(40))
}

// 检查测试文件
function checkTestFiles() {
  const testFiles = [
    'components/lazy-image/lazy-image.test.js',
    'components/base-card/base-card.test.js',
    'utils/navigation.test.js',
    'utils/data-formatter.test.js',
    'utils/image.test.js'
  ]
  
  const existingFiles = []
  const missingFiles = []
  
  testFiles.forEach(file => {
    const fullPath = path.join(__dirname, file)
    if (fs.existsSync(fullPath)) {
      existingFiles.push(file)
    } else {
      missingFiles.push(file)
    }
  })
  
  return { existingFiles, missingFiles }
}

// 运行测试
function runTests(testType = 'all') {
  return new Promise((resolve, reject) => {
    let command = 'npm'
    let args = []
    
    switch (testType) {
      case 'components':
        args = ['run', 'test:components']
        break
      case 'utils':
        args = ['run', 'test:utils']
        break
      case 'coverage':
        args = ['run', 'test:coverage']
        break
      case 'watch':
        args = ['run', 'test:watch']
        break
      default:
        args = ['test']
    }
    
    const testProcess = spawn(command, args, {
      stdio: 'inherit',
      shell: true,
      cwd: __dirname
    })
    
    testProcess.on('close', (code) => {
      if (code === 0) {
        resolve()
      } else {
        reject(new Error(`测试失败，退出码: ${code}`))
      }
    })
    
    testProcess.on('error', (error) => {
      reject(error)
    })
  })
}

// 生成测试报告
function generateReport() {
  const reportPath = path.join(__dirname, 'coverage', 'index.html')
  
  if (fs.existsSync(reportPath)) {
    colorLog('green', `✓ 测试覆盖率报告已生成: ${reportPath}`)
    return true
  }
  
  return false
}

// 主函数
async function main() {
  const args = process.argv.slice(2)
  const testType = args[0] || 'all'
  
  printHeader('微信小程序单元测试')
  
  // 检查测试文件
  printSection('检查测试文件')
  const { existingFiles, missingFiles } = checkTestFiles()
  
  if (existingFiles.length > 0) {
    colorLog('green', `✓ 找到 ${existingFiles.length} 个测试文件:`)
    existingFiles.forEach(file => {
      console.log(`  - ${file}`)
    })
  }
  
  if (missingFiles.length > 0) {
    colorLog('yellow', `⚠ 缺少 ${missingFiles.length} 个测试文件:`)
    missingFiles.forEach(file => {
      console.log(`  - ${file}`)
    })
  }
  
  if (existingFiles.length === 0) {
    colorLog('red', '✗ 没有找到测试文件')
    process.exit(1)
  }
  
  // 检查依赖
  printSection('检查测试依赖')
  const packageJsonPath = path.join(__dirname, 'package.json')
  
  if (!fs.existsSync(packageJsonPath)) {
    colorLog('red', '✗ 未找到 package.json 文件')
    colorLog('yellow', '请先运行: npm init 初始化项目')
    process.exit(1)
  }
  
  const nodeModulesPath = path.join(__dirname, 'node_modules')
  if (!fs.existsSync(nodeModulesPath)) {
    colorLog('yellow', '⚠ 未找到 node_modules 目录')
    colorLog('blue', '正在安装测试依赖...')
    
    try {
      await new Promise((resolve, reject) => {
        const installProcess = spawn('npm', ['install'], {
          stdio: 'inherit',
          shell: true,
          cwd: __dirname
        })
        
        installProcess.on('close', (code) => {
          if (code === 0) {
            resolve()
          } else {
            reject(new Error(`依赖安装失败，退出码: ${code}`))
          }
        })
      })
      
      colorLog('green', '✓ 测试依赖安装完成')
    } catch (error) {
      colorLog('red', `✗ 依赖安装失败: ${error.message}`)
      process.exit(1)
    }
  } else {
    colorLog('green', '✓ 测试依赖已安装')
  }
  
  // 运行测试
  printSection(`运行测试 (${testType})`)
  
  try {
    await runTests(testType)
    colorLog('green', '✓ 所有测试通过')
    
    // 生成报告
    if (testType === 'coverage') {
      printSection('生成测试报告')
      if (generateReport()) {
        colorLog('blue', '可以在浏览器中打开报告查看详细信息')
      }
    }
    
  } catch (error) {
    colorLog('red', `✗ 测试失败: ${error.message}`)
    process.exit(1)
  }
  
  printHeader('测试完成')
}

// 错误处理
process.on('uncaughtException', (error) => {
  colorLog('red', `✗ 未捕获的异常: ${error.message}`)
  process.exit(1)
})

process.on('unhandledRejection', (reason, promise) => {
  colorLog('red', `✗ 未处理的Promise拒绝: ${reason}`)
  process.exit(1)
})

// 运行主函数
if (require.main === module) {
  main().catch(error => {
    colorLog('red', `✗ 执行失败: ${error.message}`)
    process.exit(1)
  })
}

module.exports = {
  runTests,
  checkTestFiles,
  generateReport
}