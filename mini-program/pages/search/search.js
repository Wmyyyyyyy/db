// pages/search/search.js
const { search, getSuggestions, getHotKeywords } = require('../../api/common')
const { isSuccess, getData, getErrorMessage } = require('../../utils/response')
const { getUserAvatarUrl } = require('../../utils/image')

Page({
  data: {
    // 搜索关键词
    keyword: '',
    
    // 搜索建议
    suggestions: [],
    showSuggestions: false,
    
    // 热门搜索词
    hotKeywords: [],
    
    // 搜索历史
    searchHistory: [],
    
    // 搜索类型
    activeType: 'all',
    typeList: [
      { key: 'all', label: '全部' },
      { key: 'blog', label: '博客' },
      { key: 'question', label: '问答' },
      { key: 'column', label: '专栏' },
      { key: 'user', label: '用户' }
    ],
    
    // 全部结果（不分页）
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
    
    // 单类型结果（分页）
    items: [],
    page: 1,
    pageSize: 20,
    total: 0,
    hasMore: true,
    
    // 加载状态
    loading: false,
    searching: false,
    
    // 空状态
    showEmpty: false,
    emptyText: '暂无搜索结果'
  },

  onLoad(options) {
    // 如果有传入的关键词，直接搜索
    if (options.q) {
      this.setData({ keyword: options.q })
      this.handleSearch()
    } else {
      // 否则加载热门搜索词和历史
      this.loadHotKeywords()
      this.loadSearchHistory()
    }
  },

  /**
   * 输入关键词
   */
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
      this.setData({ 
        suggestions: [], 
        showSuggestions: false 
      })
    }
  },

  /**
   * 加载搜索建议
   */
  async loadSuggestions() {
    try {
      const response = await getSuggestions({ q: this.data.keyword })
      if (isSuccess(response)) {
        const data = getData(response)
        this.setData({
          suggestions: data.suggestions || [],
          showSuggestions: true
        })
      }
    } catch (error) {
      console.error('加载建议失败:', error)
    }
  },

  /**
   * 选择建议
   */
  selectSuggestion(e) {
    const keyword = e.currentTarget.dataset.keyword
    this.setData({
      keyword,
      showSuggestions: false
    })
    this.handleSearch()
  },

  /**
   * 加载热门搜索词
   */
  async loadHotKeywords() {
    try {
      const response = await getHotKeywords()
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

  /**
   * 加载搜索历史
   */
  loadSearchHistory() {
    try {
      const history = wx.getStorageSync('search_history') || []
      this.setData({ searchHistory: history })
    } catch (error) {
      console.error('加载搜索历史失败:', error)
    }
  },

  /**
   * 保存搜索历史
   */
  saveSearchHistory(keyword) {
    try {
      let history = wx.getStorageSync('search_history') || []
      
      // 移除重复项
      history = history.filter(item => item !== keyword)
      
      // 添加到开头
      history.unshift(keyword)
      
      // 限制最多50条
      if (history.length > 50) {
        history = history.slice(0, 50)
      }
      
      wx.setStorageSync('search_history', history)
      this.setData({ searchHistory: history })
    } catch (error) {
      console.error('保存搜索历史失败:', error)
    }
  },

  /**
   * 清空搜索历史
   */
  clearHistory() {
    wx.showModal({
      title: '提示',
      content: '确定要清空搜索历史吗？',
      success: (res) => {
        if (res.confirm) {
          try {
            wx.removeStorageSync('search_history')
            this.setData({ searchHistory: [] })
            wx.showToast({
              title: '已清空',
              icon: 'success'
            })
          } catch (error) {
            console.error('清空历史失败:', error)
          }
        }
      }
    })
  },

  /**
   * 点击热门搜索词或历史记录
   */
  selectKeyword(e) {
    const keyword = e.currentTarget.dataset.keyword
    this.setData({ keyword })
    this.handleSearch()
  },

  /**
   * 执行搜索
   */
  handleSearch() {
    if (!this.data.keyword.trim()) {
      wx.showToast({
        title: '请输入搜索关键词',
        icon: 'none'
      })
      return
    }
    
    // 保存搜索历史
    this.saveSearchHistory(this.data.keyword)
    
    // 隐藏建议
    this.setData({
      showSuggestions: false,
      page: 1,
      items: [],
      hasMore: true,
      showEmpty: false
    })
    
    if (this.data.activeType === 'all') {
      this.loadAllResults()
    } else {
      this.loadTypeResults()
    }
  },

  /**
   * 加载全部结果
   */
  async loadAllResults() {
    this.setData({ searching: true })
    
    try {
      const response = await search({ q: this.data.keyword })
      
      if (isSuccess(response)) {
        const data = getData(response)
        
        // 处理用户列表，添加头像URL
        const usersWithAvatar = (data.users || []).map(user => ({
          ...user,
          avatarUrl: getUserAvatarUrl(user)
        }))
        
        this.setData({
          allResults: {
            blogs: data.blogs || [],
            questions: data.questions || [],
            columns: data.columns || [],
            users: usersWithAvatar
          },
          totalCounts: data.total || {},
          showEmpty: this.isAllResultsEmpty(data)
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('搜索失败:', error)
      wx.showToast({
        title: '搜索失败',
        icon: 'none'
      })
    } finally {
      this.setData({ searching: false })
    }
  },

  /**
   * 检查全部结果是否为空
   */
  isAllResultsEmpty(data) {
    return (!data.blogs || data.blogs.length === 0) &&
           (!data.questions || data.questions.length === 0) &&
           (!data.columns || data.columns.length === 0) &&
           (!data.users || data.users.length === 0)
  },

  /**
   * 加载单类型结果
   */
  async loadTypeResults() {
    if (this.data.loading || !this.data.hasMore) return
    
    this.setData({ loading: true })
    
    try {
      const response = await search({
        q: this.data.keyword,
        type: this.data.activeType,
        page: this.data.page,
        page_size: this.data.pageSize
      })
      
      if (isSuccess(response)) {
        const data = getData(response)
        
        // 如果是用户类型搜索，处理头像
        let processedItems = data.items
        if (this.data.activeType === 'user') {
          processedItems = data.items.map(user => ({
            ...user,
            avatarUrl: getUserAvatarUrl(user)
          }))
        }
        
        const newItems = this.data.page === 1 ? processedItems : [...this.data.items, ...processedItems]
        
        this.setData({
          items: newItems,
          total: data.total,
          hasMore: newItems.length < data.total,
          showEmpty: newItems.length === 0
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 切换类型
   */
  switchType(e) {
    const type = e.currentTarget.dataset.type
    if (type === this.data.activeType) return
    
    this.setData({
      activeType: type,
      page: 1,
      items: [],
      hasMore: true,
      showEmpty: false
    })
    
    if (type === 'all') {
      this.loadAllResults()
    } else {
      this.loadTypeResults()
    }
  },

  /**
   * 查看更多
   */
  viewMore(e) {
    const type = e.currentTarget.dataset.type
    this.setData({
      activeType: type,
      page: 1,
      items: [],
      hasMore: true
    })
    this.loadTypeResults()
  },

  /**
   * 触底加载更多
   */
  onReachBottom() {
    if (this.data.activeType !== 'all' && this.data.hasMore) {
      this.setData({
        page: this.data.page + 1
      })
      this.loadTypeResults()
    }
  },

  /**
   * 跳转到详情页
   */
  navigateToDetail(e) {
    const { type, id } = e.currentTarget.dataset
    
    const urlMap = {
      blog: `/pages/blog/detail/detail?id=${id}`,
      question: `/pages/qa/detail/detail?id=${id}`,
      column: `/pages/column/detail/detail?id=${id}`,
      user: `/pages/user/profile/profile?id=${id}`
    }
    
    const url = urlMap[type]
    if (url) {
      wx.navigateTo({ url })
    }
  }
})
