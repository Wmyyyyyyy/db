import request from '@/utils/request'
import { compressImage, validateImageDimensions } from '@/utils/imageCompress'

const UPLOAD_REQUEST_TIMEOUT = 60000
const MB = 1024 * 1024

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

export class UploadError extends Error {
  constructor(type, message, originalError = null) {
    super(message)
    this.name = 'UploadError'
    this.type = type
    this.originalError = originalError
  }
}

function validateImageFile(file, options = {}) {
  const {
    maxSize = 20 * MB,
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
      error: `不支持的文件类型：${file.type}。支持类型：JPG, PNG, GIF, WebP`,
      errorType: UploadErrorType.TYPE,
    }
  }

  if (file.size > maxSize) {
    return {
      valid: false,
      error: `文件大小超过限制（最大 ${(maxSize / MB).toFixed(0)}MB）`,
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
      return new UploadError(
        UploadErrorType.SERVER,
        serverMessage || `服务器错误(${status})`,
        error
      )
  }
}

async function validateFileDimensionsIfNeeded(file, options) {
  if (!options.validateDimensions) return

  const dimensionValidation = await validateImageDimensions(file, {
    minWidth: options.minDimensionWidth,
    minHeight: options.minDimensionHeight,
    maxWidth: options.maxDimensionWidth,
    maxHeight: options.maxDimensionHeight,
  })

  if (!dimensionValidation.valid) {
    throw new UploadError(UploadErrorType.DIMENSION, dimensionValidation.error)
  }
}

async function maybeCompressFile(file, options) {
  if (!options.compress || file.size <= MB) {
    return file
  }

  try {
    return await compressImage(file, {
      maxWidth: options.maxWidth,
      maxHeight: options.maxHeight,
      quality: options.quality,
      mimeType: 'image/jpeg',
      fixOrientation: true,
    })
  } catch (compressError) {
    console.warn('图片压缩失败，使用原图上传:', compressError.message)
    return file
  }
}

function buildUploadConfig(fileToUpload, options, signal) {
  const formData = new FormData()
  formData.append('image', fileToUpload)
  formData.append('type', options.type)
  formData.append('generate_sizes', options.generateSizes ? 'true' : 'false')

  const config = {
    url: '/images/upload/',
    method: 'post',
    data: formData,
    timeout: UPLOAD_REQUEST_TIMEOUT,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }

  if (typeof options.onProgress === 'function') {
    config.onUploadProgress = progressEvent => {
      const total = progressEvent.total || fileToUpload.size
      if (total <= 0) return
      const percentCompleted = Math.round((progressEvent.loaded * 100) / total)
      options.onProgress({
        loaded: progressEvent.loaded,
        total,
        percentage: Math.min(percentCompleted, 99),
      })
    }
  }

  if (signal) {
    config.signal = signal
  }

  return config
}

function normalizeSingleUploadOptions(options = {}) {
  return {
    compress: options.compress !== false,
    maxWidth: options.maxWidth || 2000,
    maxHeight: options.maxHeight || 2000,
    quality: options.quality || 0.8,
    type: options.type || 'general',
    generateSizes: options.generateSizes === true,
    onProgress: options.onProgress || null,
    validateDimensions: options.validateDimensions !== false,
    minDimensionWidth: options.minDimensionWidth || 50,
    minDimensionHeight: options.minDimensionHeight || 50,
    maxDimensionWidth: options.maxDimensionWidth || 10000,
    maxDimensionHeight: options.maxDimensionHeight || 10000,
    maxSize: options.maxSize || 20 * MB,
    allowedTypes: options.allowedTypes || [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
    ],
  }
}

export async function uploadImage(file, options = {}, signal = null) {
  const normalizedOptions = normalizeSingleUploadOptions(options)
  const validation = validateImageFile(file, normalizedOptions)
  if (!validation.valid) {
    throw new UploadError(validation.errorType, validation.error)
  }

  await validateFileDimensionsIfNeeded(file, normalizedOptions)
  const fileToUpload = await maybeCompressFile(file, normalizedOptions)

  try {
    const config = buildUploadConfig(fileToUpload, normalizedOptions, signal)
    return await request(config)
  } catch (error) {
    throw parseServerError(error)
  }
}

function normalizeBatchUploadArgs(options, arg3, arg4, arg5) {
  const hasCallbacksObject =
    arg3 &&
    typeof arg3 === 'object' &&
    !('aborted' in arg3) &&
    (Object.prototype.hasOwnProperty.call(arg3, 'onProgress') ||
      Object.prototype.hasOwnProperty.call(arg3, 'onFileProgress') ||
      Object.prototype.hasOwnProperty.call(arg3, 'signal'))

  if (hasCallbacksObject) {
    return {
      callbacks: arg3,
      signal: arg3.signal || null,
      options,
    }
  }

  return {
    callbacks: {
      onProgress: typeof arg3 === 'function' ? arg3 : null,
      onFileProgress: typeof arg4 === 'function' ? arg4 : null,
    },
    signal: arg5 || null,
    options,
  }
}

