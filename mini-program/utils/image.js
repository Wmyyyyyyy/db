/**
 * 图片处理工具类
 * 提供图片压缩、上传、缓存等功能
 */

const { request } = require('./request')
const { isSuccess, getData } = require('./response')

/**
 * 图片压缩工具
 */
class ImageCompressor {
  /**
   * 压缩图片
   * @param {string} src 图片路径
   * @param {Object} options 压缩选项
   * @returns {Promise<string>} 压缩后的临时文件路径
   */
  static compressImage(src, options = {}) {
    const defaultOptions = {
      quality: 60,           // 降低质量到60以获得更好的压缩率
      compressedWidth: 800,  // 降低最大宽度到800
      compressedHeight: 800  // 降低最大高度到800
    }

    const compressOptions = { ...defaultOptions, ...options }

    return new Promise((resolve, reject) => {
      // 先获取图片信息
      wx.getImageInfo({
        src,
        success: (imageInfo) => {
          console.log('原图信息:', imageInfo)
          
          // 如果图片已经很小，不需要压缩
          if (imageInfo.width <= 800 && imageInfo.height <= 800) {
            console.log('图片尺寸已经很小，跳过压缩')
            resolve(src)
            return
          }

          // 执行压缩
          wx.compressImage({
            src,
            quality: compressOptions.quality,
            compressedWidth: compressOptions.compressedWidth,
            compressedHeight: compressOptions.compressedHeight,
            success: (res) => {
              console.log('图片压缩成功:', res)
              
              // 比较文件大小
              Promise.all([
                new Promise((resolve) => {
                  wx.getFileInfo({
                    filePath: src,
                    success: (info) => resolve(info.size),
                    fail: () => resolve(0)
                  })
                }),
                new Promise((resolve) => {
                  wx.getFileInfo({
                    filePath: res.tempFilePath,
                    success: (info) => resolve(info.size),
                    fail: () => resolve(0)
                  })
                })
              ]).then(([originalSize, compressedSize]) => {
                console.log('文件大小对比:', {
                  original: `${(originalSize / 1024).toFixed(2)} KB`,
                  compressed: `${(compressedSize / 1024).toFixed(2)} KB`,
                  rate: `${((1 - compressedSize / originalSize) * 100).toFixed(2)}%`
                })
                
                // 如果压缩后更大，使用原图
                if (compressedSize >= originalSize) {
                  console.log('压缩后文件更大，使用原图')
                  resolve(src)
                } else {
                  resolve(res.tempFilePath)
                }
              })
            },
            fail: (error) => {
              console.error('图片压缩失败:', error)
              reject(error)
            }
          })
        },
        fail: (error) => {
          console.error('获取图片信息失败:', error)
          reject(error)
        }
      })
    })
  }

  /**
   * 获取图片信息
   * @param {string} src 图片路径
   * @returns {Promise<Object>} 图片信息
   */
  static getImageInfo(src) {
    return new Promise((resolve, reject) => {
      wx.getImageInfo({
        src,
        success: (res) => {
          resolve({
            width: res.width,
            height: res.height,
            path: res.path,
            orientation: res.orientation,
            type: res.type
          })
        },
        fail: reject
      })
    })
  }

  /**
   * 选择并压缩图片
   * @param {Object} options 选择选项
   * @returns {Promise<Array>} 压缩后的图片路径数组
   */
  static async chooseAndCompressImages(options = {}) {
    const defaultOptions = {
      count: 1,
      sizeType: ['compressed'], // 优先使用压缩图
      sourceType: ['album', 'camera'],
      quality: 80,
      maxWidth: 1200,
      maxHeight: 1200
    }

    const chooseOptions = { ...defaultOptions, ...options }

    try {
      // 选择图片
      const chooseResult = await new Promise((resolve, reject) => {
        wx.chooseImage({
          count: chooseOptions.count,
          sizeType: chooseOptions.sizeType,
          sourceType: chooseOptions.sourceType,
          success: resolve,
          fail: reject
        })
      })

      // 压缩每张图片
      const compressedPaths = []
      for (const tempFilePath of chooseResult.tempFilePaths) {
        try {
          // 获取图片信息
          const imageInfo = await this.getImageInfo(tempFilePath)

          // 如果图片尺寸超过限制，进行压缩
          if (imageInfo.width > chooseOptions.maxWidth ||
            imageInfo.height > chooseOptions.maxHeight) {
            const compressedPath = await this.compressImage(tempFilePath, {
              quality: chooseOptions.quality,
              compressedWidth: chooseOptions.maxWidth,
              compressedHeight: chooseOptions.maxHeight
            })
            compressedPaths.push(compressedPath)
          } else {
            compressedPaths.push(tempFilePath)
          }
        } catch (error) {
          console.error('图片处理失败:', error)
          // 如果压缩失败，使用原图
          compressedPaths.push(tempFilePath)
        }
      }

      return compressedPaths
    } catch (error) {
      console.error('选择图片失败:', error)
      throw error
    }
  }
}

