// pages/index/index.js
const { getColumnList } = require('../../api/column')
const { getBlogList } = require('../../api/blog')
const { isSuccess, getData, getErrorMessage } = require('../../utils/response')
const { globalCache } = require('../../utils/helpers')

Page({
  data: {
    // 当前激活的标签页
    activeTab: 'column', // 'column' 或 'blog'
    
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
    initialLoading: true, // 首次加载（显示骨架屏）
    
    // 空状态
    emptyText: '暂无内容',
    showRetry: false,
    
    // 骨架屏
    showSkeleton: true,
    skeletonCount: 5
  },

  onLoad(options) {
    console.log('首页加载')
    // 尝试从缓存加载
    this.loadFromCache()
    // 加载默认标签页内容（专栏）
    this.loadContent()
  },

  /**
   * 从缓存加载数据
   */
  loadFromCache() {
    const cacheKey = `index_${this.data.activeTab}_page1`
    const cachedData = globalCache.get(cacheKey)
    
    if (cachedData) {
      console.log('从缓存加载数据:', cacheKey)
      this.setData({
        items: cachedData.items,
        total: cachedData.total,
        showSkeleton: false,
        initialLoading: false
      })
    }
  },

  /**
   * 保存数据到缓存
   */
  saveToCache(items, total) {
    const cacheKey = `index_${this.data.activeTab}_page${this.data.page}`
    globalCache.set(cacheKey, { items, total }, 5 * 60 * 1000) // 缓存5分钟
  },

  /**
   * 切换标签页
   */
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    
    if (tab === this.data.activeTab) {
      return
    }
    
    console.log('切换标签页:', tab)
    
    // 切换标签页并重置数据
    this.setData({
      activeTab: tab,
      items: [],
      page: 1,
      hasMore: true,
      showRetry: false,
      showSkeleton: true,
      initialLoading: true
    })
    
    // 尝试从缓存加载
    this.loadFromCache()
    
    // 加载新标签页的内容
    this.loadContent()
  },

  /**
   * 加载内容
   */
  async loadContent() {
    if (this.data.loading || !this.data.hasMore) {
      return
    }
    
    this.setData({ loading: true })
    
    // 显示进度条（仅首次加载）
    const progressBar = this.selectComponent('#progressBar')
    if (progressBar && this.data.page === 1) {
      progressBar.start()
    }

    try {
      const params = {
        page: this.data.page,
        page_size: this.data.pageSize
      }

      let response
      
      // 根据当前标签页加载对应内容
      if (this.data.activeTab === 'column') {
        response = await getColumnList(params)
      } else {
        response = await getBlogList(params)
      }

      if (isSuccess(response)) {
        const data = getData(response)
        
        // 处理响应数据
        let items = []
        if (data && data.items) {
          items = data.items
        } else if (Array.isArray(data)) {
          items = data
        }
        
        // 合并数据
        let newItems
        if (this.data.page === 1) {
          newItems = items
        } else {
          newItems = [...this.data.items, ...items]
        }
        
        const total = data.total || items.length
        
        this.setData({
          items: newItems,
          total: total,
          hasMore: newItems.length < total,
          emptyText: '暂无内容',
          showRetry: false,
          showSkeleton: false,
          initialLoading: false
        })
        
        // 保存到缓存（仅第一页）
        if (this.data.page === 1) {
          this.saveToCache(newItems, total)
        }
        
        // 完成进度条
        if (progressBar && this.data.page === 1) {
          progressBar.finish()
        }
      } else {
        console.error('加载失败:', response)
        if (progressBar && this.data.page === 1) {
          progressBar.hide()
        }
        if (this.data.items.length === 0) {
          this.setData({
            emptyText: getErrorMessage(response),
            showRetry: true,
            showSkeleton: false,
            initialLoading: false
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
      
      if (progressBar && this.data.page === 1) {
        progressBar.hide()
      }
      
      if (this.data.items.length === 0) {
        this.setData({
          emptyText: '网络请求失败',
          showRetry: true,
          showSkeleton: false,
          initialLoading: false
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
    // 清除缓存
    const cacheKey = `index_${this.data.activeTab}_page1`
    globalCache.remove(cacheKey)
    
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
  },

  /**
   * 页面显示时更新TabBar选中状态
   */
  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 0
      })
    }
  },

  /**
   * 跳转到专栏详情
   */
  goToColumnDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/subpages/column/detail/detail?id=${id}`
    })
  },

  /**
   * 跳转到博客详情
   */
  goToBlogDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/subpages/blog/detail/detail?id=${id}`
    })
  }
})
