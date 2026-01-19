// pages/index/index.js
const { getHomeFeed } = require('../../api/common')
const { isSuccess, getData, getErrorMessage } = require('../../utils/response')

Page({
  data: {
    // Tab状态
    activeTab: 'recommend',
    
    // 内容列表
    items: [],
    
    // 分页
    page: 1,
    pageSize: 20,
    total: 0,
    hasMore: true,
    
    // 加载状态
    loading: false,
    refreshing: false,
    
    // 空状态
    emptyText: '暂无内容',
    showRetry: false
  },

  onLoad(options) {
    // 页面加载时获取内容
    this.loadContent()
  },

  onShow() {
    // 页面显示时刷新（如果需要）
  },

  /**
   * 切换Tab
   */
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    if (tab === this.data.activeTab) return
    
    this.setData({
      activeTab: tab,
      items: [],
      page: 1,
      hasMore: true,
      showRetry: false
    })
    
    this.loadContent()
  },

  /**
   * 加载内容
   */
  async loadContent() {
    if (this.data.loading || !this.data.hasMore) return
    
    this.setData({ loading: true })

    try {
      const response = await getHomeFeed({
        tab: this.data.activeTab,
        page: this.data.page,
        page_size: this.data.pageSize
      })

      if (isSuccess(response)) {
        const data = getData(response)
        const newItems = this.data.page === 1 ? data.items : [...this.data.items, ...data.items]
        
        this.setData({
          items: newItems,
          total: data.total,
          hasMore: newItems.length < data.total,
          emptyText: '暂无内容',
          showRetry: false
        })
      } else {
        // 请求失败
        if (this.data.items.length === 0) {
          this.setData({
            emptyText: getErrorMessage(response),
            showRetry: true
          })
        } else {
          wx.showToast({
            title: getErrorMessage(response),
            icon: 'none'
          })
        }
      }
    } catch (error) {
      console.error('加载内容失败:', error)
      
      if (this.data.items.length === 0) {
        this.setData({
          emptyText: '网络请求失败',
          showRetry: true
        })
      } else {
        wx.showToast({
          title: '网络请求失败',
          icon: 'none'
        })
      }
    } finally {
      this.setData({ 
        loading: false,
        refreshing: false
      })
    }
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.setData({
      page: 1,
      items: [],
      hasMore: true,
      refreshing: true,
      showRetry: false
    })
    this.loadContent()
  },

  /**
   * 上拉加载更多
   */
  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.setData({
        page: this.data.page + 1
      })
      this.loadContent()
    }
  },

  /**
   * 重试
   */
  handleRetry() {
    this.setData({
      page: 1,
      items: [],
      hasMore: true,
      showRetry: false
    })
    this.loadContent()
  }
})
