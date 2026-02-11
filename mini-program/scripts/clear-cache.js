const fs = require('fs')
const path = require('path')

const projectRoot = path.join(__dirname, '..')

console.log('检查并清理可能的缓存文件...')

const cacheFiles = [
  '.DS_Store',
  'Thumbs.db',
  'desktop.ini'
]

cacheFiles.forEach(file => {
  const filePath = path.join(projectRoot, file)
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath)
      console.log(`✓ 已删除: ${file}`)
    } catch (error) {
      console.log(`✗ 删除失败: ${file} - ${error.message}`)
    }
  } else {
    console.log(`- 不存在: ${file}`)
  }
})

console.log('\n缓存文件清理完成！')
console.log('请关闭微信开发者工具，然后重新打开项目。')