function buildBatchResultPayload() {
  return {
    urls: [],
    errors: [],
    details: [],
  }
}

function splitIntoBatches(files, batchSize) {
  const batches = []
  for (let i = 0; i < files.length; i += batchSize) {
    batches.push(files.slice(i, i + batchSize))
  }
  return batches
}

function getImageUrlFromResponse(response) {
  if (!(response && response.code === 200 && response.data)) {
    throw new Error(response?.message || '上传失败')
  }
  return response.data.compressed_image || response.data.original_image || response.data.url
}

function pushBatchSuccess({ results, file, response, imageUrl, attempts }) {
  results.urls.push(imageUrl)
  results.details.push({
    success: true,
    url: imageUrl,
    originalName: file.name,
    size: response.data.compressed_size || response.data.original_size || file.size,
    attempts,
  })
}

function pushBatchFailure(results, file, error, attempts) {
  const errorMsg =
    error instanceof UploadError ? error.message : error?.message || `图片 ${file.name} 上传失败`
  const errorType = error instanceof UploadError ? error.type : UploadErrorType.UNKNOWN

  results.errors.push(errorMsg)
  results.details.push({
    success: false,
    originalName: file.name,
    error: errorMsg,
    errorType,
    attempts,
  })
}

function notifyBatchProgress(handlers, completedCount, totalCount) {
  if (typeof handlers.onProgress === 'function') {
    handlers.onProgress({
      completed: completedCount,
      total: totalCount,
      percentage: Math.round((completedCount / totalCount) * 100),
    })
  }
}

function notifySingleFileProgress(handlers, file) {
  if (typeof handlers.onFileProgress === 'function') {
    handlers.onFileProgress({
      file,
      loaded: file.size,
      total: file.size,
      percentage: 100,
    })
  }
}

function assertNotCancelled(signal) {
  if (signal?.aborted) {
    throw new UploadError(UploadErrorType.CANCELLED, '上传已取消')
  }
}

async function uploadFileWithRetry(file, context) {
  const { uploadOptions, signal, maxRetries, handlers, results, totalCount, state } = context

  let lastError = null

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    assertNotCancelled(signal)
    try {
      const response = await uploadImage(file, uploadOptions, signal)
      const imageUrl = getImageUrlFromResponse(response)

      notifySingleFileProgress(handlers, file)
      state.completedCount += 1
      notifyBatchProgress(handlers, state.completedCount, totalCount)
      pushBatchSuccess({
        results,
        file,
        response,
        imageUrl,
        attempts: attempt + 1,
      })
      return
    } catch (error) {
      lastError = error
      if (error instanceof UploadError && error.type === UploadErrorType.CANCELLED) {
        throw error
      }

      const hasNextAttempt = attempt < maxRetries
      if (hasNextAttempt) {
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }
  }

  state.completedCount += 1
  notifyBatchProgress(handlers, state.completedCount, totalCount)
  pushBatchFailure(results, file, lastError, maxRetries + 1)
}

export async function uploadImages(files, options = {}, ...legacyArgs) {
  const arg3 = legacyArgs[0] ?? null
  const arg4 = legacyArgs[1] ?? null
  const arg5 = legacyArgs[2] ?? null
  const { callbacks, signal } = normalizeBatchUploadArgs(options, arg3, arg4, arg5)
  const uploadOptions = {
    compress: options.compress !== false,
    maxWidth: options.maxWidth || 2000,
    maxHeight: options.maxHeight || 2000,
    quality: options.quality || 0.8,
  }
  const maxConcurrent = options.maxConcurrent || 3
  const maxRetries = options.maxRetries ?? 2
  const results = buildBatchResultPayload()
  const state = { completedCount: 0 }

  const batches = splitIntoBatches(files, maxConcurrent)
  for (const batch of batches) {
    assertNotCancelled(signal)

    const context = {
      uploadOptions,
      signal,
      maxRetries,
      handlers: callbacks,
      results,
      totalCount: files.length,
      state,
    }

    const uploadTasks = batch.map(file => uploadFileWithRetry(file, context))
    try {
      await Promise.all(uploadTasks)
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
    config.onUploadProgress = progressEvent => {
      if (!progressEvent.total) return
      const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total)
      onProgress({
        loaded: progressEvent.loaded,
        total: progressEvent.total,
        percentage: percentCompleted,
      })
    }
  }

  if (signal) {
    config.signal = signal
  }

  return request(config)
}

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