/**
 * 图片上传工具
 */
class ImageUploader {
  /**
   * 上传图片到服务器
   * @param {string} filePath 图片文件路径
   * @param {Object} options 上传选项
   * @returns {Promise<Object>} 上传结果
   */
  static uploadImage(filePath, options = {}) {
    const defaultOptions = {
      type: 'general',
      quality: 80,
      generate_sizes: true
    }

    const uploadOptions = { ...defaultOptions, ...options }

    return new Promise((resolve, reject) => {
      // 获取token
      const token = wx.getStorageSync('token')
      if (!token) {
        const error = new Error('请先登录')
        error.errMsg = '请先登录'
        reject(error)
        return
      }

      // 从配置中心获取 API 地址
      const app = getApp()
      const apiBaseUrl = app && app.globalData && app.globalData.apiBaseUrl
        ? app.globalData.apiBaseUrl
        : 'https://api.benevolence.com.cn/api/v1'

      console.log('开始上传图片:', {
        url: `${apiBaseUrl}/images/upload/`,
        filePath,
        options: uploadOptions
      })

      wx.uploadFile({
        url: `${apiBaseUrl}/images/upload/`,
        filePath,
        name: 'image',
        formData: uploadOptions,
        header: {
          'Authorization': `Bearer ${token}`
        },
        success: (res) => {
          console.log('上传响应:', res)
          
          try {
            const data = JSON.parse(res.data)
            console.log('解析后的数据:', data)
            
            if (isSuccess(data)) {
              const result = getData(data)
              console.log('上传成功:', result)
              resolve(result)
            } else {
              const error = new Error(data.message || '上传失败')
              error.errMsg = data.message || '上传失败'
              reject(error)
            }
          } catch (error) {
            console.error('响应解析失败:', error)
            const err = new Error('响应解析失败')
            err.errMsg = '响应解析失败'
            reject(err)
          }
        },
        fail: (error) => {
          console.error('图片上传失败:', error)
          error.errMsg = error.errMsg || '上传失败'
          reject(error)
        }
      })
    })
  }

  /**
   * 批量上传图片
   * @param {Array} filePaths 图片文件路径数组
   * @param {Object} options 上传选项
   * @returns {Promise<Array>} 上传结果数组
   */
  static async batchUploadImages(filePaths, options = {}) {
    const results = []

    for (let i = 0; i < filePaths.length; i++) {
      try {
        wx.showLoading({
          title: `上传中 ${i + 1}/${filePaths.length}`
        })

        const result = await this.uploadImage(filePaths[i], options)
        results.push({
          success: true,
          data: result,
          index: i
        })
      } catch (error) {
        results.push({
          success: false,
          error: error.message,
          index: i
        })
      }
    }

    wx.hideLoading()
    return results
  }
}

/**
 * 图片缓存管理
 */
class ImageCache {
  static CACHE_KEY_PREFIX = 'image_cache_'
  static MAX_CACHE_SIZE = 50 * 1024 * 1024 // 50MB
  static CACHE_EXPIRE_TIME = 7 * 24 * 60 * 60 * 1000 // 7天

