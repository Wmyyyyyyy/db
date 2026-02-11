/**
 * 请求封装
 * 统一处理HTTP请求
 */

const { logSensitive } = require('./sanitizer')
const { isTokenExpired, refreshToken, clearAuth } = require('./auth')
const { performanceMonitor } = require('./performance')
const { sanitizeHeaders, sanitizeUrl } = require('./sanitizer')

/**
 * 发送HTTP请求
 * @param {Object} options - 请求配置
 * @param {String} options.url - 请求URL（相对路径）
 * @param {String} options.method - 请求方法，默认GET
 * @param {Object} options.data - 请求数据
 * @param {Object} options.header - 请求头
 * @param {Boolean} options.showLoading - 是否显示加载提示，默认false
 * @param {String} options.loadingText - 加载提示文字
 * @param {Boolean} options.enableCache - 是否启用缓存，默认false
 * @param {Number} options.cacheTime - 缓存时间（毫秒），默认5分钟
 * @returns {Promise} 请求结果
 */
function request(options) {
  const {
    url,
    method = 'GET',
    data = {},
    header = {},
    showLoading = false,
    loadingText = '加载中...',
    enableCache = false,
    cacheTime = 5 * 60 * 1000
  } = options
  
  logSensitive('request', '请求配置:', { url, method, data })
  
  return new Promise(async (resolve, reject) => {
    // 等待app初始化（最多等待3秒）
    let retries = 0
    const maxRetries = 30
    
    while (retries < maxRetries) {
      const app = getApp()
      if (app && app.globalData && app.globalData.isInitialized) {
        break
      }
      await new Promise(resolve => setTimeout(resolve, 100))
      retries++
    }
    
    const app = getApp()
    
    logSensitive('App', 'App 实例:', app)
    logSensitive('App', 'App globalData:', app ? app.globalData : 'app为null')
    
    // 检查 app 是否初始化
    if (!app || !app.globalData) {
      console.error('应用未初始化')
      reject({
        code: -1,
        message: '应用初始化超时',
        error: new Error('App initialization timeout')
      })
      return
    }
    
    // 性能监控：标记请求开始
    const requestId = `request_${url}_${Date.now()}`
    performanceMonitor.mark(requestId)
    
    // 如果启用缓存且是GET请求，先尝试从缓存获取
    if (enableCache && method === 'GET') {
      const { cacheManager } = require('./cache-manager')
      const cacheKey = `request_${url}_${JSON.stringify(data)}`
      const cachedData = cacheManager.get(cacheKey)
      
      if (cachedData) {
        console.log('[Request] 从缓存获取数据:', url)
        // 性能监控：缓存命中
        performanceMonitor.measure(`${requestId}_cache_hit`, requestId)
        resolve(cachedData)
        return
      }
    }
    
    // 显示加载提示
    if (showLoading) {
      wx.showLoading({
        title: loadingText,
        mask: true
      })
    }
    
    // 检查token是否过期
    if (app.globalData.token && isTokenExpired()) {
      const result = await refreshToken()
      if (!result.success) {
        // token刷新失败，清除认证信息
        if (showLoading) wx.hideLoading()
        wx.showToast({
          title: '登录已过期，请重新登录',
          icon: 'none'
        })
        reject({ code: 401, message: '登录已过期' })
        return
      }
    }
    
    // 构建请求头
    const requestHeader = {
      'Content-Type': 'application/json',
      ...header
    }
    
    // 添加token
    if (app.globalData.token) {
      requestHeader['Authorization'] = `Bearer ${app.globalData.token}`
    }
    
    // 发送请求
    const fullUrl = `${app.globalData.apiBaseUrl}${url}`
    const sanitizedHeaders = sanitizeHeaders(requestHeader)
    const sanitizedUrl = sanitizeUrl(fullUrl)
    logSensitive('request', '请求URL（脱敏）:', sanitizedUrl)
    logSensitive('request', '请求头（脱敏）:', sanitizedHeaders)
    
    wx.request({
      url: fullUrl,
      method,
      data,
      header: requestHeader,
      success(res) {
        console.log('请求成功响应:', res)
        if (showLoading) wx.hideLoading()
        
        // 性能监控：测量请求时间
        const duration = performanceMonitor.measure(`${requestId}_duration`, requestId)
        if (duration > 1000) {
          console.warn(`请求响应时间过长: ${url} - ${duration}ms`)
        }
        
        // 统一处理响应
        if (res.statusCode === 200 || res.statusCode === 201) {
          // 如果启用缓存，保存到缓存
          if (enableCache && method === 'GET') {
            const { cacheManager } = require('./cache-manager')
            const cacheKey = `request_${url}_${JSON.stringify(data)}`
            
            // 根据URL判断缓存策略
            let strategy = 'list'
            if (url.includes('/detail/') || url.includes('/info/')) {
              strategy = 'detail'
            } else if (url.includes('/search/')) {
              strategy = 'search'
            } else if (url.includes('/stats/') || url.includes('/statistics/')) {
              strategy = 'stats'
            }
            
            cacheManager.set(cacheKey, res.data, {
              strategy: strategy,
              expireTime: cacheTime
            })
          }
          
          resolve(res.data)
        } else if (res.statusCode === 401) {
          // 未认证，清除token
          clearAuth()
          wx.showToast({
            title: '请先登录',
            icon: 'none'
          })
          reject(res.data)
        } else if (res.statusCode === 403) {
          // 无权限
          wx.showToast({
            title: res.data.message || '权限不足',
            icon: 'none'
          })
          reject(res.data)
        } else if (res.statusCode === 404) {
          // 资源不存在
          wx.showToast({
            title: res.data.message || '资源不存在',
            icon: 'none'
          })
          reject(res.data)
        } else if (res.statusCode >= 500) {
          // 服务器错误
          wx.showToast({
            title: '服务器错误，请稍后重试',
            icon: 'none'
          })
          reject(res.data)
        } else {
          // 其他错误
          wx.showToast({
            title: res.data.message || '请求失败',
            icon: 'none'
          })
          reject(res.data)
        }
      },
      fail(err) {
        console.error('请求失败:', err)
        if (showLoading) wx.hideLoading()
        
        // 性能监控：测量请求时间
        performanceMonitor.measure(`${requestId}_duration`, requestId)
        
        // 网络错误
        wx.showToast({
          title: '网络连接失败',
          icon: 'none'
        })
        reject({
          code: -1,
          message: '网络连接失败',
          error: err
        })
      }
    })
  })
}

