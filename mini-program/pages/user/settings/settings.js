/**
 * 设置页面
 */

const { getCurrentUserInfo } = require('../../../api/user')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { logout } = require('../../../utils/auth')
const { formatDate } = require('../../../utils/format')

Page({
  data: {
    userInfo: {},
    cacheSize: '0KB'
  },

  onLoad() {
    this.loadUserInfo()
    this.calculateCacheSize()
  },

  /**
   * 加载用户信息
   */
  async loadUserInfo() {
    try {
      const response = await getCurrentUserInfo()
      
      if (isSuccess(response)) {
        const userInfo = getData(response)
        this.setData({
          userInfo: userInfo
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载用户信息失败:', error)
    }
  },

  /**
   * 格式化日期
   */
  formatDate(dateStr) {
    if (!dateStr) return ''
    return formatDate(dateStr)
  },

  /**
   * 计算缓存大小
   */
  calculateCacheSize() {
    try {
      const res = wx.getStorageInfoSync()
      const sizeKB = res.currentSize
      let sizeStr = ''
      
      if (sizeKB < 1024) {
        sizeStr = sizeKB + 'KB'
      } else {
        sizeStr = (sizeKB / 1024).toFixed(2) + 'MB'
      }
      
      this.setData({
        cacheSize: sizeStr
      })
    } catch (error) {
      console.error('计算缓存大小失败:', error)
    }
  },

  /**
   * 跳转到编辑资料页面
   */
  goToEditProfile() {
    wx.navigateTo({
      url: '/pages/user/edit-profile/edit-profile'
    })
  },

  /**
   * 跳转到绑定页面
   */
  goToBind() {
    wx.navigateTo({
      url: '/pages/auth/bind/bind'
    })
  },

  /**
   * 清除缓存
   */
  clearCache() {
    wx.showModal({
      title: '清除缓存',
      content: '确定要清除缓存吗？',
      success: (res) => {
        if (res.confirm) {
          try {
            // 保留token和用户信息
            const token = wx.getStorageSync('token')
            const user = wx.getStorageSync('user')
            
            // 清除所有缓存
            wx.clearStorageSync()
            
            // 恢复token和用户信息
            if (token) {
              wx.setStorageSync('token', token)
            }
            if (user) {
              wx.setStorageSync('user', user)
            }
            
            wx.showToast({
              title: '清除成功',
              icon: 'success'
            })
            
            // 重新计算缓存大小
            this.calculateCacheSize()
          } catch (error) {
            console.error('清除缓存失败:', error)
            wx.showToast({
              title: '清除失败',
              icon: 'none'
            })
          }
        }
      }
    })
  },

  /**
   * 显示关于我们
   */
  showAbout() {
    wx.showModal({
      title: '关于我们',
      content: '静心启慧 - 中国传统文化社区博客平台\n\n心有所静，慧有所启',
      showCancel: false,
      confirmText: '知道了'
    })
  },

  /**
   * 退出登录
   */
  handleLogout() {
    wx.showModal({
      title: '退出登录',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          logout()
          wx.showToast({
            title: '已退出登录',
            icon: 'success'
          })
          
          // 跳转到登录页
          setTimeout(() => {
            wx.reLaunch({
              url: '/pages/auth/login/login'
            })
          }, 1500)
        }
      }
    })
  }
})
