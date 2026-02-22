import request from '@/utils/request'
import { compressImage, validateImageDimensions } from '@/utils/imageCompress'

const UPLOAD_REQUEST_TIMEOUT = 60000

/**
 * 错误类型枚举
 */
export const UploadErrorType = {
  NETWORK: 'NETWORK',
  SERVER: 'SERVER',
  VALIDATION: 'VALIDATION',
  SIZE: 'SIZE',
  DIMENSION: 'DIMENSION',
  TYPE: 'TYPE',
  TIMEOUT: 'TIMEOUT',
  CANCELLED: 'CANCELLED',
  UNKNOWN: 'UNKNOWN',
}

/**
 * 上传错误类
 */
export class UploadError extends Error {
  constructor(type, message, originalError = null) {
    super(message)
    this.name = 'UploadError'
    this.type = type
    this.originalError = originalError
  }
}

/**
 * 验证图片文件
 * @param {File} file - 文件对象
 * @param {Object} options - 验证选项
 * @returns {Object} - 验证结果 {valid: boolean, error: string, errorType: string}
 */
function validateImageFile(file, options = {}) {
  const {
    maxSize = 20 * 1024 * 1024,
    allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
  } = options

  if (!file) {
    return {
      valid: false,
      error: '文件不存在',
      errorType: UploadErrorType.VALIDATION,
    }
  }

  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `不支持的文件类型：${file.type}。支持的类型：JPG, PNG, GIF, WebP`,
      errorType: UploadErrorType.TYPE,
    }
  }

  if (file.size > maxSize) {
    return {
      valid: false,
      error: `文件大小超过限制（最大${(maxSize / 1024 / 1024).toFixed(0)}MB）`,
      errorType: UploadErrorType.SIZE,
    }
  }

  if (!file.name || file.name.length > 255) {
    return {
      valid: false,
      error: '文件名无效',
      errorType: UploadErrorType.VALIDATION,
    }
  }

  return { valid: true }
}

/**
 * 解析服务器错误
 * @param {Error} error - 原始错误
 * @returns {UploadError} - 上传错误
 */
function parseServerError(error) {
  if (!error.response) {
    if (error.code === 'ECONNABORTED') {
      return new UploadError(UploadErrorType.TIMEOUT, '上传超时，请检查网络连接', error)
    }
    if (error.message?.includes('cancel')) {
      return new UploadError(UploadErrorType.CANCELLED, '上传已取消', error)
    }
    return new UploadError(UploadErrorType.NETWORK, '网络连接失败，请检查网络设置', error)
  }

  const { status, data } = error.response
  const serverMessage = data?.message || data?.error || ''

  switch (status) {
  case 400:
    return new UploadError(UploadErrorType.VALIDATION, serverMessage || '请求参数错误', error)
  case 401:
    return new UploadError(UploadErrorType.SERVER, '请先登录', error)
  case 403:
    return new UploadError(UploadErrorType.SERVER, '没有上传权限', error)
  case 413:
    return new UploadError(UploadErrorType.SIZE, '文件大小超过服务器限制', error)
  case 429:
    return new UploadError(UploadErrorType.SERVER, '上传请求过于频繁，请稍后再试', error)
  case 500:
  case 502:
  case 503:
    return new UploadError(UploadErrorType.SERVER, '服务器繁忙，请稍后再试', error)
  default:
    return new UploadError(UploadErrorType.SERVER, serverMessage || `服务器错误 (${status})`, error)
  }
}

/**
 * 上传单张图片（带前端压缩、进度回调、取消支持）
 * @param {File} file - 文件对象
 * @param {Object} options - 上传选项
 * @param {AbortSignal} signal - 取消信号
 * @returns {Promise} - 返回上传结果
 */
export async function uploadImage(file, options = {}, signal = null) {
  const {
    compress = true,
    maxWidth = 2000,
    maxHeight = 2000,
    quality = 0.8,
    type = 'general',
    generateSizes = false,
    onProgress = null,
    validateDimensions = true,
    minDimensionWidth = 50,
    minDimensionHeight = 50,
    maxDimensionWidth = 10000,
    maxDimensionHeight = 10000,
  } = options

  const validation = validateImageFile(file, options)
  if (!validation.valid) {
    throw new UploadError(validation.errorType, validation.error)
  }

  if (validateDimensions) {
    const dimensionValidation = await validateImageDimensions(file, {
      minWidth: minDimensionWidth,
      minHeight: minDimensionHeight,
      maxWidth: maxDimensionWidth,
      maxHeight: maxDimensionHeight,
    })
    if (!dimensionValidation.valid) {
      throw new UploadError(UploadErrorType.DIMENSION, dimensionValidation.error)
    }
  }

  let fileToUpload = file

  if (compress && file.size > 1024 * 1024) {
    console.log(`压缩图片: ${file.name}, 原始大小: ${(file.size / 1024 / 1024).toFixed(2)}MB`)
    
    try {
      fileToUpload = await compressImage(file, {
        maxWidth,
        maxHeight,
        quality,
        mimeType: 'image/jpeg',
        fixOrientation: true,
      })
      
      console.log(`压缩完成: 压缩后大小: ${(fileToUpload.size / 1024 / 1024).toFixed(2)}MB, 压缩率: ${((1 - fileToUpload.size / file.size) * 100).toFixed(2)}%`)
    } catch (compressError) {
      console.warn('图片压缩失败，使用原图上传:', compressError.message)
    }
  }

  const formData = new FormData()
  formData.append('image', fileToUpload)
  formData.append('type', type)
  formData.append('generate_sizes', generateSizes ? 'true' : 'false')

  try {
    const config = {
      url: '/images/upload/',
      method: 'post',
      data: formData,
      timeout: UPLOAD_REQUEST_TIMEOUT,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }

    if (onProgress) {
      config.onUploadProgress = (progressEvent) => {
        const total = progressEvent.total || fileToUpload.size
        if (total > 0) {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / total)
          onProgress({
            loaded: progressEvent.loaded,
            total: total,
            percentage: Math.min(percentCompleted, 99),
          })
        }
      }
    }

    if (signal) {
      config.signal = signal
    }

    return await request(config)
  } catch (error) {
    throw parseServerError(error)
  }
}

