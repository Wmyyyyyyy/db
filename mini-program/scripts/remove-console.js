const fs = require('fs')
const path = require('path')

const projectRoot = path.join(__dirname, '..')

function removeConsoleLogs(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8')
  
  const patterns = [
    {
      pattern: /^\s*console\.log\(.*\);?\s*$/gm,
      description: 'console.log'
    },
    {
      pattern: /^\s*console\.info\(.*\);?\s*$/gm,
      description: 'console.info'
    },
    {
      pattern: /^\s*console\.debug\(.*\);?\s*$/gm,
      description: 'console.debug'
    },
    {
      pattern: /^\s*console\.warn\(.*\);?\s*$/gm,
      description: 'console.warn'
    },
    {
      pattern: /^\s*console\.error\(.*\);?\s*$/gm,
      description: 'console.error'
    }
  ]
  
  let newContent = content
  let removedCount = 0
  
  patterns.forEach(({ pattern, description }) => {
    const matches = content.match(pattern)
    if (matches) {
      removedCount += matches.length
    }
    newContent = newContent.replace(pattern, '')
  })
  
  if (newContent !== content) {
    fs.writeFileSync(filePath, newContent, 'utf-8')
    console.log(`已清理 ${filePath} (移除 ${removedCount} 个console调用)`)
    return removedCount
  }
  
  return 0
}

function traverseDirectory(dir, callback) {
  const files = fs.readdirSync(dir)
  
  files.forEach(file => {
    const filePath = path.join(dir, file)
    const stat = fs.statSync(filePath)
    
    if (stat.isDirectory()) {
      traverseDirectory(filePath, callback)
    } else if (file.endsWith('.js')) {
      callback(filePath)
    }
  })
}

console.log('开始清理console日志...')
console.log('项目根目录:', projectRoot)

let totalRemoved = 0

traverseDirectory(projectRoot, (filePath) => {
  totalRemoved += removeConsoleLogs(filePath)
})

console.log(`\n清理完成！共移除 ${totalRemoved} 个console调用`)