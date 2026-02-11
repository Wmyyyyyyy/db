/**
 * 登录设备管理页面
 */

const { getUserSessions, revokeSession, revokeAllSessions } = require('../../../api/user')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')

Page({
  data: {
    sessions: [],
    loading: false,
    isEmpty: false
  },

  onLoad() {
    this.loadSessions()
  },

  onShow() {
    // 每次显示页面时刷新会话列表
    this.loadSessions()
  },

  /**
   * 加载会话列表
   */
  async loadSessions() {
    this.setData({ loading: true })

    try {
      const response = await getUserSessions()
      
      if (isSuccess(response)) {
        const data = getData(response)
        const sessions = data.sessions || []
        
        this.setData({
          sessions: sessions,
          isEmpty: sessions.length === 0,
          loading: false
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none',
          duration: 2000
        })
        this.setData({ loading: false })
      }
    } catch (error) {
      console.error('加载会话列表失败:', error)
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none',
        duration: 2000
      })
      this.setData({ loading: false })
    }
  },

  /**
   * 撤销单个会话
   */
  async revokeSession(e) {
    const sessionId = e.currentTarget.dataset.id
    const deviceName = e.currentTarget.dataset.name

    // 确认对话框
    const result = await wx.showModal({
      title: '确认撤销',
      content: `确定要撤销"${deviceName}"的登录吗？该设备将需要重新登录。`,
      confirmText: '确定撤销',
      cancelText: '取消',
      confirmColor: '#ff4d4f'
    })

    if (!result.confirm) return

    wx.showLoading({ title: '处理中...' })

    try {
      const response = await revokeSession(sessionId)
      
      if (isSuccess(response)) {
        wx.showToast({
          title: '撤销成功',
          icon: 'success',
          duration: 2000
        })
        
        // 刷新会话列表
        setTimeout(() => {
          this.loadSessions()
        }, 500)
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none',
          duration: 2000
        })
      }
    } catch (error) {
      console.error('撤销会话失败:', error)
      wx.showToast({
        title: '撤销失败，请重试',
        icon: 'none',
        duration: 2000
      })
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 撤销所有其他会话
   */
  async revokeAllSessions() {
    // 确认对话框
    const result = await wx.showModal({
      title: '确认撤销',
      content: '确定要撤销所有其他设备的登录吗？这些设备将需要重新登录。',
      confirmText: '确定撤销',
      cancelText: '取消',
      confirmColor: '#ff4d4f'
    })

    if (!result.confirm) return

    wx.showLoading({ title: '处理中...' })

    try {
      const response = await revokeAllSessions()
      
      if (isSuccess(response)) {
        const data = getData(response)
        const count = data.revoked_count || 0
        
        wx.showToast({
          title: `已撤销 ${count} 个设备`,
          icon: 'success',
          duration: 2000
        })
        
        // 刷新会话列表
        setTimeout(() => {
          this.loadSessions()
        }, 500)
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none',
          duration: 2000
        })
      }
    } catch (error) {
      console.error('撤销所有会话失败:', error)
      wx.showToast({
        title: '撤销失败，请重试',
        icon: 'none',
        duration: 2000
      })
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 格式化时间（相对时间）
   */
  formatTime(dateStr) {
    if (!dateStr) return ''
    
    const now = new Date()
    const date = new Date(dateStr)
    const diff = Math.floor((now - date) / 1000)
    
    if (diff < 60) return '刚刚'
    if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`
    if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`
    if (diff < 604800) return `${Math.floor(diff / 86400)}天前`
    if (diff < 2592000) return `${Math.floor(diff / 604800)}周前`
    
    // 超过一个月，显示具体日期
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  },

  /**
   * 获取设备图标
   */
  getDeviceIcon(deviceType) {
    const icons = {
      'web': 'Web',
      'admin': '管',
      'miniprogram': '小'
    }
    return icons[deviceType] || '小'
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.loadSessions().then(() => {
      wx.stopPullDownRefresh()
    })
  }
})
