// subpages/column/detail/detail.js

const { getColumnDetail, getColumnPosts, subscribeColumn, unsubscribeColumn } = require('../../../api/column')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { isLoggedIn, getCurrentUser } = require('../../../utils/auth')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    columnId: null,
    column: null,
    posts: [],
    
    // 分页相关
    page: 1,
    pageSize: 20,
    total: 0,
    hasMore: true,
    
    // 状态控制
    loading: false,
    postsLoading: false,
    subscribing: false,
    
    // 用户信息
    currentUser: null,
    isLoggedIn: false,
    isSubscribed: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('Column Detail onLoad:', options)
    
    if (!options.id) {
      wx.showToast({
        title: '专栏ID不能为空',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }

    this.setData({
      columnId: parseInt(options.id),
      currentUser: getCurrentUser(),
      isLoggedIn: isLoggedIn()
    })

    this.loadColumnDetail()
    this.loadColumnPosts()
  },

  /**
   * 加载专栏详情
   */
  async loadColumnDetail() {
    this.setData({ loading: true })

    try {
      const response = await getColumnDetail(this.data.columnId)
      
      if (isSuccess(response)) {
        const column = getData(response)
        this.setData({ 
          column,
          isSubscribed: column.is_subscribed || false
        })
        
        // 设置页面标题
        wx.setNavigationBarTitle({
          title: column.name.length > 10 ? column.name.substring(0, 10) + '...' : column.name
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载专栏详情失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 加载专栏文章列表
   */
  async loadColumnPosts(isRefresh = false) {
    if (this.data.postsLoading || (!this.data.hasMore && !isRefresh)) return

    this.setData({ postsLoading: true })

    const page = isRefresh ? 1 : this.data.page

    try {
      const response = await getColumnPosts(this.data.columnId, {
        page,
        page_size: this.data.pageSize
      })

      if (isSuccess(response)) {
        const data = getData(response)
        const newPosts = isRefresh ? data.items : [...this.data.posts, ...data.items]
        
        this.setData({
          posts: newPosts,
          total: data.total,
          page: data.page,
          hasMore: newPosts.length < data.total
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载专栏文章失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ postsLoading: false })
    }
  },

  /**
   * 订阅/取消订阅专栏
   */
  async toggleSubscription() {
    if (!this.data.isLoggedIn) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    if (this.data.subscribing) return

    this.setData({ subscribing: true })

    try {
      const response = this.data.isSubscribed 
        ? await unsubscribeColumn(this.data.columnId)
        : await subscribeColumn(this.data.columnId)

      if (isSuccess(response)) {
        const newSubscribed = !this.data.isSubscribed
        this.setData({ 
          isSubscribed: newSubscribed,
          column: {
            ...this.data.column,
            subscriber_count: this.data.column.subscriber_count + (newSubscribed ? 1 : -1)
          }
        })
        
        wx.showToast({
          title: newSubscribed ? '订阅成功' : '取消订阅成功',
          icon: 'success'
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('订阅操作失败:', error)
      wx.showToast({
        title: '操作失败',
        icon: 'none'
      })
    } finally {
      this.setData({ subscribing: false })
    }
  },

  /**
   * 点击文章项
   */
  onPostTap(e) {
    const postId = e.currentTarget.dataset.postId
    if (postId) {
      wx.navigateTo({
        url: `/subpages/blog/detail/detail?id=${postId}`
      })
    }
  },

  /**
   * 点击用户头像
   */
  onUserTap(e) {
    const userId = e.currentTarget.dataset.userId
    if (userId) {
      wx.navigateTo({
        url: `/subpages/user/profile/profile?id=${userId}`
      })
    }
  },

  /**
   * 复制专栏链接
   */
  copyColumnLink() {
    const link = `pages/column/detail?id=${this.data.columnId}`
    wx.setClipboardData({
      data: link,
      success: () => {
        wx.showToast({
          title: '链接已复制',
          icon: 'success'
        })
      }
    })
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {
    this.loadColumnDetail()
    this.loadColumnPosts(true)
    wx.stopPullDownRefresh()
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {
    if (this.data.hasMore) {
      this.setData({
        page: this.data.page + 1
      })
      this.loadColumnPosts()
    }
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    const column = this.data.column
    return {
      title: column ? column.name : '专栏详情',
      path: `/subpages/column/detail/detail?id=${this.data.columnId}`,
      imageUrl: column && column.cover_image ? column.cover_image : ''
    }
  }
})