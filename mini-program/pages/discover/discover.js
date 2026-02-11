// pages/discover/discover.js
const { getBlogList } = require('../../api/blog')
const { getHotTags, getStatisticsOverview } = require('../../api/common')
const { isSuccess, getData, getErrorMessage } = require('../../utils/response')
const { formatRelativeTime, globalCache } = require('../../utils/helpers')

Page({
  data: {
    hotTags: [],
    recommendBlogs: [],
    loading: false,
    sortType: 'hot', // hot: 热门, latest: 最新
    
    // 分类统计
    blogCount: 0,
    columnCount: 0,
    dynamicCount: 0,
    
    // 骨架屏
    showSkeleton: true,
    skeletonCount: 3,
    
    // 分页（用于"查看更多"）
    page: 1,
    pageSize: 10,
    hasMore: true
  },

  onLoad() {
    // 尝试从缓存加载
    this.loadFromCache()
    // 加载数据
    this.loadHotTags()
    this.loadRecommendBlogs()
    this.loadCategoryCounts()
  },

  onShow() {
    // 每次显示页面时刷新推荐内容（如果缓存过期）
    const cacheKey = `discover_blogs_${this.data.sortType}`
    const cachedData = globalCache.get(cacheKey)
    if (!cachedData) {
      this.loadRecommendBlogs()
    }
  },

  /**
   * 从缓存加载数据
   */
  loadFromCache() {
    // 加载热门标签缓存
    const tagsCacheKey = 'discover_hot_tags'
    const cachedTags = globalCache.get(tagsCacheKey)
    if (cachedTags) {
      this.setData({ hotTags: cachedTags })
    }
    
    // 加载推荐博客缓存
    const blogsCacheKey = `discover_blogs_${this.data.sortType}`
    const cachedBlogs = globalCache.get(blogsCacheKey)
    if (cachedBlogs) {
      this.setData({
        recommendBlogs: cachedBlogs,
        showSkeleton: false
      })
    }
    
    // 加载统计数据缓存
    const statsCacheKey = 'discover_stats'
    const cachedStats = globalCache.get(statsCacheKey)
    if (cachedStats) {
      this.setData(cachedStats)
    }
  },

  /**
   * 加载分类统计数据
   */
  async loadCategoryCounts() {
    try {
      const response = await getStatisticsOverview()
      
      if (isSuccess(response)) {
        const data = getData(response)
        const stats = {
          blogCount: data.total_blogs || 0,
          columnCount: data.total_columns || 0,
          dynamicCount: 0 // 动态数据暂时为0，后续接入
        }
        this.setData(stats)
        
        // 缓存统计数据（10分钟）
        globalCache.set('discover_stats', stats, 10 * 60 * 1000)
      } else {
        console.warn('加载统计数据失败:', getErrorMessage(response))
        // 使用默认值
        this.setData({
          blogCount: 0,
          columnCount: 0,
          dynamicCount: 0
        })
      }
    } catch (error) {
      console.error('加载分类统计失败:', error)
      // 使用默认值
      this.setData({
        blogCount: 0,
        columnCount: 0,
        dynamicCount: 0
      })
    }
  },

  /**
   * 加载热门标签
   */
  async loadHotTags() {
    try {
      const response = await getHotTags({ limit: 10 })
      
      if (isSuccess(response)) {
        const data = getData(response)
        // 处理标签数据格式
        let tags = []
        if (data && data.items) {
          tags = data.items
        } else if (Array.isArray(data)) {
          tags = data
        }
        
        this.setData({ hotTags: tags })
        
        // 缓存热门标签（10分钟）
        globalCache.set('discover_hot_tags', tags, 10 * 60 * 1000)
      } else {
        console.warn('加载热门标签失败:', getErrorMessage(response))
      }
    } catch (error) {
      console.error('加载热门标签失败:', error)
    }
  },

  /**
   * 加载推荐博客
   */
  async loadRecommendBlogs(loadMore = false) {
    if (this.data.loading) return

    this.setData({ loading: true })
    
    // 显示进度条
    const progressBar = this.selectComponent('#progressBar')
    if (progressBar && !loadMore) {
      progressBar.start()
    }

    try {
      const page = loadMore ? this.data.page + 1 : 1
      
      const response = await getBlogList({
        page: page,
        page_size: this.data.pageSize,
        sort: this.data.sortType === 'hot' ? 'views' : 'time'
      })

      if (isSuccess(response)) {
        const data = getData(response)
        let blogs = []
        
        // 处理响应数据格式
        if (data && data.items) {
          blogs = data.items
        } else if (Array.isArray(data)) {
          blogs = data
        }
        
        // 格式化时间
        blogs = blogs.map(blog => ({
          ...blog,
          created_at: formatRelativeTime(blog.created_at)
        }))
        
        // 合并数据
        const newBlogs = loadMore ? [...this.data.recommendBlogs, ...blogs] : blogs
        const total = data.total || blogs.length
        
        this.setData({
          recommendBlogs: newBlogs,
          page: page,
          hasMore: newBlogs.length < total,
          showSkeleton: false
        })
        
        // 缓存推荐博客（5分钟，仅第一页）
        if (!loadMore) {
          const cacheKey = `discover_blogs_${this.data.sortType}`
          globalCache.set(cacheKey, newBlogs, 5 * 60 * 1000)
        }
        
        // 完成进度条
        if (progressBar && !loadMore) {
          progressBar.finish()
        }
      } else {
        if (progressBar && !loadMore) {
          progressBar.hide()
        }
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载推荐内容失败:', error)
      if (progressBar && !loadMore) {
        progressBar.hide()
      }
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 切换排序方式
   */
  changeSortType(e) {
    const type = e.currentTarget.dataset.type
    if (type === this.data.sortType) return
    
    // 清除旧的缓存
    const oldCacheKey = `discover_blogs_${this.data.sortType}`
    globalCache.remove(oldCacheKey)
    
    this.setData({
      sortType: type,
      page: 1,
      hasMore: true,
      showSkeleton: true
    })
    
    this.loadRecommendBlogs()
  },

  /**
   * 加载更多博客
   */
  loadMoreBlogs() {
    if (!this.data.hasMore || this.data.loading) {
      return
    }
    this.loadRecommendBlogs(true)
  },

  /**
   * 触底加载更多
   */
  onReachBottom() {
    this.loadMoreBlogs()
  },

  /**
   * 跳转到搜索页
   */
  goToSearch() {
    wx.navigateTo({
      url: '/pages/search/search'
    })
  },

  /**
   * 跳转到所有标签页
   */
  goToAllTags() {
    wx.navigateTo({
      url: '/pages/tag/list/list'
    })
  },

  /**
   * 标签点击
   */
  handleTagTap(e) {
    const tag = e.currentTarget.dataset.tag
    wx.navigateTo({
      url: `/pages/search/search?tag=${tag.name}`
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
  },

  /**
   * 处理收藏
   */
  handleCollect(e) {
    const { isCollected, count } = e.detail
    const index = e.currentTarget.dataset.index
    
    // 更新列表中的收藏状态
    const key = `recommendBlogs[${index}].is_collected`
    const countKey = `recommendBlogs[${index}].collect_count`
    
    this.setData({
      [key]: isCollected,
      [countKey]: count
    })
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    // 清除所有缓存
    globalCache.remove('discover_hot_tags')
    globalCache.remove(`discover_blogs_${this.data.sortType}`)
    globalCache.remove('discover_stats')
    
    // 重置状态
    this.setData({
      page: 1,
      hasMore: true,
      showSkeleton: true
    })
    
    Promise.all([
      this.loadHotTags(),
      this.loadRecommendBlogs(),
      this.loadCategoryCounts()
    ]).then(() => {
      wx.stopPullDownRefresh()
    })
  }
})