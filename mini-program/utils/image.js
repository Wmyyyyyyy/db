/**
 * 图片处理工具
 * 实现图片懒加载、压缩等功能
 */

/**
 * 压缩图片
 * @param {String} filePath - 图片路径
 * @param {Number} quality - 压缩质量（0-100），默认80
 * @param {Number} maxWidth - 最大宽度，默认1200
 * @param {Number} maxHeight - 最大高度，默认1200
 * @returns {Promise<String>} 压缩后的图片路径
 */
function compressImage(filePath, quality = 80, maxWidth = 1200, maxHeight = 1200) {
  return new Promise((resolve, reject) => {
    // 获取图片信息
    wx.getImageInfo({
      src: filePath,
      success: (info) => {
        let { width, height } = info
        
        // 计算压缩后的尺寸
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height)
          width = Math.floor(width * ratio)
          height = Math.floor(height * ratio)
        }
        
        // 压缩图片
        wx.compressImage({
          src: filePath,
          quality: quality,
          compressedWidth: width,
          compressedHeight: height,
          success: (res) => {
            resolve(res.tempFilePath)
          },
          fail: (err) => {
            console.error('压缩图片失败:', err)
            // 压缩失败，返回原图
            resolve(filePath)
          }
        })
      },
      fail: (err) => {
        console.error('获取图片信息失败:', err)
        reject(err)
      }
    })
  })
}

/**
 * 批量压缩图片
 * @param {Array<String>} filePaths - 图片路径数组
 * @param {Number} quality - 压缩质量
 * @param {Number} maxWidth - 最大宽度
 * @param {Number} maxHeight - 最大高度
 * @returns {Promise<Array<String>>} 压缩后的图片路径数组
 */
async function compressImages(filePaths, quality = 80, maxWidth = 1200, maxHeight = 1200) {
  const compressedPaths = []
  
  for (const filePath of filePaths) {
    try {
      const compressedPath = await compressImage(filePath, quality, maxWidth, maxHeight)
      compressedPaths.push(compressedPath)
    } catch (error) {
      console.error('压缩图片失败:', error)
      compressedPaths.push(filePath) // 失败时使用原图
    }
  }
  
  return compressedPaths
}

/**
 * 选择并压缩图片
 * @param {Number} count - 最多选择数量，默认1
 * @param {Array<String>} sizeType - 图片尺寸，默认['compressed']
 * @param {Array<String>} sourceType - 图片来源，默认['album', 'camera']
 * @param {Number} quality - 压缩质量，默认80
 * @returns {Promise<Array<String>>} 压缩后的图片路径数组
 */
function chooseAndCompressImages(count = 1, sizeType = ['compressed'], sourceType = ['album', 'camera'], quality = 80) {
  return new Promise((resolve, reject) => {
    wx.chooseImage({
      count: count,
      sizeType: sizeType,
      sourceType: sourceType,
      success: async (res) => {
        const tempFilePaths = res.tempFilePaths
        
        // 压缩图片
        try {
          const compressedPaths = await compressImages(tempFilePaths, quality)
          resolve(compressedPaths)
        } catch (error) {
          console.error('压缩图片失败:', error)
          resolve(tempFilePaths) // 失败时返回原图
        }
      },
      fail: (err) => {
        reject(err)
      }
    })
  })
}

/**
 * 预览图片
 * @param {String} current - 当前显示图片的链接
 * @param {Array<String>} urls - 需要预览的图片链接列表
 */
function previewImage(current, urls) {
  wx.previewImage({
    current: current,
    urls: urls
  })
}

/**
 * 保存图片到相册
 * @param {String} filePath - 图片路径
 * @returns {Promise<Boolean>} 是否保存成功
 */
function saveImageToPhotosAlbum(filePath) {
  return new Promise((resolve, reject) => {
    // 先检查权限
    wx.getSetting({
      success: (res) => {
        if (res.authSetting['scope.writePhotosAlbum']) {
          // 已授权，直接保存
          saveImage(filePath, resolve, reject)
        } else {
          // 未授权，请求授权
          wx.authorize({
            scope: 'scope.writePhotosAlbum',
            success: () => {
              saveImage(filePath, resolve, reject)
            },
            fail: () => {
              // 授权失败，引导用户打开设置
              wx.showModal({
                title: '提示',
                content: '需要您授权保存图片到相册',
                confirmText: '去设置',
                success: (modalRes) => {
                  if (modalRes.confirm) {
                    wx.openSetting({
                      success: (settingRes) => {
                        if (settingRes.authSetting['scope.writePhotosAlbum']) {
                          saveImage(filePath, resolve, reject)
                        } else {
                          reject(new Error('用户拒绝授权'))
                        }
                      }
                    })
                  } else {
                    reject(new Error('用户拒绝授权'))
                  }
                }
              })
            }
          })
        }
      }
    })
  })
}

