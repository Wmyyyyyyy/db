// app.js
import config from './config/index'
const { updateTabBarBadge } = require('./utils/notification')
const { isLoggedIn } = require('./utils/auth')
const { userSyncManager } = require('./utils/user-sync')

App({
  globalData: {
    userInfo: null,
    token: null,
    apiBaseUrl: config.apiBaseUrl,
    isInitialized: false  // 添加初始化标志
  },
  
  onLaunch() {
    // 小程序启动时执行
    try {
      console.log('小程序启动')
      
      // 标记应用已初始化
      this.globalData.isInitialized = true
      
      // 安全地初始化用户数据
      this.initializeUserData()
      
      // 如果已登录，延迟启动用户服务
      if (isLoggedIn()) {
        this.initializeUserServices()
      }
    } catch (error) {
      console.error('应用初始化失败:', error)
      // 降级处理，确保基本功能可用
      this.fallbackInitialization()
    }
  },
  
  onShow() {
    // 小程序显示时执行
    // 如果已登录，更新未读通知数
    if (isLoggedIn()) {
      this.updateNotificationBadge()
    }
  },
  
  onHide() {
    // 小程序隐藏时执行
  },

  onError(error) {
    console.error('小程序全局错误:', error)
    
    // 如果是 webapi_getwxaasyncsecinfo 错误，尝试重新初始化
    if (error.includes && error.includes('webapi_getwxaasyncsecinfo')) {
      console.log('检测到安全信息获取失败，尝试重新初始化...')
      this.retryInitialization()
    }
  },

  /**
   * 安全地初始化用户数据
   */
  initializeUserData() {
    try {
      const token = wx.getStorageSync('token')
      const userInfo = wx.getStorageSync('userInfo')
      
      if (token) {
        this.globalData.token = token
        console.log('已加载token到globalData')
      }
      
      if (userInfo) {
        this.globalData.userInfo = userInfo
        console.log('已加载用户信息到globalData')
      }
    } catch (error) {
      console.error('用户数据初始化失败:', error)
    }
  },

  /**
   * 初始化用户服务
   */
  initializeUserServices() {
    // 延迟执行，确保app完全初始化
    setTimeout(() => {
      try {
        // 初始化并启动用户同步
        userSyncManager.init()
        userSyncManager.startAutoSync()
        
        // 更新未读通知数
        this.updateNotificationBadge()
      } catch (error) {
        console.error('用户服务初始化失败:', error)
      }
    }, 1000)
  },

  /**
   * 降级初始化
   */
  fallbackInitialization() {
    // 基础功能初始化，确保小程序可以正常使用
    this.globalData.isInitialized = true
    console.log('使用降级模式初始化完成')
  },

  /**
   * 重试初始化
   */
  retryInitialization() {
    // 延迟重试初始化
    setTimeout(() => {
      console.log('重新初始化应用...')
      try {
        this.initializeUserData()
        if (isLoggedIn()) {
          this.initializeUserServices()
        }
      } catch (error) {
        console.error('重试初始化失败:', error)
        this.fallbackInitialization()
      }
    }, 2000)
  },

  /**
   * 更新未读通知数
   */
  updateNotificationBadge() {
    try {
      updateTabBarBadge().catch(err => {
        console.error('更新未读通知数失败:', err)
      })
    } catch (error) {
      console.error('更新通知徽章失败:', error)
    }
  }
})
