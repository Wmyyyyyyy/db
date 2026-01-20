/**
 * 专栏详情页面
 */

const { getColumnDetail, getColumnPosts, subscribeColumn, unsubscribeColumn } = require('../../../api/column')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { isLoggedIn } = require('../../../utils/auth')
const { getUserAvatarUrl } = require('../../../utils/image')

Page({
  /**
   * 页面数据
   */
  data: {
    columnId: null,
    column: {},
    authorAvatarUrl: '',
    posts: [],
    page: 1,
    pageSize: 20,
    total: 0,
    loading: false,
    hasMore: true,
    subscribing: false
  },

  /**
   * 生命周期 - 页面加载
   */
  onLoad(options) {
    const columnId = parseInt(options.id)
    
    if (!columnId) {
      wx.showToast({
        title: '专栏ID无效',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }

    this.setData({ columnId })
    this.loadColumnDetail()
    this.loadColumnPosts()
  },

  /**
   * 加载专栏详情
   */
  async loadColumnDetail() {
    try {
      const response = await getColumnDetail(this.data.columnId)

      if (isSuccess(response)) {
        const column = getData(response)
        this.setData({ 
          column,
          authorAvatarUrl: column.author ? getUserAvatarUrl(column.author) : ''
        })
        
        // 更新页面标题
        wx.setNavigationBarTitle({
          title: column.name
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
    }
  },

  /**
   * 加载专栏文章列表
   */
  async loadColumnPosts() {
    if (this.data.loading || !this.data.hasMore) {
      return
    }

    this.setData({ loading: true })

    try {
      const response = await getColumnPosts(this.data.columnId, {
        page: this.data.page,
        page_size: this.data.pageSize
      })

      if (isSuccess(response)) {
        const data = getData(response)
        const newPosts = this.data.page === 1 
          ? data.items 
          : [...this.data.posts, ...data.items]

        this.setData({
          posts: newPosts,
          total: data.total,
          hasMore: newPosts.length < data.total
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载文章列表失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 处理订阅/取消订阅
   */
  async handleSubscribe() {
    // 检查登录状态
    if (!isLoggedIn()) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateTo({
          url: '/pages/auth/login/login'
        })
      }, 1500)
      return
    }

    if (this.data.subscribing) {
      return
    }

    this.setData({ subscribing: true })

    try {
      const isSubscribed = this.data.column.is_subscribed
      const response = isSubscribed 
        ? await unsubscribeColumn(this.data.columnId)
        : await subscribeColumn(this.data.columnId)

      if (isSuccess(response)) {
        // 更新订阅状态
        const newSubscriberCount = isSubscribed 
          ? this.data.column.subscriber_count - 1
          : this.data.column.subscriber_count + 1

        this.setData({
          'column.is_subscribed': !isSubscribed,
          'column.subscriber_count': newSubscriberCount
        })

        wx.showToast({
          title: isSubscribed ? '已取消订阅' : '订阅成功',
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
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.setData({
      page: 1,
      posts: [],
      hasMore: true
    })
    
    Promise.all([
      this.loadColumnDetail(),
      this.loadColumnPosts()
    ]).then(() => {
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
      this.loadColumnPosts()
    }
  },

  /**
   * 分享
   */
  onShareAppMessage() {
    return {
      title: `${this.data.column.name} - 静心启慧`,
      path: `/pages/column/detail/detail?id=${this.data.columnId}`
    }
  }
})
