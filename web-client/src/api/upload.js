import request from '@/utils/request'
import { compressImage } from '@/utils/imageCompress'

/**
 * 验证图片文件
 * @param {File} file - 文件对象
 * @param {Object} options - 验证选项
 * @returns {Object} - 验证结果 {valid: boolean, error: string}
 */
function validateImageFile(file, options = {}) {
  const {
    maxSize = 20 * 1024 * 1024,  // 默认20MB
    allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
  } = options

  // 检查文件类型
  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `不支持的文件类型：${file.type}。支持的类型：JPG, PNG, GIF, WebP`
    }
  }

  // 检查文件大小
  if (file.size > maxSize) {
    return {
      valid: false,
      error: `文件大小超过限制（最大${(maxSize / 1024 / 1024).toFixed(0)}MB）`
    }
  }

  // 检查文件名
  if (!file.name || file.name.length > 255) {
    return {
      valid: false,
      error: '文件名无效'
    }
  }

  return { valid: true }
}

/**
 * 上传单张图片（带前端压缩）
 * @param {File} file - 文件对象
 * @param {Object} options - 上传选项
 * @returns {Promise} - 返回上传结果
 */
export async function uploadImage(file, options = {}) {
  const {
    compress = true,      // 是否压缩
    maxWidth = 2000,      // 最大宽度
    maxHeight = 2000,     // 最大高度
    quality = 0.8,        // 压缩质量
    type = 'general',     // 图片类型：general, avatar, cover
    generateSizes = false // 是否生成多尺寸（动态发布不需要）
  } = options

  try {
    // 验证文件
    const validation = validateImageFile(file, options)
    if (!validation.valid) {
      throw new Error(validation.error)
    }

    let fileToUpload = file

    // 如果需要压缩且文件大于1MB
    if (compress && file.size > 1024 * 1024) {
      console.log(`压缩图片: ${file.name}, 原始大小: ${(file.size / 1024 / 1024).toFixed(2)}MB`)
      
      fileToUpload = await compressImage(file, {
        maxWidth,
        maxHeight,
        quality,
        mimeType: 'image/jpeg'
      })
      
      console.log(`压缩完成: 压缩后大小: ${(fileToUpload.size / 1024 / 1024).toFixed(2)}MB, 压缩率: ${((1 - fileToUpload.size / file.size) * 100).toFixed(2)}%`)
    }

    const formData = new FormData()
    formData.append('image', fileToUpload)
    formData.append('type', type)
    formData.append('generate_sizes', generateSizes ? 'true' : 'false')

    return await request({
      url: '/images/upload/',
      method: 'post',
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  } catch (error) {
    console.error('上传图片失败:', error)
    throw error
  }
}

/**
 * 批量上传多张图片（并发上传 + 前端压缩 + 重试机制）
 * @param {Array<File>} files - 文件数组
 * @param {Object} options - 上传选项
 * @param {Function} onProgress - 进度回调
 * @returns {Promise} - 返回上传结果
 */
export async function uploadImages(files, options = {}, onProgress = null) {
  const {
    compress = true,
    maxWidth = 2000,
    maxHeight = 2000,
    quality = 0.8,
    maxConcurrent = 3,  // 最大并发数
    maxRetries = 2      // 最大重试次数
  } = options

  const results = {
    urls: [],
    errors: [],
    details: []
  }

  // 分批并发上传
  const batches = []
  for (let i = 0; i < files.length; i += maxConcurrent) {
    batches.push(files.slice(i, i + maxConcurrent))
  }

  let completedCount = 0

  for (const batch of batches) {
    const batchPromises = batch.map(async (file, index) => {
      let lastError = null
      
      // 重试逻辑
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          const response = await uploadImage(file, {
            compress,
            maxWidth,
            maxHeight,
            quality
          })

          completedCount++
          if (onProgress) {
            onProgress({
              completed: completedCount,
              total: files.length,
              percentage: Math.round((completedCount / files.length) * 100)
            })
          }

          if (response && response.code === 200 && response.data) {
            // 优先使用compressed_image，如果没有则使用original_image
            const imageUrl = response.data.compressed_image || 
                            response.data.original_image ||
                            response.data.url  // 兼容简单格式
            
            if (imageUrl) {
              results.urls.push(imageUrl)
              results.details.push({
                success: true,
                url: imageUrl,
                originalName: file.name,
                size: response.data.compressed_size || response.data.original_size || file.size,
                attempts: attempt + 1
              })
              return  // 成功，退出重试循环
            }
          }
          
          // 如果没有URL，抛出错误进入重试
          throw new Error(response?.message || '无法获取图片URL')
          
        } catch (error) {
          lastError = error
          
          // 如果不是最后一次尝试，等待后重试
          if (attempt < maxRetries) {
            console.log(`图片 ${file.name} 上传失败，${1000}ms 后进行第 ${attempt + 1} 次重试...`)
            await new Promise(resolve => setTimeout(resolve, 1000))
          }
        }
      }
      
      // 所有重试都失败
      completedCount++
      if (onProgress) {
        onProgress({
          completed: completedCount,
          total: files.length,
          percentage: Math.round((completedCount / files.length) * 100)
        })
      }

      // 提取详细错误信息
      const errorMsg = lastError?.response?.data?.message || 
                      lastError?.message || 
                      `图片${completedCount}上传失败`
      
      results.errors.push(errorMsg)
      results.details.push({
        success: false,
        originalName: file.name,
        error: errorMsg,
        attempts: maxRetries + 1
      })
    })

    await Promise.all(batchPromises)
  }

  return {
    code: 200,
    message: 'success',
    data: results
  }
}

/**
 * 上传头像
 */
export function uploadAvatar(file) {
  const formData = new FormData()
  formData.append('image', file)

  return request({
    url: '/images/upload/',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
}

// 导出 uploadApi 对象（用于 BlogEditor 等组件）
export const uploadApi = {
  uploadImage,
  uploadImages,
  uploadAvatar,
}

export default {
  uploadImage,
  uploadImages,
  uploadAvatar,
}