/**
 * GET请求
 * @param {String} url - 请求URL
 * @param {Object} params - 查询参数
 * @param {Object} options - 其他选项
 * @returns {Promise} 请求结果
 */
function get(url, params = {}, options = {}) {
  // 构建查询字符串
  const queryString = Object.keys(params)
    .filter(key => params[key] !== null && params[key] !== undefined)
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
    .join('&')
  
  const fullUrl = queryString ? `${url}?${queryString}` : url
  
  return request({
    url: fullUrl,
    method: 'GET',
    ...options
  })
}

/**
 * POST请求
 * @param {String} url - 请求URL
 * @param {Object} data - 请求数据
 * @param {Object} options - 其他选项
 * @returns {Promise} 请求结果
 */
function post(url, data = {}, options = {}) {
  return request({
    url,
    method: 'POST',
    data,
    ...options
  })
}

/**
 * PUT请求
 * @param {String} url - 请求URL
 * @param {Object} data - 请求数据
 * @param {Object} options - 其他选项
 * @returns {Promise} 请求结果
 */
function put(url, data = {}, options = {}) {
  return request({
    url,
    method: 'PUT',
    data,
    ...options
  })
}

/**
 * DELETE请求
 * @param {String} url - 请求URL
 * @param {Object} options - 其他选项
 * @returns {Promise} 请求结果
 */
function del(url, options = {}) {
  return request({
    url,
    method: 'DELETE',
    ...options
  })
}

/**
 * 上传文件
 * @param {String} url - 上传URL
 * @param {String} filePath - 文件路径
 * @param {String} name - 文件对应的key，默认'file'
 * @param {Object} formData - 其他表单数据
 * @returns {Promise} 上传结果
 */
function uploadFile(url, filePath, name = 'file', formData = {}) {
  return new Promise((resolve, reject) => {
    const app = getApp()
    
    wx.showLoading({
      title: '上传中...',
      mask: true
    })
    
    // 构建请求头
    const header = {}
    if (app.globalData.token) {
      header['Authorization'] = `Bearer ${app.globalData.token}`
    }
    
    wx.uploadFile({
      url: `${app.globalData.apiBaseUrl}${url}`,
      filePath,
      name,
      formData,
      header,
      success(res) {
        wx.hideLoading()
        
        try {
          const data = JSON.parse(res.data)
          if (res.statusCode === 200 || res.statusCode === 201) {
            resolve(data)
          } else {
            wx.showToast({
              title: data.message || '上传失败',
              icon: 'none'
            })
            reject(data)
          }
        } catch (error) {
          wx.showToast({
            title: '上传失败',
            icon: 'none'
          })
          reject({ code: -1, message: '上传失败', error })
        }
      },
      fail(err) {
        wx.hideLoading()
        wx.showToast({
          title: '上传失败',
          icon: 'none'
        })
        reject({ code: -1, message: '上传失败', error: err })
      }
    })
  })
}

module.exports = {
  request,
  get,
  post,
  put,
  del,
  uploadFile
}

