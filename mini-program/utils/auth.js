/**
 * 认证工具
 * 处理用户认证相关功能
 */

// 延迟导入request以避免循环依赖
const { isSuccess, getData } = require('./response')

/**
 * 获取request函数（延迟导入）
 */
function getRequest() {
  return require('./request').request
}

/**
 * 微信登录
 * @returns {Promise} 登录结果
 */
async function wechatLogin() {
  try {
    // 1. 调用微信登录获取code
    const loginRes = await wx.login()
    if (!loginRes.code) {
      throw new Error('获取微信登录code失败')
    }

    // 2. 发送code到后端
    const request = getRequest()
    const response = await request({
      url: '/users/wechat/login/',
      method: 'POST',
      data: {
        code: loginRes.code,
        device_type: 'miniprogram'  // 标识为小程序设备
      }
    })

    if (isSuccess(response)) {
      const data = getData(response)
      // 保存token和用户信息
      saveAuth(data.token, data.user)
      return { success: true, data }
    } else {
      return { success: false, message: response.message }
    }
  } catch (error) {
    console.error('微信登录失败:', error)
    return { success: false, message: error.message || '登录失败' }
  }
}

/**
 * 简化的登录函数（直接使用code）
 * @param {String} code - 微信登录code
 * @returns {Promise} 响应数据
 */
async function login(code) {
  const request = getRequest()

  // 开发环境特殊处理：如果是开发工具且没有真实AppID，使用测试code
  if (typeof __wxConfig !== 'undefined' && __wxConfig.envVersion === 'develop') {
    // 检查是否是测试环境
    try {
      const testResponse = await request({
        url: '/users/wechat/config-test/',
        method: 'GET'
      })

      if (isSuccess(testResponse)) {
        const config = getData(testResponse)
        console.log('微信配置检查:', config)

        // 如果AppID未配置或是测试AppID，使用测试code
        if (!config.appid || config.appid === 'NOT_SET' || config.appid.startsWith('wx473b8c')) {
          console.log('使用开发环境测试登录')
          code = 'test_code_for_development'
        }
      }
    } catch (error) {
      console.log('配置检查失败，使用原始code:', error)
    }
  }

  return await request({
    url: '/users/wechat/login/',
    method: 'POST',
    data: { 
      code,
      device_type: 'miniprogram'  // 标识为小程序设备
    }
  })
}

/**
 * 账号绑定
 * @param {String} username - 用户名
 * @param {String} password - 密码
 * @returns {Promise} 绑定结果
 */
async function bindAccount(username, password) {
  try {
    const request = getRequest()
    const response = await request({
      url: '/users/wechat/bind/',
      method: 'POST',
      data: {
        username,
        password
      }
    })

    if (isSuccess(response)) {
      const data = getData(response)
      // 更新token和用户信息
      saveAuth(data.token, data.user)

      // 同步到全局数据
      const app = getApp()
      app.globalData.token = data.token
      app.globalData.userInfo = data.user

      return { success: true, data }
    } else {
      return { success: false, message: response.message }
    }
  } catch (error) {
    console.error('账号绑定失败:', error)
    return { success: false, message: error.message || '绑定失败' }
  }
}

/**
 * 保存认证信息
 * @param {String} token - JWT令牌
 * @param {Object} user - 用户信息
 */
function saveAuth(token, user) {
  const app = getApp()

  // 保存到全局数据
  app.globalData.token = token
  app.globalData.userInfo = user

  // 保存到本地存储
  wx.setStorageSync('token', token)
  wx.setStorageSync('userInfo', user)
}

/**
 * 清除认证信息
 */
function clearAuth() {
  const app = getApp()

  // 清除全局数据
  app.globalData.token = null
  app.globalData.userInfo = null

  // 清除本地存储
  wx.removeStorageSync('token')
  wx.removeStorageSync('userInfo')
}

/**
 * 退出登录
 */
function logout() {
  clearAuth()

  // 跳转到首页
  wx.reLaunch({
    url: '/pages/index/index'
  })

  wx.showToast({
    title: '已退出登录',
    icon: 'success'
  })
}

/**
 * 检查是否已登录
 * @returns {Boolean} 是否已登录
 */
function isLoggedIn() {
  try {
    // 优先从 storage 读取，避免 getApp() 未初始化的问题
    const token = wx.getStorageSync('token')
    if (token) return true

    // 尝试从 globalData 读取
    const app = getApp()
    if (app && app.globalData && app.globalData.token) {
      return true
    }

    return false
  } catch (error) {
    console.error('检查登录状态失败:', error)
    return false
  }
}

/**
 * 获取当前用户信息
 * @returns {Object|null} 用户信息
 */
function getCurrentUser() {
  try {
    // 优先从 storage 读取
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo) return userInfo

    // 尝试从 globalData 读取
    const app = getApp()
    if (app && app.globalData && app.globalData.userInfo) {
      return app.globalData.userInfo
    }

    return null
  } catch (error) {
    console.error('获取用户信息失败:', error)
    return null
  }
}

/**
 * 检查token是否过期
 * @returns {Boolean} 是否过期
 */
function isTokenExpired() {
  const token = wx.getStorageSync('token')
  if (!token) return true

  try {
    // 解析JWT token（简单解析，不验证签名）
    const payload = JSON.parse(
      decodeURIComponent(
        escape(
          atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
        )
      )
    )

    // 检查过期时间
    const exp = payload.exp * 1000 // 转换为毫秒
    return Date.now() >= exp
  } catch (error) {
    console.error('解析token失败:', error)
    return true
  }
}

/**
 * 刷新token
 * @returns {Promise} 刷新结果
 */
async function refreshToken() {
  try {
    const request = getRequest()
    const response = await request({
      url: '/users/token/refresh/',
      method: 'POST'
    })

    if (isSuccess(response)) {
      const data = getData(response)
      saveAuth(data.token, data.user)
      return { success: true }
    } else {
      // token刷新失败，清除认证信息
      clearAuth()
      return { success: false }
    }
  } catch (error) {
    console.error('刷新token失败:', error)
    clearAuth()
    return { success: false }
  }
}

/**
 * 引导用户登录
 * @param {String} redirectUrl - 登录后跳转的页面
 */
function navigateToLogin(redirectUrl) {
  wx.navigateTo({
    url: `/pages/auth/login/login?redirect=${encodeURIComponent(redirectUrl || '')}`
  })
}

/**
 * 检查登录状态，未登录则引导登录
 * @param {String} redirectUrl - 登录后跳转的页面
 * @returns {Boolean} 是否已登录
 */
function requireAuth(redirectUrl) {
  if (!isLoggedIn()) {
    wx.showToast({
      title: '请先登录',
      icon: 'none'
    })
    navigateToLogin(redirectUrl)
    return false
  }
  return true
}

module.exports = {
  wechatLogin,
  login,
  bindAccount,
  saveAuth,
  clearAuth,
  logout,
  isLoggedIn,
  getCurrentUser,
  isTokenExpired,
  refreshToken,
  navigateToLogin,
  requireAuth
}
