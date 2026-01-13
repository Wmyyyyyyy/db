// app.js
import config from './config/index'

App({
  globalData: {
    userInfo: null,
    token: null,
    apiBaseUrl: config.apiBaseUrl,
  },
  
  onLaunch() {
    // 小程序启动时执行
    console.log('小程序启动')
    
    // 获取本地存储的token
    const token = wx.getStorageSync('token')
    if (token) {
      this.globalData.token = token
    }
  },
  
  onShow() {
    // 小程序显示时执行
  },
  
  onHide() {
    // 小程序隐藏时执行
  },
})