  /**
   * 获取缓存的图片
   * @param {string} url 图片URL
   * @returns {string|null} 本地缓存路径
   */
  static getCachedImage(url) {
    try {
      const cacheKey = this.CACHE_KEY_PREFIX + this.hashUrl(url)
      const cacheInfo = wx.getStorageSync(cacheKey)

      if (cacheInfo && cacheInfo.expireTime > Date.now()) {
        // 检查文件是否存在
        try {
          wx.getFileInfo({
            filePath: cacheInfo.localPath,
            success: () => {
              return cacheInfo.localPath
            },
            fail: () => {
              // 文件不存在，清除缓存记录
              wx.removeStorageSync(cacheKey)
              return null
            }
          })
        } catch (error) {
          return null
        }
      }

      return null
    } catch (error) {
      console.error('获取图片缓存失败:', error)
      return null
    }
  }

  /**
   * 缓存图片
   * @param {string} url 图片URL
   * @param {string} localPath 本地路径
   */
  static setCachedImage(url, localPath) {
    try {
      const cacheKey = this.CACHE_KEY_PREFIX + this.hashUrl(url)
      const cacheInfo = {
        url,
        localPath,
        cacheTime: Date.now(),
        expireTime: Date.now() + this.CACHE_EXPIRE_TIME
      }

      wx.setStorageSync(cacheKey, cacheInfo)
    } catch (error) {
      console.error('缓存图片失败:', error)
    }
  }

  /**
   * 清理过期缓存
   */
  static cleanExpiredCache() {
    try {
      const storageInfo = wx.getStorageInfoSync()
      const now = Date.now()

      storageInfo.keys.forEach(key => {
        if (key.startsWith(this.CACHE_KEY_PREFIX)) {
          try {
            const cacheInfo = wx.getStorageSync(key)
            if (cacheInfo && cacheInfo.expireTime < now) {
              // 删除过期的缓存文件
              wx.removeSavedFile({
                filePath: cacheInfo.localPath,
                complete: () => {
                  wx.removeStorageSync(key)
                }
              })
            }
          } catch (error) {
            // 删除损坏的缓存记录
            wx.removeStorageSync(key)
          }
        }
      })
    } catch (error) {
      console.error('清理缓存失败:', error)
    }
  }

  /**
   * 获取缓存统计信息
   */
  static getCacheStats() {
    try {
      const storageInfo = wx.getStorageInfoSync()
      let cacheCount = 0
      let totalSize = 0

      storageInfo.keys.forEach(key => {
        if (key.startsWith(this.CACHE_KEY_PREFIX)) {
          cacheCount++
          try {
            const cacheInfo = wx.getStorageSync(key)
            if (cacheInfo && cacheInfo.localPath) {
              const fileInfo = wx.getFileInfoSync(cacheInfo.localPath)
              totalSize += fileInfo.size
            }
          } catch (error) {
            // 忽略错误
          }
        }
      })

      return {
        count: cacheCount,
        totalSize,
        maxSize: this.MAX_CACHE_SIZE
      }
    } catch (error) {
      console.error('获取缓存统计失败:', error)
      return { count: 0, totalSize: 0, maxSize: this.MAX_CACHE_SIZE }
    }
  }

  /**
   * URL哈希函数
   * @param {string} url 
   * @returns {string}
   */
  static hashUrl(url) {
    let hash = 0
    for (let i = 0; i < url.length; i++) {
      const char = url.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // 转换为32位整数
    }
    return Math.abs(hash).toString(36)
  }
}

/**
 * 图片工具类
 */
class ImageUtils {
  /**
   * 预加载图片
   * @param {string} url 图片URL
   * @returns {Promise<string>} 本地路径
   */
  static preloadImage(url) {
    return new Promise((resolve, reject) => {
      // 先检查缓存
      const cachedPath = ImageCache.getCachedImage(url)
      if (cachedPath) {
        resolve(cachedPath)
        return
      }

      // 下载图片
      wx.downloadFile({
        url,
        success: (res) => {
          if (res.statusCode === 200) {
            // 保存到本地
            wx.saveFile({
              tempFilePath: res.tempFilePath,
              success: (saveRes) => {
                // 缓存图片
                ImageCache.setCachedImage(url, saveRes.savedFilePath)
                resolve(saveRes.savedFilePath)
              },
              fail: () => {
                // 保存失败，返回临时路径
                resolve(res.tempFilePath)
              }
            })
          } else {
            reject(new Error('下载失败'))
          }
        },
        fail: reject
      })
    })
  }

