/**
 * 图片压缩工具
 * 在前端先压缩大图片，然后再上传到后端
 */

/**
 * 压缩图片
 * @param {File} file - 原始图片文件
 * @param {Object} options - 压缩选项
 * @returns {Promise<File>} - 压缩后的图片文件
 */
export async function compressImage(file, options = {}) {
  const {
    maxWidth = 2000,        // 最大宽度
    maxHeight = 2000,       // 最大高度
    quality = 0.8,          // 压缩质量 0-1
    mimeType = 'image/jpeg' // 输出格式
  } = options

  return new Promise((resolve, reject) => {
    // 创建图片对象
    const img = new Image()
    const reader = new FileReader()

    reader.onload = (e) => {
      img.src = e.target.result
    }

    reader.onerror = reject

    img.onload = () => {
      try {
        // 计算压缩后的尺寸
        let { width, height } = img
        
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height)
          width = Math.floor(width * ratio)
          height = Math.floor(height * ratio)
        }

        // 创建canvas
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height

        const ctx = canvas.getContext('2d')
        
        // 绘制图片
        ctx.drawImage(img, 0, 0, width, height)

        // 转换为Blob
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('图片压缩失败'))
              return
            }

            // 创建新的File对象
            const compressedFile = new File(
              [blob],
              file.name.replace(/\.\w+$/, '.jpg'), // 统一使用.jpg扩展名
              {
                type: mimeType,
                lastModified: Date.now()
              }
            )

            resolve(compressedFile)
          },
          mimeType,
          quality
        )
      } catch (error) {
        reject(error)
      }
    }

    img.onerror = () => {
      reject(new Error('图片加载失败'))
    }

    // 读取文件
    reader.readAsDataURL(file)
  })
}

/**
 * 批量压缩图片
 * @param {Array<File>} files - 图片文件数组
 * @param {Object} options - 压缩选项
 * @returns {Promise<Array>} - 压缩结果数组
 */
export async function compressImages(files, options = {}) {
  const results = []

  for (const file of files) {
    try {
      // 检查文件类型
      if (!file.type.startsWith('image/')) {
        results.push({
          success: false,
          file: file,
          error: '不是图片文件'
        })
        continue
      }

      // 检查文件大小（超过1MB才压缩）
      const needCompress = file.size > 1024 * 1024

      if (needCompress) {
        const compressedFile = await compressImage(file, options)
        results.push({
          success: true,
          original: file,
          compressed: compressedFile,
          originalSize: file.size,
          compressedSize: compressedFile.size,
          ratio: ((1 - compressedFile.size / file.size) * 100).toFixed(2)
        })
      } else {
        // 小文件不压缩
        results.push({
          success: true,
          original: file,
          compressed: file,
          originalSize: file.size,
          compressedSize: file.size,
          ratio: 0
        })
      }
    } catch (error) {
      results.push({
        success: false,
        file: file,
        error: error.message
      })
    }
  }

  return results
}

/**
 * 获取图片尺寸
 * @param {File} file - 图片文件
 * @returns {Promise<Object>} - 图片尺寸 {width, height}
 */
export function getImageDimensions(file) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const reader = new FileReader()

    reader.onload = (e) => {
      img.src = e.target.result
    }

    reader.onerror = reject

    img.onload = () => {
      resolve({
        width: img.width,
        height: img.height
      })
    }

    img.onerror = () => {
      reject(new Error('无法读取图片尺寸'))
    }

    reader.readAsDataURL(file)
  })
}

/**
 * 格式化文件大小
 * @param {number} bytes - 字节数
 * @returns {string} - 格式化后的大小
 */
export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
}
