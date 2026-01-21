/**
 * 设置页面
 */

const { getCurrentUserInfo } = require('../../../api/user')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { logout, isLoggedIn } = require('../../../utils/auth')
const { formatDate } = require('../../../utils/format')
const { getUserAvatarUrl } = require('../../../utils/image')

Page({
  data: {
    userInfo: {},
    userAvatarUrl: '',
    cacheSize: '0KB',
    
    // 通知设置
    notificationEnabled: true,
    commentNotificationEnabled: true,
    likeNotificationEnabled: true
  },

  onLoad() {
    // 检查登录状态
    if (!isLoggedIn()) {
      wx.showModal({
        title: '提示',
        content: '请先登录',
        confirmText: '去登录',
        showCancel: false,
        success: (res) => {
          if (res.confirm) {
            wx.redirectTo({
              url: '/pages/auth/login/login'
            })
          }
        }
      })
      return
    }
    
    this.loadUserInfo()
    this.calculateCacheSize()
    this.loadNotificationSettings()
  },

  onShow() {
    // 检查登录状态
    if (!isLoggedIn()) {
      wx.showModal({
        title: '提示',
        content: '登录已过期，请重新登录',
        confirmText: '去登录',
        showCancel: false,
        success: (res) => {
          if (res.confirm) {
            wx.redirectTo({
              url: '/pages/auth/login/login'
            })
          }
        }
      })
      return
    }
    
    // 每次显示时刷新用户信息
    this.loadUserInfo()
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
          userInfo: userInfo,
          userAvatarUrl: getUserAvatarUrl(userInfo)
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
   * 加载通知设置
   */
  loadNotificationSettings() {
    try {
      const notificationEnabled = wx.getStorageSync('notificationEnabled')
      const commentNotificationEnabled = wx.getStorageSync('commentNotificationEnabled')
      const likeNotificationEnabled = wx.getStorageSync('likeNotificationEnabled')
      
      this.setData({
        notificationEnabled: notificationEnabled !== false,
        commentNotificationEnabled: commentNotificationEnabled !== false,
        likeNotificationEnabled: likeNotificationEnabled !== false
      })
    } catch (error) {
      console.error('加载通知设置失败:', error)
    }
  },

  /**
   * 跳转到编辑资料页面
   */
  goToEditProfile() {
    wx.navigateTo({
      url: '/subpages/user/edit-profile/edit-profile'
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
   * 跳转到会话管理页面
   */
  goToSessions() {
    wx.navigateTo({
      url: '/pages/user/sessions/sessions'
    })
  },

  /**
   * 跳转到我的博客
   */
  goToMyBlogs() {
    const userId = this.data.userInfo.id
    if (userId) {
      wx.navigateTo({
        url: `/pages/user/my-content/my-content?type=blog&userId=${userId}`
      })
    }
  },

  /**
   * 跳转到我的问答
   */
  goToMyQuestions() {
    const userId = this.data.userInfo.id
    if (userId) {
      wx.navigateTo({
        url: `/pages/user/my-content/my-content?type=question&userId=${userId}`
      })
    }
  },

  /**
   * 跳转到我的动态
   */
  goToMyDynamics() {
    const userId = this.data.userInfo.id
    if (userId) {
      wx.navigateTo({
        url: `/pages/user/my-content/my-content?type=dynamic&userId=${userId}`
      })
    }
  },

  /**
   * 跳转到我的收藏
   */
  goToMyCollections() {
    wx.navigateTo({
      url: '/pages/user/collections/collections'
    })
  },

  /**
   * 通知开关变化
   */
  onNotificationChange(e) {
    const enabled = e.detail.value
    this.setData({
      notificationEnabled: enabled
    })
    wx.setStorageSync('notificationEnabled', enabled)
    
    wx.showToast({
      title: enabled ? '已开启系统通知' : '已关闭系统通知',
      icon: 'none'
    })
  },

  /**
   * 评论通知开关变化
   */
  onCommentNotificationChange(e) {
    const enabled = e.detail.value
    this.setData({
      commentNotificationEnabled: enabled
    })
    wx.setStorageSync('commentNotificationEnabled', enabled)
    
    wx.showToast({
      title: enabled ? '已开启评论通知' : '已关闭评论通知',
      icon: 'none'
    })
  },

  /**
   * 点赞通知开关变化
   */
  onLikeNotificationChange(e) {
    const enabled = e.detail.value
    this.setData({
      likeNotificationEnabled: enabled
    })
    wx.setStorageSync('likeNotificationEnabled', enabled)
    
    wx.showToast({
      title: enabled ? '已开启点赞通知' : '已关闭点赞通知',
      icon: 'none'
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
            const notificationEnabled = wx.getStorageSync('notificationEnabled')
            const commentNotificationEnabled = wx.getStorageSync('commentNotificationEnabled')
            const likeNotificationEnabled = wx.getStorageSync('likeNotificationEnabled')
            
            // 清除所有缓存
            wx.clearStorageSync()
            
            // 恢复重要数据
            if (token) {
              wx.setStorageSync('token', token)
            }
            if (user) {
              wx.setStorageSync('user', user)
            }
            wx.setStorageSync('notificationEnabled', notificationEnabled)
            wx.setStorageSync('commentNotificationEnabled', commentNotificationEnabled)
            wx.setStorageSync('likeNotificationEnabled', likeNotificationEnabled)
            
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
   * 检查更新
   */
  checkUpdate() {
    const updateManager = wx.getUpdateManager()
    
    updateManager.onCheckForUpdate((res) => {
      if (res.hasUpdate) {
        wx.showModal({
          title: '发现新版本',
          content: '发现新版本，是否下载更新？',
          success: (modalRes) => {
            if (modalRes.confirm) {
              updateManager.onUpdateReady(() => {
                wx.showModal({
                  title: '更新提示',
                  content: '新版本已准备好，是否重启应用？',
                  success: (restartRes) => {
                    if (restartRes.confirm) {
                      updateManager.applyUpdate()
                    }
                  }
                })
              })
              
              updateManager.onUpdateFailed(() => {
                wx.showToast({
                  title: '更新失败',
                  icon: 'none'
                })
              })
            }
          }
        })
      } else {
        wx.showToast({
          title: '已是最新版本',
          icon: 'none'
        })
      }
    })
  },

  /**
   * 显示关于我们
   */
  showAbout() {
    wx.showModal({
      title: '关于我们',
      content: '静心启慧 - 中国传统文化社区博客平台\n\n心有所静，慧有所启\n\n版本：1.0.0',
      showCancel: false,
      confirmText: '知道了'
    })
  },

  /**
   * 显示隐私政策
   */
  showPrivacy() {
    wx.navigateTo({
      url: '/pages/agreement/privacy/privacy'
    })
  },

  /**
   * 显示用户协议
   */
  showTerms() {
    wx.navigateTo({
      url: '/pages/agreement/terms/terms'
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