  /**
   * 批量预加载图片
   * @param {Array} urls 图片URL数组
   * @returns {Promise<Array>} 本地路径数组
   */
  static async batchPreloadImages(urls) {
    const results = []

    for (const url of urls) {
      try {
        const localPath = await this.preloadImage(url)
        results.push({ url, localPath, success: true })
      } catch (error) {
        results.push({ url, error: error.message, success: false })
      }
    }

    return results
  }

  /**
   * 获取最佳图片URL
   * @param {Object} imageData 图片数据
   * @param {string} preferredSize 首选尺寸
   * @returns {string} 图片URL
   */
  static getBestImageUrl(imageData, preferredSize = 'medium') {
    if (!imageData) return ''

    // 优先使用指定尺寸
    if (imageData.size_variants && imageData.size_variants[preferredSize]) {
      return imageData.size_variants[preferredSize]
    }

    // 使用压缩图片
    if (imageData.compressed_url) {
      return imageData.compressed_url
    }

    // 使用原始图片
    return imageData.original_url || ''
  }

  /**
   * 格式化文件大小
   * @param {number} bytes 字节数
   * @returns {string} 格式化后的大小
   */
  static formatFileSize(bytes) {
    if (!bytes) return '0 B'

    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }
}

/**
 * 获取完整的图片URL
 * @param {string} url 图片URL或路径
 * @param {string} defaultUrl 默认图片URL
 * @returns {string} 完整的图片URL
 */
function getImageUrl(url, defaultUrl = '') {
  // 如果没有URL，返回默认图片
  if (!url) {
    return defaultUrl || getDefaultImage()
  }

  // 类型检查：确保 url 是字符串
  if (typeof url !== 'string') {
    // 如果是对象，尝试提取常见的 URL 字段
    if (typeof url === 'object' && url !== null) {
      url = url.avatar || url.avatar_url || url.image || url.url || url.src || ''
    }
    // 如果仍然不是字符串，返回默认图片
    if (typeof url !== 'string' || !url) {
      return defaultUrl || getDefaultImage()
    }
  }

  // 如果是完整URL（http/https），直接返回
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url
  }

  // 如果是微信本地文件，直接返回
  if (url.startsWith('wxfile://') || url.startsWith('wxlocalresource://')) {
    return url
  }

  // 如果是小程序本地资源（以/开头），转换为分包路径
  if (url.startsWith('/assets/')) {
    return url.replace('/assets/', '/subpages/assets/')
  }
  if (url.startsWith('/images/')) {
    return url.replace('/images/', '/subpages/assets/images/')
  }
  if (url.startsWith('/subpages/assets/')) {
    return url
  }

  // 获取app实例
  const app = getApp()
  if (!app || !app.globalData || !app.globalData.imageBaseUrl) {
    console.warn('App未初始化或imageBaseUrl未配置')
    return url
  }

  // 拼接完整URL
  const baseUrl = app.globalData.imageBaseUrl

  // 处理相对路径
  if (url.startsWith('/')) {
    return `${baseUrl}${url}`
  } else {
    return `${baseUrl}/${url}`
  }
}

/**
 * 获取用户头像URL
 * @param {Object|string} user 用户对象或头像URL
 * @returns {string} 完整的头像URL
 */
function getUserAvatarUrl(user) {
  // 如果没有传入参数或为空，返回默认头像
  if (!user) {
    return getDefaultAvatar()
  }

  // 如果传入的是用户对象，提取头像字段
  if (typeof user === 'object' && user !== null) {
    // 尝试多个可能的头像字段名（按优先级）
    const avatarUrl = user.avatar_url || user.avatarUrl || user.avatar || user.avatar_image || ''
    
    // 如果找到头像URL，处理并返回
    if (avatarUrl && typeof avatarUrl === 'string') {
      return getImageUrl(avatarUrl, getDefaultAvatar())
    }
    
    // 如果没有找到头像，返回默认头像
    return getDefaultAvatar()
  }

  // 如果传入的是字符串，直接作为URL处理
  if (typeof user === 'string') {
    return getImageUrl(user, getDefaultAvatar())
  }

  // 其他情况返回默认头像
  return getDefaultAvatar()
}

/**
 * 获取默认头像
 * @returns {string} 默认头像路径
 */
function getDefaultAvatar() {
  return '/subpages/assets/images/default-avatar.png'
}

