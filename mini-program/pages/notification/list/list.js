/**
 * 通知中心页面
 */

const { getNotificationList, markAsRead, markAllAsRead } = require('../../../api/notification')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { formatTime } = require('../../../utils/format')
const { updateTabBarBadge } = require('../../../utils/notification')
const { isLoggedIn } = require('../../../utils/auth')
const { getUserAvatarUrl } = require('../../../utils/image')

Page({
  data: {
    // Tab相关
    activeTab: 'all', // all, interaction, system
    tabs: [
      { key: 'all', label: '全部' },
      { key: 'interaction', label: '互动' },
      { key: 'system', label: '系统' }
    ],
    
    // 通知列表
    notifications: [],
    page: 1,
    pageSize: 20,
    total: 0,
    unreadCount: 0,
    hasMore: true,
    loading: false,
    
    // 空状态
    isEmpty: false
  },

  onLoad() {
    // 检查登录状态
    if (!isLoggedIn()) {
      wx.showModal({
        title: '提示',
        content: '请先登录查看通知',
        confirmText: '去登录',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            wx.redirectTo({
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
    
    this.loadNotifications()
  },

  onShow() {
    // 检查登录状态
    if (!isLoggedIn()) {
      return
    }
    
    // 每次显示页面时刷新未读数量
    this.loadNotifications()
  },

  /**
   * 切换Tab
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
   * 加载通知列表
   */
  async loadNotifications() {
    if (this.data.loading || !this.data.hasMore) return
    
    this.setData({ loading: true })
    
    try {
      // 构建查询参数
      const params = {
        page: this.data.page,
        page_size: this.data.pageSize
      }
      
      // 根据Tab添加类型筛选
      if (this.data.activeTab === 'interaction') {
        // 互动类型：点赞、评论、回复、关注等
        params.type = 'like,comment,reply,follow,answer'
      } else if (this.data.activeTab === 'system') {
        // 系统类型：系统通知、审核通知等
        params.type = 'system,audit'
      }
      
      const response = await getNotificationList(params)
      
      if (isSuccess(response)) {
        const data = getData(response)
        const newNotifications = this.data.page === 1 
          ? data.items 
          : [...this.data.notifications, ...data.items]
        
        // 格式化时间并处理头像
        const formattedNotifications = newNotifications.map(item => ({
          ...item,
          formatted_time: formatTime(item.created_at),
          senderAvatarUrl: item.sender ? getUserAvatarUrl(item.sender) : ''
        }))
        
        this.setData({
          notifications: formattedNotifications,
          total: data.total,
          unreadCount: data.unread_count || 0,
          hasMore: formattedNotifications.length < data.total,
          isEmpty: formattedNotifications.length === 0
        })
        
        // 更新全局未读数量
        getApp().globalData.unreadNotificationCount = data.unread_count || 0
        
        // 更新Tab栏徽标
        updateTabBarBadge()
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
   * 点击通知项
   */
  async handleNotificationTap(e) {
    const notification = e.currentTarget.dataset.notification
    
    // 标记为已读
    if (notification.status === 'unread') {
      await this.markNotificationAsRead(notification.id)
    }
    
    // 跳转到相关内容
    if (notification.link) {
      this.navigateToContent(notification)
    }
  },

  /**
   * 标记通知为已读
   */
  async markNotificationAsRead(notificationId) {
    try {
      const response = await markAsRead(notificationId)
      
      if (isSuccess(response)) {
        // 更新本地状态
        const notifications = this.data.notifications.map(item => {
          if (item.id === notificationId) {
            return { ...item, status: 'read' }
          }
          return item
        })
        
        this.setData({
          notifications,
          unreadCount: Math.max(0, this.data.unreadCount - 1)
        })
        
        // 更新全局未读数量
        getApp().globalData.unreadNotificationCount = Math.max(0, this.data.unreadCount - 1)
        
        // 更新Tab栏徽标
        updateTabBarBadge()
      }
    } catch (error) {
      console.error('标记已读失败:', error)
    }
  },

  /**
   * 跳转到相关内容
   */
  navigateToContent(notification) {
    const { notification_type, link } = notification
    
    // 根据通知类型和链接跳转
    if (link) {
      // 解析链接，跳转到对应页面
      // 链接格式示例: /pages/blog/detail/detail?id=123
      wx.navigateTo({
        url: link,
        fail: () => {
          wx.showToast({
            title: '页面不存在',
            icon: 'none'
          })
        }
      })
    }
  },

  /**
   * 全部标记为已读
   */
  async handleMarkAllAsRead() {
    if (this.data.unreadCount === 0) {
      wx.showToast({
        title: '没有未读通知',
        icon: 'none'
      })
      return
    }
    
    wx.showModal({
      title: '确认操作',
      content: '确定要将所有通知标记为已读吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '处理中...' })
            
            const response = await markAllAsRead()
            
            if (isSuccess(response)) {
              // 更新本地状态
              const notifications = this.data.notifications.map(item => ({
                ...item,
                status: 'read'
              }))
              
              this.setData({
                notifications,
                unreadCount: 0
              })
              
              // 更新全局未读数量
              getApp().globalData.unreadNotificationCount = 0
              
              // 更新Tab栏徽标
              updateTabBarBadge()
              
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
            console.error('标记失败:', error)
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
  onPullDownRefresh() {
    this.setData({
      page: 1,
      notifications: [],
      hasMore: true
    })
    
    this.loadNotifications().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  /**
   * 上拉加载更多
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
   * 获取通知类型图标
   */
  getNotificationIcon(type) {
    const iconMap = {
      'like': '❤️',
      'comment': '💬',
      'reply': '↩️',
      'answer': '✍️',
      'follow': '👤',
      'subscribe': '📢',
      'system': '🔔',
      'audit': '✅'
    }
    return iconMap[type] || '📬'
  }
})
