// pages/message/message.js
const { isLoggedIn } = require('../../utils/auth')
const { getNotificationList, getUnreadCount, markAsRead, markAllAsRead } = require('../../api/notification')
const { isSuccess, getData, getErrorMessage } = require('../../utils/response')
const { formatRelativeTime } = require('../../utils/helpers')

Page({
  data: {
    activeTab: 'chat',
    
    // 聊天相关
    recentChats: [],
    unreadChatCount: 0,
    chatLoading: false,
    
    // 通知相关
    recentNotifications: [],
    unreadNotificationCount: 0,
    notificationLoading: false
  },

  onLoad(options) {
    // 检查登录状态
    if (!isLoggedIn()) {
      wx.showModal({
        title: '提示',
        content: '请先登录',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: '/pages/auth/login/login'
            })
          } else {
            wx.switchTab({
              url: '/pages/index/index'
            })
          }
        }
      })
      return
    }

    // 如果有tab参数，设置对应的tab
    if (options.tab) {
      this.setData({ activeTab: options.tab })
    }

    this.loadData()
  },

  onShow() {
    // 刷新数据
    if (isLoggedIn()) {
      this.loadData()
    }
  },

  /**
   * 加载数据
   */
  loadData() {
    this.loadUnreadCounts()
    
    if (this.data.activeTab === 'chat') {
      this.loadRecentChats()
    } else {
      this.loadRecentNotifications()
    }
  },

  /**
   * 切换Tab
   */
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    if (tab === this.data.activeTab) return
    
    this.setData({ activeTab: tab })
    
    // 加载对应数据
    if (tab === 'chat') {
      this.loadRecentChats()
    } else {
      this.loadRecentNotifications()
    }
  },

  /**
   * 加载未读数
   */
  async loadUnreadCounts() {
    try {
      // 加载通知未读数
      const response = await getUnreadCount()
      if (isSuccess(response)) {
        const data = getData(response)
        this.setData({
          unreadNotificationCount: data.count || 0
        })
      }
      
      // TODO: 加载聊天未读数
      // const chatResponse = await getChatUnreadCount()
      this.setData({
        unreadChatCount: 0
      })
    } catch (error) {
      console.error('加载未读数失败:', error)
    }
  },

  /**
   * 加载最近聊天
   */
  async loadRecentChats() {
    if (this.data.chatLoading) return
    
    this.setData({ chatLoading: true })
    
    try {
      // TODO: 调用聊天API
      // const response = await getChatList({ page: 1, page_size: 3 })
      
      // 模拟数据
      setTimeout(() => {
        this.setData({
          recentChats: [],
          chatLoading: false
        })
      }, 500)
    } catch (error) {
      console.error('加载聊天列表失败:', error)
      this.setData({ chatLoading: false })
    }
  },

  /**
   * 加载最近通知
   */
  async loadRecentNotifications() {
    if (this.data.notificationLoading) return
    
    this.setData({ notificationLoading: true })
    
    try {
      const response = await getNotificationList({
        page: 1,
        page_size: 5
      })
      
      if (isSuccess(response)) {
        const data = getData(response)
        const notifications = (data.items || []).map(item => ({
          ...item,
          created_at: formatRelativeTime(item.created_at),
          icon: this.getNotificationIcon(item.type)
        }))
        
        this.setData({
          recentNotifications: notifications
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
      this.setData({ notificationLoading: false })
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
   * 全部标记为已读
   */
  async markAllAsRead() {
    try {
      wx.showLoading({ title: '处理中...' })
      
      const response = await markAllAsRead()
      
      if (isSuccess(response)) {
        wx.showToast({
          title: '已全部标记为已读',
          icon: 'success'
        })
        
        // 刷新数据
        this.loadRecentNotifications()
        this.loadUnreadCounts()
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
   * 处理通知点击
   */
  async handleNotificationTap(e) {
    const notification = e.currentTarget.dataset.notification
    
    // 标记为已读
    if (!notification.is_read) {
      try {
        await markAsRead(notification.id)
        this.loadUnreadCounts()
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
    const { type, target_type, target_id } = notification
    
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
        // 跳转到通知列表
        this.goToNotificationList()
    }
  },

  /**
   * 跳转到聊天列表
   */
  goToChatList() {
    wx.navigateTo({
      url: '/pages/chat/list/list'
    })
  },

  /**
   * 跳转到聊天室
   */
  goToChatRoom(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/chat/room/room?id=${id}`
    })
  },

  /**
   * 跳转到通知列表
   */
  goToNotificationList() {
    wx.navigateTo({
      url: '/pages/notification/list/list'
    })
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.loadData()
    setTimeout(() => {
      wx.stopPullDownRefresh()
    }, 1000)
  }
})
