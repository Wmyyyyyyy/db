const { getDynamicFeed } = require('../../../api/dynamic')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { isLoggedIn } = require('../../../utils/auth')
const { formatItems } = require('../../../utils/data-formatter')

Page({
  data: {
    activeTab: 'all',
    dynamics: [],
    page: 1,
    pageSize: 20,
    total: 0,
    loading: false,
    refreshing: false,
    hasMore: true
  },

  onLoad(options) {
    // 如果有tab参数，设置对应的tab
    if (options.tab) {
      this.setData({ activeTab: options.tab })
    }
    
    this.loadDynamics()
  },

  onShow() {
    // 从发布页面返回时刷新列表
    if (this.data.dynamics.length > 0) {
      this.onRefresh()
    }
  },

  // 切换Tab
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    
    // 如果切换到关注Tab，检查登录状态
    if (tab === 'following' && !isLoggedIn()) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }
    
    this.setData({
      activeTab: tab,
      dynamics: [],
      page: 1,
      hasMore: true
    })
    
    this.loadDynamics()
  },

  // 加载动态列表
  async loadDynamics() {
    if (this.data.loading || !this.data.hasMore) return

    this.setData({ loading: true })

    try {
      const response = await getDynamicFeed({
        filter: this.data.activeTab,
        page: this.data.page,
        page_size: this.data.pageSize
      })

      console.log('动态列表API响应:', response)

      if (isSuccess(response)) {
        const data = getData(response)
        console.log('原始动态数据:', data.items)
        
        // 格式化动态数据
        const formattedItems = formatItems(data.items, 'dynamic')
        console.log('格式化后的动态数据:', formattedItems)
        
        const newDynamics = this.data.page === 1 ? formattedItems : [...this.data.dynamics, ...formattedItems]

        this.setData({
          dynamics: newDynamics,
          total: data.total,
          hasMore: newDynamics.length < data.total
        })
        
        console.log('动态列表setData完成，当前数量:', this.data.dynamics.length)
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载动态失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ 
        loading: false,
        refreshing: false
      })
    }
  },

  // 下拉刷新
  onRefresh() {
    this.setData({
      refreshing: true,
      page: 1,
      dynamics: [],
      hasMore: true
    })
    this.loadDynamics()
  },

  // 上拉加载更多
  onLoadMore() {
    if (this.data.hasMore && !this.data.loading) {
      this.setData({
        page: this.data.page + 1
      })
      this.loadDynamics()
    }
  },

  // 处理动态删除
  handleDynamicDelete(e) {
    const deletedId = e.detail.id
    const dynamics = this.data.dynamics.filter(d => d.id !== deletedId)
    this.setData({
      dynamics,
      total: this.data.total - 1
    })
  },

  // 跳转到发布页面
  handlePublish() {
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

    wx.navigateTo({
      url: '/pages/dynamic/publish/publish'
    })
  }
})
