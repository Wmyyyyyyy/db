/**
 * 图片压缩工具
 * 在前端先压缩大图片，然后再上传到后端
 */

/**
 * 读取图片 EXIF 方向信息
 * @param {File} file - 图片文件
 * @returns {Promise<number>} - EXIF 方向值 (1-8)
 */
function readOrientationTag(view, tiffOffset, little) {
  const length = view.byteLength
  const tags = view.getUint16(tiffOffset + 2, little)
  let offset = tiffOffset + 4

  for (let i = 0; i < tags; i++) {
    if (offset + 12 > length) break
    if (view.getUint16(offset, little) === 0x0112) {
      return view.getUint16(offset + 8, little)
    }
    offset += 12
  }
  return 1
}

function parseExifOrientation(view) {
  if (view.getUint16(0, false) !== 0xffd8) return 1

  const length = view.byteLength
  let offset = 2
  while (offset < length) {
    if (offset + 2 > length) return 1
    const marker = view.getUint16(offset, false)
    offset += 2

    if (marker === 0xffe1) {
      if (offset + 8 > length) return 1
      if (view.getUint32(offset + 2, false) !== 0x45786966) return 1

      const tiffOffset = offset + 8
      if (tiffOffset + 8 > length) return 1
      const little = view.getUint16(tiffOffset, false) === 0x4949
      return readOrientationTag(view, tiffOffset, little)
    }

    if ((marker & 0xff00) !== 0xff00) return 1
    if (offset + 2 > length) return 1
    offset += view.getUint16(offset, false)
  }

  return 1
}

function getExifOrientation(file) {
  return new Promise(resolve => {
    const reader = new FileReader()
    reader.onload = event => {
      try {
        // 确保 ArrayBuffer 是有效的，防止 DataCloneError 或其他问题
        const buffer = event.target.result;
        if (!(buffer instanceof ArrayBuffer)) {
          resolve(1);
          return;
        }
        
        const view = new DataView(buffer);
        resolve(parseExifOrientation(view))
      } catch {
        resolve(1)
      }
    }
    reader.onerror = () => resolve(1)
    reader.readAsArrayBuffer(file.slice(0, 65536))
  })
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
        height: img.height,
      })
    }

    img.onerror = () => {
      reject(new Error('无法读取图片尺寸'))
    }

    reader.readAsDataURL(file)
  })
}

/**
 * 验证图片尺寸
 * @param {File} file - 图片文件
 * @param {Object} options - 验证选项
 * @returns {Promise<Object>} - 验证结果 {valid: boolean, error: string, width, height}
 */
export async function validateImageDimensions(file, options = {}) {
  const {
    minWidth = 50,
    minHeight = 50,
    maxWidth = 10000,
    maxHeight = 10000,
  } = options

  try {
    const { width, height } = await getImageDimensions(file)
    
    if (width < minWidth || height < minHeight) {
      return {
        valid: false,
        error: `图片尺寸过小，最小要求 ${minWidth}×${minHeight} 像素`,
        width,
        height,
      }
    }
    
    if (width > maxWidth || height > maxHeight) {
      return {
        valid: false,
        error: `图片尺寸过大，最大允许 ${maxWidth}×${maxHeight} 像素`,
        width,
        height,
      }
    }
    
    return { valid: true, width, height }
  } catch (error) {
    return {
      valid: false,
      error: error.message || '无法读取图片尺寸',
    }
  }
}

/**
 * 压缩图片
 * @param {File} file - 原始图片文件
 * @param {Object} options - 压缩选项
 * @returns {Promise<File>} - 压缩后的图片文件
 */
export async function compressImage(file, options = {}) {
  const {
    maxWidth = 2000,
    maxHeight = 2000,
    quality = 0.8,
    mimeType = 'image/jpeg',
    fixOrientation = true,
  } = options

  let orientation = 1
  if (fixOrientation) {
    orientation = await getExifOrientation(file)
  }

  return new Promise((resolve, reject) => {
    const img = new Image()
    const reader = new FileReader()

    reader.onload = (e) => {
      img.src = e.target.result
    }

    reader.onerror = reject

    img.onload = () => {
      try {
        let { width, height } = img
        
        const isRotated = orientation >= 5 && orientation <= 8
        let naturalWidth = isRotated ? height : width
        let naturalHeight = isRotated ? width : height
        
        if (naturalWidth > maxWidth || naturalHeight > maxHeight) {
          const ratio = Math.min(maxWidth / naturalWidth, maxHeight / naturalHeight)
          naturalWidth = Math.floor(naturalWidth * ratio)
          naturalHeight = Math.floor(naturalHeight * ratio)
        }

        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        
        canvas.width = naturalWidth
        canvas.height = naturalHeight

        if (fixOrientation && orientation !== 1) {
          switch (orientation) {
          case 2:
            ctx.transform(-1, 0, 0, 1, naturalWidth, 0)
            break
          case 3:
            ctx.transform(-1, 0, 0, -1, naturalWidth, naturalHeight)
            break
          case 4:
            ctx.transform(1, 0, 0, -1, 0, naturalHeight)
            break
          case 5:
            ctx.transform(0, 1, 1, 0, 0, 0)
            break
          case 6:
            ctx.transform(0, 1, -1, 0, naturalHeight, 0)
            break
          case 7:
            ctx.transform(0, -1, -1, 0, naturalHeight, naturalWidth)
            break
          case 8:
            ctx.transform(0, -1, 1, 0, 0, naturalWidth)
            break
          }
        }
        
        ctx.drawImage(img, 0, 0, naturalWidth, naturalHeight)

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('图片压缩失败'))
              return
            }

            const compressedFile = new File(
              [blob],
              file.name.replace(/\.\w+$/, '.jpg'),
              {
                type: mimeType,
                lastModified: Date.now(),
              },
            )

            resolve(compressedFile)
          },
          mimeType,
          quality,
        )
      } catch (error) {
        reject(error)
      }
    }

    img.onerror = () => {
      reject(new Error('图片加载失败'))
    }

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
      if (!file.type.startsWith('image/')) {
        results.push({
          success: false,
          file: file,
          error: '不是图片文件',
        })
        continue
      }

      const needCompress = file.size > 1024 * 1024

      if (needCompress) {
        const compressedFile = await compressImage(file, options)
        results.push({
          success: true,
          original: file,
          compressed: compressedFile,
          originalSize: file.size,
          compressedSize: compressedFile.size,
          ratio: ((1 - compressedFile.size / file.size) * 100).toFixed(2),
        })
      } else {
        results.push({
          success: true,
          original: file,
          compressed: file,
          originalSize: file.size,
          compressedSize: file.size,
          ratio: 0,
        })
      }
    } catch (error) {
      results.push({
        success: false,
        file: file,
        error: error.message,
      })
    }
  }

  return results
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
