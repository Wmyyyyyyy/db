const fs = require('fs')
const path = require('path')

const projectRoot = path.join(__dirname, '..')
const testsDir = path.join(projectRoot, 'tests', 'pages')
const pagesDir = path.join(projectRoot, 'pages')

const testPages = ['test-events', 'test-debug', 'test-search', 'test-image']

function moveDirectory(src, dest) {
  if (!fs.existsSync(src)) {
    console.log(`源目录不存在: ${src}`)
    return false
  }

  if (fs.existsSync(dest)) {
    console.log(`目标目录已存在，先删除: ${dest}`)
    fs.rmSync(dest, { recursive: true, force: true })
  }

  fs.renameSync(src, dest)
  console.log(`已移动: ${src} -> ${dest}`)
  return true
}

console.log('开始移动测试页面...')

let movedCount = 0
testPages.forEach(pageName => {
  const src = path.join(pagesDir, pageName)
  const dest = path.join(testsDir, pageName)
  
  if (moveDirectory(src, dest)) {
    movedCount++
  }
})

console.log(`\n完成！共移动 ${movedCount} 个测试页面`)