/**
 * 获取默认封面图
 * @returns {string} 默认封面图路径
 */
function getDefaultCover() {
  // 不使用图片，返回空字符串，由CSS处理
  return ''
}

/**
 * 获取默认图片
 * @returns {string} 默认图片路径
 */
function getDefaultImage() {
  // 不使用图片，返回空字符串，由CSS处理
  return ''
}

/**
 * 懒加载配置
 */
const lazyLoadConfig = {
  placeholder: '',  // 不使用占位图，由CSS处理
  errorImage: '',   // 不使用错误图，由CSS处理
  fadeInDuration: 300,
  threshold: 100
}

/**
 * 压缩图片
 * @param {string} src 图片路径
 * @param {number} quality 压缩质量 0-100
 * @param {number} maxWidth 最大宽度
 * @param {number} maxHeight 最大高度
 * @returns {Promise<string>} 压缩后的图片路径
 */
async function compressImage(src, quality = 80, maxWidth = 1200, maxHeight = 1200) {
  try {
    // 获取图片信息
    const imageInfo = await new Promise((resolve, reject) => {
      wx.getImageInfo({
        src,
        success: resolve,
        fail: reject
      })
    })

    // 计算压缩尺寸（保持宽高比）
    let compressedWidth = imageInfo.width
    let compressedHeight = imageInfo.height

    if (imageInfo.width > maxWidth || imageInfo.height > maxHeight) {
      const widthRatio = maxWidth / imageInfo.width
      const heightRatio = maxHeight / imageInfo.height
      const ratio = Math.min(widthRatio, heightRatio)

      compressedWidth = Math.floor(imageInfo.width * ratio)
      compressedHeight = Math.floor(imageInfo.height * ratio)
    }

    // 压缩图片
    const compressResult = await new Promise((resolve, reject) => {
      wx.compressImage({
        src,
        quality,
        compressedWidth,
        compressedHeight,
        success: resolve,
        fail: reject
      })
    })

    return compressResult.tempFilePath
  } catch (error) {
    console.error('图片压缩失败:', error)
    // 压缩失败返回原图
    return src
  }
}

/**
 * 预览图片
 * @param {string} current 当前图片URL
 * @param {Array<string>} urls 图片URL列表
 */
function previewImage(current, urls = []) {
  wx.previewImage({
    current,
    urls: urls.length > 0 ? urls : [current]
  })
}

/**
 * 保存图片到相册
 * @param {string} filePath 图片路径
 * @returns {Promise<void>}
 */
async function saveImageToPhotosAlbum(filePath) {
  try {
    // 检查权限
    const setting = await new Promise((resolve, reject) => {
      wx.getSetting({
        success: resolve,
        fail: reject
      })
    })

    // 如果没有权限，请求授权
    if (!setting.authSetting['scope.writePhotosAlbum']) {
      await new Promise((resolve, reject) => {
        wx.authorize({
          scope: 'scope.writePhotosAlbum',
          success: resolve,
          fail: reject
        })
      })
    }

    // 保存图片
    await new Promise((resolve, reject) => {
      wx.saveImageToPhotosAlbum({
        filePath,
        success: resolve,
        fail: reject
      })
    })

    wx.showToast({
      title: '保存成功',
      icon: 'success'
    })
  } catch (error) {
    console.error('保存图片失败:', error)

    // 如果是权限被拒绝，引导用户打开设置
    if (error.errMsg && error.errMsg.includes('auth deny')) {
      const result = await new Promise((resolve) => {
        wx.showModal({
          title: '提示',
          content: '需要您授权保存图片到相册',
          confirmText: '去设置',
          success: resolve
        })
      })

      if (result.confirm) {
        wx.openSetting()
      }
    } else {
      wx.showToast({
        title: '保存失败',
        icon: 'none'
      })
    }

    throw error
  }
}

module.exports = {
  // 类
  ImageCompressor,
  ImageUploader,
  ImageCache,
  ImageUtils,

  // 函数
  getImageUrl,
  getUserAvatarUrl,
  getDefaultAvatar,
  getDefaultCover,
  getDefaultImage,
  compressImage,
  previewImage,
  saveImageToPhotosAlbum,

  // 配置
  lazyLoadConfig
}