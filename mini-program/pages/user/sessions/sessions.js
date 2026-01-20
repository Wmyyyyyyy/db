// pages/user/sessions/sessions.js
const { userSyncManager } = require('../../../utils/user-sync')
const { formatDate } = require('../../../utils/format')
const { isLoggedIn } = require('../../../utils/auth')

Page({
  data: {
    sessions: [],
    loading: false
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
    
    this.loadSessions()
  },

  /**
   * 加载会话列表
   */
  async loadSessions() {
    this.setData({ loading: true })

    try {
      const sessions = await userSyncManager.getSessions()
      this.setData({
        sessions: sessions
      })
    } catch (error) {
      console.error('加载会话列表失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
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
   * 获取设备图标
   */
  getDeviceIcon(deviceType) {
    const icons = {
      'web': '💻',
      'admin': '🖥️',
      'miniprogram': '📱'
    }
    return icons[deviceType] || '📱'
  },

  /**
   * 撤销指定会话
   */
  revokeSession(e) {
    const sessionId = e.currentTarget.dataset.id
    const deviceName = e.currentTarget.dataset.name

    wx.showModal({
      title: '撤销会话',
      content: `确定要撤销 ${deviceName} 的登录吗？`,
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' })

          try {
            const success = await userSyncManager.revokeSession(sessionId)
            
            if (success) {
              wx.showToast({
                title: '撤销成功',
                icon: 'success'
              })
              
              // 重新加载列表
              this.loadSessions()
            } else {
              wx.showToast({
                title: '撤销失败',
                icon: 'none'
              })
            }
          } catch (error) {
            console.error('撤销会话失败:', error)
            wx.showToast({
              title: '操作失败',
              icon: 'none'
            })
          } finally {
            wx.hideLoading()
          }
        }
      }
    })
  },

  /**
   * 撤销所有其他会话
   */
  revokeAllSessions() {
    wx.showModal({
      title: '撤销所有会话',
      content: '确定要撤销所有其他设备的登录吗？',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' })

          try {
            const success = await userSyncManager.revokeAllSessions()
            
            if (success) {
              wx.showToast({
                title: '撤销成功',
                icon: 'success'
              })
              
              // 重新加载列表
              this.loadSessions()
            } else {
              wx.showToast({
                title: '撤销失败',
                icon: 'none'
              })
            }
          } catch (error) {
            console.error('撤销所有会话失败:', error)
            wx.showToast({
              title: '操作失败',
              icon: 'none'
            })
          } finally {
            wx.hideLoading()
          }
        }
      }
    })
  }
})