/**
 * 批量上传多张图片（并发上传 + 前端压缩 + 重试机制 + 进度回调）
 * @param {Array<File>} files - 文件数组
 * @param {Object} options - 上传选项
 * @param {Function} onProgress - 进度回调
 * @param {Function} onFileProgress - 单文件进度回调
 * @param {AbortSignal} signal - 取消信号
 * @returns {Promise} - 返回上传结果
 */
export async function uploadImages(files, options = {}, onProgress = null, onFileProgress = null, signal = null) {
  const {
    compress = true,
    maxWidth = 2000,
    maxHeight = 2000,
    quality = 0.8,
    maxConcurrent = 3,
    maxRetries = 2,
  } = options

  const results = {
    urls: [],
    errors: [],
    details: [],
  }

  const batches = []
  for (let i = 0; i < files.length; i += maxConcurrent) {
    batches.push(files.slice(i, i + maxConcurrent))
  }

  let completedCount = 0

  for (const batch of batches) {
    if (signal?.aborted) {
      throw new UploadError(UploadErrorType.CANCELLED, '上传已取消')
    }

    const batchPromises = batch.map(async (file) => {
      let lastError = null
      
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        if (signal?.aborted) {
          throw new UploadError(UploadErrorType.CANCELLED, '上传已取消')
        }

        try {
          const response = await uploadImage(file, {
            compress,
            maxWidth,
            maxHeight,
            quality,
          }, signal)

          if (onFileProgress) {
            onFileProgress({
              file,
              loaded: file.size,
              total: file.size,
              percentage: 100,
            })
          }

          completedCount++
          if (onProgress) {
            onProgress({
              completed: completedCount,
              total: files.length,
              percentage: Math.round((completedCount / files.length) * 100),
            })
          }

          if (response && response.code === 200 && response.data) {
            const imageUrl = response.data.compressed_image || 
                            response.data.original_image ||
                            response.data.url
            
            if (imageUrl) {
              results.urls.push(imageUrl)
              results.details.push({
                success: true,
                url: imageUrl,
                originalName: file.name,
                size: response.data.compressed_size || response.data.original_size || file.size,
                attempts: attempt + 1,
              })
              return
            }
          }
          
          throw new Error(response?.message || '无法获取图片URL')
          
        } catch (error) {
          lastError = error
          
          if (error instanceof UploadError && error.type === UploadErrorType.CANCELLED) {
            throw error
          }
          
          if (attempt < maxRetries) {
            console.log(`图片 ${file.name} 上传失败，${1000}ms 后进行第 ${attempt + 1} 次重试...`)
            await new Promise(resolve => setTimeout(resolve, 1000))
          }
        }
      }
      
      completedCount++
      if (onProgress) {
        onProgress({
          completed: completedCount,
          total: files.length,
          percentage: Math.round((completedCount / files.length) * 100),
        })
      }

      const errorMsg = lastError instanceof UploadError 
        ? lastError.message 
        : (lastError?.message || `图片${completedCount}上传失败`)
      
      results.errors.push(errorMsg)
      results.details.push({
        success: false,
        originalName: file.name,
        error: errorMsg,
        errorType: lastError instanceof UploadError ? lastError.type : UploadErrorType.UNKNOWN,
        attempts: maxRetries + 1,
      })
    })

    try {
      await Promise.all(batchPromises)
    } catch (error) {
      if (error instanceof UploadError && error.type === UploadErrorType.CANCELLED) {
        throw error
      }
    }
  }

  return {
    code: 200,
    message: 'success',
    data: results,
  }
}

/**
 * 上传头像
 */
export function uploadAvatar(file, onProgress = null, signal = null) {
  const formData = new FormData()
  formData.append('image', file)

  const config = {
    url: '/images/upload/',
    method: 'post',
    data: formData,
    timeout: UPLOAD_REQUEST_TIMEOUT,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }

  if (onProgress) {
    config.onUploadProgress = (progressEvent) => {
      if (progressEvent.total) {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total)
        onProgress({
          loaded: progressEvent.loaded,
          total: progressEvent.total,
          percentage: percentCompleted,
        })
      }
    }
  }

  if (signal) {
    config.signal = signal
  }

  return request(config)
}

/**
 * 创建上传取消控制器
 * @returns {Object} - { controller, signal, cancel }
 */
export function createUploadController() {
  const controller = new AbortController()
  return {
    controller,
    signal: controller.signal,
    cancel: (reason = '用户取消上传') => controller.abort(reason),
  }
}

export const uploadApi = {
  uploadImage,
  uploadImages,
  uploadAvatar,
  createUploadController,
  UploadError,
  UploadErrorType,
}

export default {
  uploadImage,
  uploadImages,
  uploadAvatar,
  createUploadController,
  UploadError,
  UploadErrorType,
}
