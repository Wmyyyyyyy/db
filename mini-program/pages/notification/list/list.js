// pages/notification/list/list.js
const { 
  getNotificationList, 
  getUnreadCount, 
  markAsRead, 
  markAllAsRead,
  clearReadNotifications 
} = require('../../../api/notification')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { formatRelativeTime } = require('../../../utils/helpers')

Page({
  data: {
    notifications: [],
    filterType: 'all', // all: 全部, unread: 未读
    page: 1,
    pageSize: 20,
    hasMore: true,
    loading: false,
    unreadCount: 0
  },

  onLoad() {
    this.loadNotifications()
    this.loadUnreadCount()
  },

  onShow() {
    // 刷新未读数
    this.loadUnreadCount()
  },

  /**
   * 加载通知列表
   */
  async loadNotifications(refresh = false) {
    if (this.data.loading) return
    
    if (refresh) {
      this.setData({
        page: 1,
        notifications: [],
        hasMore: true
      })
    }
    
    this.setData({ loading: true })
    
    try {
      const params = {
        page: this.data.page,
        page_size: this.data.pageSize
      }
      
      if (this.data.filterType === 'unread') {
        params.status = 'unread'
      }
      
      const response = await getNotificationList(params)
      
      if (isSuccess(response)) {
        const data = getData(response)
        const notifications = (data.items || []).map(item => ({
          ...item,
          created_at: formatRelativeTime(item.created_at),
          icon: this.getNotificationIcon(item.type)
        }))
        
        this.setData({
          notifications: refresh ? notifications : [...this.data.notifications, ...notifications],
          hasMore: notifications.length >= this.data.pageSize
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载通知列表失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 加载未读数
   */
  async loadUnreadCount() {
    try {
      const response = await getUnreadCount()
      if (isSuccess(response)) {
        const data = getData(response)
        this.setData({
          unreadCount: data.count || 0
        })
      }
    } catch (error) {
      console.error('加载未读数失败:', error)
    }
  },

  /**
   * 获取通知图标
   */
  getNotificationIcon(type) {
    const iconMap = {
      'like': '❤️',
      'comment': '💬',
      'follow': '👤',
      'collect': '⭐',
      'system': '📢',
      'mention': '@',
      'reply': '↩️'
    }
    return iconMap[type] || '🔔'
  },

  /**
   * 切换筛选
   */
  changeFilter(e) {
    const type = e.currentTarget.dataset.type
    if (type === this.data.filterType) return
    
    this.setData({ filterType: type })
    this.loadNotifications(true)
  },

  /**
   * 全部标记为已读
   */
  async markAllAsRead() {
    if (this.data.unreadCount === 0) {
      wx.showToast({
        title: '没有未读通知',
        icon: 'none'
      })
      return
    }
    
    try {
      wx.showLoading({ title: '处理中...' })
      
      const response = await markAllAsRead()
      
      if (isSuccess(response)) {
        wx.showToast({
          title: '已全部标记为已读',
          icon: 'success'
        })
        
        // 刷新列表
        this.loadNotifications(true)
        this.loadUnreadCount()
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('标记已读失败:', error)
      wx.showToast({
        title: '操作失败',
        icon: 'none'
      })
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 清空已读通知
   */
  async clearRead() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空所有已读通知吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '处理中...' })
            
            const response = await clearReadNotifications()
            
            if (isSuccess(response)) {
              wx.showToast({
                title: '清空成功',
                icon: 'success'
              })
              
              // 刷新列表
              this.loadNotifications(true)
            } else {
              wx.showToast({
                title: getErrorMessage(response),
                icon: 'none'
              })
            }
          } catch (error) {
            console.error('清空失败:', error)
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
   * 处理通知点击
   */
  async handleNotificationTap(e) {
    const notification = e.currentTarget.dataset.notification
    
    // 标记为已读
    if (!notification.is_read) {
      try {
        await markAsRead(notification.id)
        
        // 更新本地数据
        const notifications = this.data.notifications.map(item => {
          if (item.id === notification.id) {
            return { ...item, is_read: true }
          }
          return item
        })
        
        this.setData({ notifications })
        this.loadUnreadCount()
      } catch (error) {
        console.error('标记已读失败:', error)
      }
    }
    
    // 跳转到对应页面
    this.navigateToTarget(notification)
  },

  /**
   * 根据通知类型跳转
   */
  navigateToTarget(notification) {
    const { target_type, target_id } = notification
    
    switch (target_type) {
      case 'blog':
        wx.navigateTo({
          url: `/pages/blog/detail/detail?id=${target_id}`
        })
        break
      case 'question':
        wx.navigateTo({
          url: `/subpages/qa/detail/detail?id=${target_id}`
        })
        break
      case 'user':
        wx.navigateTo({
          url: `/pages/user/profile/profile?id=${target_id}`
        })
        break
      default:
        // 不跳转
        break
    }
  },

  /**
   * 加载更多
   */
  loadMore() {
    if (!this.data.hasMore || this.data.loading) return
    
    this.setData({
      page: this.data.page + 1
    })
    this.loadNotifications()
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.loadNotifications(true)
    this.loadUnreadCount()
    setTimeout(() => {
      wx.stopPullDownRefresh()
    }, 1000)
  },

  /**
   * 触底加载
   */
  onReachBottom() {
    this.loadMore()
  }
})
