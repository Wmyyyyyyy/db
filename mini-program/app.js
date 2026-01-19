// app.js
import config from './config/index'
const { updateTabBarBadge } = require('./utils/notification')
const { isLoggedIn } = require('./utils/auth')

App({
  globalData: {
    userInfo: null,
    token: null,
    apiBaseUrl: config.apiBaseUrl,
  },
  
  onLaunch() {
    // 小程序启动时执行
    console.log('小程序启动')
    
    // 获取本地存储的token和用户信息
    const token = wx.getStorageSync('token')
    const userInfo = wx.getStorageSync('userInfo')
    
    if (token) {
      this.globalData.token = token
    }
    
    if (userInfo) {
      this.globalData.userInfo = userInfo
    }

    // 如果已登录，更新未读通知数
    if (isLoggedIn()) {
      this.updateNotificationBadge()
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

  /**
   * 更新未读通知数
   */
  updateNotificationBadge() {
    updateTabBarBadge().catch(err => {
      console.error('更新未读通知数失败:', err)
    })
  }
})
