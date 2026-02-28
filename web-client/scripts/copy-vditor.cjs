const fs = require('fs')
const path = require('path')

const sourceDir = path.resolve(__dirname, '../node_modules/vditor/dist')
const targetDir = path.resolve(__dirname, '../public/vditor/dist')

function copyDir(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true })
  }

  const entries = fs.readdirSync(src, { withFileTypes: true })

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name)
    const destPath = path.join(dest, entry.name)

    if (entry.isDirectory()) {
      copyDir(srcPath, destPath)
    } else {
      fs.copyFileSync(srcPath, destPath)
    }
  }
}

function countFiles(dir) {
  let count = 0
  const entries = fs.readdirSync(dir, { withFileTypes: true })

  for (const entry of entries) {
    if (entry.isDirectory()) {
      count += countFiles(path.join(dir, entry.name))
    } else {
      count++
    }
  }

  return count
}

function main() {
  console.log('[Vditor] Copying vditor assets to public/vditor/dist...')

  if (!fs.existsSync(sourceDir)) {
    console.error('[Vditor] Source directory not found:', sourceDir)
    console.error('[Vditor] Please run "npm install" first')
    process.exit(1)
  }

  if (fs.existsSync(targetDir)) {
    console.log('[Vditor] Removing existing public/vditor/dist...')
    fs.rmSync(targetDir, { recursive: true, force: true })
  }

  copyDir(sourceDir, targetDir)

  const fileCount = countFiles(targetDir)
  console.log(`[Vditor] Copied ${fileCount} files to public/vditor/dist`)
}

main()
