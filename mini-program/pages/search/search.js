// pages/search/search.js
const { request } = require('../../utils/request')
const { isSuccess, getData, getErrorMessage } = require('../../utils/response')

Page({
  data: {
    keyword: '',
    activeType: 'all',
    suggestions: [],
    showSuggestions: false,
    hotKeywords: [],
    
    // 全部结果
    allResults: {
      blogs: [],
      questions: [],
      columns: [],
      users: []
    },
    totalCounts: {
      blogs: 0,
      questions: 0,
      columns: 0,
      users: 0
    },
    
    // 单类型结果
    items: [],
    page: 1,
    pageSize: 20,
    total: 0,
    hasMore: true,
    loading: false,
    
    // 排序选项
    sortType: 'relevance',
    sortOptions: {
      blog: [
        { label: '相关度', value: 'relevance' },
        { label: '最新', value: 'time' },
        { label: '浏览量', value: 'views' },
        { label: '点赞数', value: 'likes' }
      ],
      question: [
        { label: '相关度', value: 'relevance' },
        { label: '最新', value: 'time' },
        { label: '回答数', value: 'answers' }
      ],
      column: [
        { label: '相关度', value: 'relevance' },
        { label: '最新', value: 'time' },
        { label: '订阅数', value: 'subscribers' }
      ],
      user: [
        { label: '相关度', value: 'relevance' },
        { label: '粉丝数', value: 'followers' }
      ]
    }
  },

  onLoad(options) {
    if (options.q) {
      this.setData({ keyword: options.q })
      this.handleSearch()
    } else {
      this.loadHotKeywords()
    }
  },

  // 输入关键词
  onInput(e) {
    const keyword = e.detail.value
    this.setData({ keyword })
    
    // 防抖加载建议
    clearTimeout(this.inputTimer)
    if (keyword.length >= 2) {
      this.inputTimer = setTimeout(() => {
        this.loadSuggestions()
      }, 300)
    } else {
      this.setData({ suggestions: [], showSuggestions: false })
    }
  },

  // 加载热门搜索词
  async loadHotKeywords() {
    try {
      const response = await request({
        url: '/search/hot-keywords/',
        method: 'GET'
      })
      
      if (isSuccess(response)) {
        const data = getData(response)
        this.setData({
          hotKeywords: data.items || []
        })
      }
    } catch (error) {
      console.error('加载热门搜索词失败:', error)
    }
  },

  // 加载搜索建议
  async loadSuggestions() {
    try {
      const response = await request({
        url: '/search/suggestions/',
        method: 'GET',
        data: { q: this.data.keyword }
      })
      
      if (isSuccess(response)) {
        const data = getData(response)
        this.setData({
          suggestions: data.suggestions || [],
          showSuggestions: true
        })
      }
    } catch (error) {
      console.error('加载搜索建议失败:', error)
    }
  },

  // 选择建议
  selectSuggestion(e) {
    const keyword = e.currentTarget.dataset.keyword
    this.setData({
      keyword,
      showSuggestions: false
    })
    this.handleSearch()
  },

  // 选择热门搜索词
  selectHotKeyword(e) {
    const keyword = e.currentTarget.dataset.keyword
    this.setData({
      keyword,
      showSuggestions: false
    })
    this.handleSearch()
  },

  // 执行搜索
  handleSearch() {
    if (!this.data.keyword.trim()) {
      wx.showToast({
        title: '请输入搜索关键词',
        icon: 'none'
      })
      return
    }
    
    this.setData({
      showSuggestions: false,
      page: 1,
      items: [],
      hasMore: true
    })
    
    if (this.data.activeType === 'all') {
      this.loadAllResults()
    } else {
      this.loadTypeResults()
    }
  },

  // 加载全部结果
  async loadAllResults() {
    wx.showLoading({ title: '搜索中...' })
    
    try {
      const response = await request({
        url: '/search/',
        method: 'GET',
        data: { q: this.data.keyword }
      })
      
      if (isSuccess(response)) {
        const data = getData(response)
        this.setData({
          allResults: {
            blogs: data.blogs || [],
            questions: data.questions || [],
            columns: data.columns || [],
            users: data.users || []
          },
          totalCounts: data.total || {}
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      wx.showToast({
        title: '搜索失败',
        icon: 'none'
      })
    } finally {
      wx.hideLoading()
    }
  },

  // 加载单类型结果
  async loadTypeResults() {
    if (this.data.loading || !this.data.hasMore) return
    
    this.setData({ loading: true })
    
    try {
      const response = await request({
        url: '/search/',
        method: 'GET',
        data: {
          q: this.data.keyword,
          type: this.data.activeType,
          page: this.data.page,
          page_size: this.data.pageSize,
          sort: this.data.sortType
        }
      })
      
      if (isSuccess(response)) {
        const data = getData(response)
        const newItems = this.data.page === 1 ? data.items : [...this.data.items, ...data.items]
        
        this.setData({
          items: newItems,
          total: data.total,
          hasMore: newItems.length < data.total
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 切换类型
  switchType(e) {
    const type = e.currentTarget.dataset.type
    this.setData({
      activeType: type,
      page: 1,
      items: [],
      hasMore: true,
      sortType: 'relevance'
    })
    
    if (type === 'all') {
      this.loadAllResults()
    } else {
      this.loadTypeResults()
    }
  },

  // 查看更多
  viewMore(e) {
    const type = e.currentTarget.dataset.type
    this.setData({
      activeType: type,
      page: 1,
      items: [],
      hasMore: true,
      sortType: 'relevance'
    })
    this.loadTypeResults()
  },

  // 切换排序
  changeSort(e) {
    const sort = e.currentTarget.dataset.sort
    this.setData({
      sortType: sort,
      page: 1,
      items: [],
      hasMore: true
    })
    this.loadTypeResults()
  },

  // 触底加载更多
  onReachBottom() {
    if (this.data.activeType !== 'all' && this.data.hasMore) {
      this.setData({
        page: this.data.page + 1
      })
      this.loadTypeResults()
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.setData({
      page: 1,
      items: [],
      hasMore: true
    })
    
    if (this.data.activeType === 'all') {
      this.loadAllResults().then(() => {
        wx.stopPullDownRefresh()
      })
    } else {
      this.loadTypeResults().then(() => {
        wx.stopPullDownRefresh()
      })
    }
  },

  // 跳转到详情
  goToBlogDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/blog/detail/detail?id=${id}`
    })
  },

  goToQuestionDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/qa/detail/detail?id=${id}`
    })
  },

  goToColumnDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/column/detail/detail?id=${id}`
    })
  },

  goToUserProfile(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/user/profile/profile?id=${id}`
    })
  }
})
