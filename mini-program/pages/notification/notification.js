// pages/notification/notification.js
const { getNotifications, markAsRead, markAllAsRead } = require('../../api/notification')
const { isSuccess, getData, getErrorMessage } = require('../../utils/response')
const websocket = require('../../utils/websocket')

Page({
  data: {
    notifications: [],
    page: 1,
    pageSize: 20,
    total: 0,
    loading: false,
    hasMore: true,
    unreadCount: 0,
    activeTab: 'all', // all, unread, read
    refreshing: false
  },

  onLoad() {
    this.loadNotifications()
    this.setupWebSocket()
  },

  onShow() {
    // 页面显示时刷新未读数
    this.updateUnreadCount()
  },

  onUnload() {
    // 页面卸载时清理 WebSocket 监听
    this.cleanupWebSocket()
  },

  /**
   * 设置 WebSocket 实时通知
   */
  setupWebSocket() {
    const token = wx.getStorageSync('token')
    if (!token) return

    // 确保 WebSocket 已连接
    if (!websocket.isConnected()) {
      websocket.connect(token, 'notifications')
    }

    // 监听新通知
    websocket.on('notification.new', (data) => {
      console.log('📨 收到新通知:', data)
      
      // 添加到通知列表顶部
      const notifications = [data, ...this.data.notifications]
      this.setData({
        notifications,
        unreadCount: this.data.unreadCount + 1
      })

      // 显示提示
      if (data.title) {
        wx.showToast({
          title: data.title,
          icon: 'none',
          duration: 2000
        })
      }

      // 震动反馈
      wx.vibrateShort({
        type: 'light'
      })
    })

    // 监听未读数更新
    websocket.on('notification.count', (data) => {
      console.log('🔔 未读数更新:', data.unread_count)
      this.setData({
        unreadCount: data.unread_count
      })
    })
  },

  /**
   * 清理 WebSocket 监听
   */
  cleanupWebSocket() {
    websocket.off('notification.new')
    websocket.off('notification.count')
  },

  /**
   * 加载通知列表
   */
  async loadNotifications() {
    if (this.data.loading || !this.data.hasMore) return

    this.setData({ loading: true })

    try {
      const params = {
        page: this.data.page,
        page_size: this.data.pageSize
      }

      // 根据选项卡筛选
      if (this.data.activeTab === 'unread') {
        params.is_read = false
      } else if (this.data.activeTab === 'read') {
        params.is_read = true
      }

      const response = await getNotifications(params)

      if (isSuccess(response)) {
        const data = getData(response)
        const newNotifications = this.data.page === 1 
          ? data.items 
          : [...this.data.notifications, ...data.items]

        this.setData({
          notifications: newNotifications,
          total: data.total,
          hasMore: newNotifications.length < data.total,
          unreadCount: data.unread_count || 0
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载通知失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 更新未读数
   */
  async updateUnreadCount() {
    try {
      const response = await getNotifications({ page: 1, page_size: 1 })
      if (isSuccess(response)) {
        const data = getData(response)
        this.setData({
          unreadCount: data.unread_count || 0
        })
      }
    } catch (error) {
      console.error('更新未读数失败:', error)
    }
  },

  /**
   * 切换选项卡
   */
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    if (tab === this.data.activeTab) return

    this.setData({
      activeTab: tab,
      page: 1,
      notifications: [],
      hasMore: true
    })

    this.loadNotifications()
  },

  /**
   * 点击通知项
   */
  async handleNotificationClick(e) {
    const notification = e.currentTarget.dataset.notification

    // 标记为已读
    if (!notification.is_read) {
      try {
        await markAsRead(notification.id)
        
        // 更新本地状态
        const notifications = this.data.notifications.map(item => {
          if (item.id === notification.id) {
            return { ...item, is_read: true }
          }
          return item
        })

        this.setData({
          notifications,
          unreadCount: Math.max(0, this.data.unreadCount - 1)
        })
      } catch (error) {
        console.error('标记已读失败:', error)
      }
    }

    // 跳转到相关内容
    this.navigateToContent(notification)
  },

  /**
   * 跳转到相关内容
   */
  navigateToContent(notification) {
    const { content_type, content_id } = notification

    if (!content_type || !content_id) return

    const routeMap = {
      'blog': `/subpages/blog/detail/detail?id=${content_id}`,
      'question': `/subpages/qa/detail/detail?id=${content_id}`,
      'answer': `/subpages/qa/detail/detail?id=${content_id}`,
      'comment': `/subpages/blog/detail/detail?id=${content_id}`,
      'dynamic': `/subpages/dynamic/detail/detail?id=${content_id}`,
      'user': `/subpages/user/profile/profile?id=${content_id}`
    }

    const url = routeMap[content_type]
    if (url) {
      wx.navigateTo({ url })
    }
  },

  /**
   * 标记全部已读
   */
  async handleMarkAllRead() {
    wx.showModal({
      title: '确认操作',
      content: '确定要标记全部通知为已读吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '处理中...' })
            
            const response = await markAllAsRead()
            
            if (isSuccess(response)) {
              // 更新本地状态
              const notifications = this.data.notifications.map(item => ({
                ...item,
                is_read: true
              }))

              this.setData({
                notifications,
                unreadCount: 0
              })

              wx.showToast({
                title: '已全部标记为已读',
                icon: 'success'
              })
            } else {
              wx.showToast({
                title: getErrorMessage(response),
                icon: 'none'
              })
            }
          } catch (error) {
            console.error('标记全部已读失败:', error)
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
   * 下拉刷新
   */
  async onPullDownRefresh() {
    this.setData({
      page: 1,
      notifications: [],
      hasMore: true,
      refreshing: true
    })

    await this.loadNotifications()
    
    this.setData({ refreshing: false })
    wx.stopPullDownRefresh()
  },

  /**
   * 触底加载更多
   */
  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.setData({
        page: this.data.page + 1
      })
      this.loadNotifications()
    }
  },

  /**
   * 格式化时间
   */
  formatTime(timestamp) {
    const now = new Date()
    const time = new Date(timestamp)
    const diff = Math.floor((now - time) / 1000)

    if (diff < 60) return '刚刚'
    if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`
    if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`
    if (diff < 604800) return `${Math.floor(diff / 86400)}天前`
    return time.toLocaleDateString('zh-CN')
  }
})
