// pages/discover/discover.js
const { getBlogList } = require('../../api/blog')
const { getHotTags } = require('../../api/common')
const { isSuccess, getData, getErrorMessage } = require('../../utils/response')
const { formatRelativeTime } = require('../../utils/helpers')

Page({
  data: {
    hotTags: [],
    recommendBlogs: [],
    loading: false,
    sortType: 'hot', // hot: 热门, latest: 最新
    
    // 分类统计
    blogCount: 0,
    columnCount: 0,
    dynamicCount: 0
  },

  onLoad() {
    this.loadHotTags()
    this.loadRecommendBlogs()
    this.loadCategoryCounts()
  },

  onShow() {
    // 每次显示页面时刷新推荐内容
    this.loadRecommendBlogs()
  },

  /**
   * 加载分类统计数据
   */
  async loadCategoryCounts() {
    try {
      // 动态导入统计API
      const commonApi = require('../../api/common')
      
      // 检查是否有统计接口
      if (typeof commonApi.getStatisticsOverview === 'function') {
        const response = await commonApi.getStatisticsOverview()
        
        if (isSuccess(response)) {
          const data = getData(response)
          this.setData({
            blogCount: data.total_blogs || 0,
            columnCount: data.total_columns || 0,
            dynamicCount: 0 // 动态数据暂时为0
          })
          return
        }
      }
      
      // 如果接口不存在或失败，使用默认值
      this.setData({
        blogCount: 0,
        columnCount: 0,
        dynamicCount: 0
      })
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
        
        this.setData({
          hotTags: tags
        })
      }
    } catch (error) {
      console.error('加载热门标签失败:', error)
    }
  },

  /**
   * 加载推荐博客
   */
  async loadRecommendBlogs() {
    if (this.data.loading) return

    this.setData({ loading: true })

    try {
      const response = await getBlogList({
        page: 1,
        page_size: 10,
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
        
        this.setData({
          recommendBlogs: blogs
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载推荐内容失败:', error)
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
    
    this.setData({ sortType: type })
    this.loadRecommendBlogs()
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
   * 下拉刷新
   */
  onPullDownRefresh() {
    Promise.all([
      this.loadHotTags(),
      this.loadRecommendBlogs(),
      this.loadCategoryCounts()
    ]).then(() => {
      wx.stopPullDownRefresh()
    })
  }
})