/**
 * 保存图片（内部方法）
 */
function saveImage(filePath, resolve, reject) {
  wx.saveImageToPhotosAlbum({
    filePath: filePath,
    success: () => {
      wx.showToast({
        title: '保存成功',
        icon: 'success'
      })
      resolve(true)
    },
    fail: (err) => {
      console.error('保存图片失败:', err)
      wx.showToast({
        title: '保存失败',
        icon: 'none'
      })
      reject(err)
    }
  })
}

/**
 * 获取图片信息
 * @param {String} src - 图片路径
 * @returns {Promise<Object>} 图片信息
 */
function getImageInfo(src) {
  return new Promise((resolve, reject) => {
    wx.getImageInfo({
      src: src,
      success: (res) => {
        resolve(res)
      },
      fail: (err) => {
        reject(err)
      }
    })
  })
}

/**
 * 生成缩略图URL
 * @param {String} url - 原图URL
 * @param {Number} width - 缩略图宽度
 * @param {Number} height - 缩略图高度
 * @returns {String} 缩略图URL
 */
function getThumbnailUrl(url, width = 300, height = 300) {
  if (!url) return ''
  
  // 如果是本地图片，直接返回
  if (url.startsWith('wxfile://') || url.startsWith('http://tmp/')) {
    return url
  }
  
  // 如果URL已经包含参数，添加缩略图参数
  const separator = url.includes('?') ? '&' : '?'
  return `${url}${separator}imageView2/1/w/${width}/h/${height}/q/85`
}

/**
 * 获取完整的图片URL
 * @param {String} imageUrl - 图片URL（可能是相对路径或完整URL）
 * @param {String} defaultImage - 默认图片（可选）
 * @returns {String} 完整的图片URL
 */
function getImageUrl(imageUrl, defaultImage = null) {
  // 如果没有图片URL，返回默认图片
  if (!imageUrl) {
    return defaultImage || getDefaultAvatar()
  }
  
  // 如果是完整URL（http/https开头），直接返回
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl
  }
  
  // 如果是本地图片，直接返回
  if (imageUrl.startsWith('wxfile://') || imageUrl.startsWith('http://tmp/')) {
    return imageUrl
  }
  
  // 如果是相对路径，拼接后端地址
  const app = getApp()
  const config = require('../config/index')
  
  // 使用配置中的 imageBaseUrl
  const serverURL = config.imageBaseUrl || app.globalData.apiBaseUrl?.replace(/\/api\/v1\/?$/, '') || 'http://localhost:8000'
  
  // 确保路径以 / 开头
  const path = imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`
  
  return `${serverURL}${path}`
}

/**
 * 获取默认头像
 * @param {String} text - 显示的文字（可选）
 * @returns {String} 默认头像路径
 */
function getDefaultAvatar(text = '用') {
  // 返回本地默认头像路径
  return '/assets/images/default-avatar.png'
}

/**
 * 获取用户头像URL
 * @param {Object} user - 用户对象
 * @returns {String} 头像URL
 */
function getUserAvatarUrl(user) {
  if (!user) {
    return getDefaultAvatar()
  }
  
  // 如果有头像URL，使用头像URL
  if (user.avatar_url) {
    return getImageUrl(user.avatar_url)
  }
  
  // 否则返回默认头像
  return getDefaultAvatar()
}

/**
 * 图片懒加载组件配置
 */
const lazyLoadConfig = {
  // 占位图
  placeholder: '/assets/images/placeholder.png',
  // 错误图
  errorImage: '/assets/images/error.png',
  // 加载阈值（距离可视区域多远开始加载）
  threshold: 100
}

module.exports = {
  compressImage,
  compressImages,
  chooseAndCompressImages,
  previewImage,
  saveImageToPhotosAlbum,
  getImageInfo,
  getThumbnailUrl,
  getImageUrl,
  getDefaultAvatar,
  getUserAvatarUrl,
  lazyLoadConfig
}
