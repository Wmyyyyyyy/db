// pages/qa/list/list.js

const { getQuestionList } = require('../../../api/question')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    questions: [],
    page: 1,
    pageSize: 20,
    total: 0,
    loading: false,
    hasMore: true,
    
    // 筛选状态
    filterStatus: 'all', // all, open, solved
    filterTabs: [
      { key: 'all', label: '全部' },
      { key: 'open', label: '待解决' },
      { key: 'solved', label: '已解决' }
    ]
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    this.loadQuestions()
  },

  /**
   * 加载问题列表
   */
  async loadQuestions() {
    if (this.data.loading || !this.data.hasMore) return
    
    this.setData({ loading: true })

    try {
      const params = {
        page: this.data.page,
        page_size: this.data.pageSize
      }
      
      // 添加状态筛选
      if (this.data.filterStatus === 'open') {
        params.has_accepted_answer = false
      } else if (this.data.filterStatus === 'solved') {
        params.has_accepted_answer = true
      }

      const response = await getQuestionList(params)

      if (isSuccess(response)) {
        const data = getData(response)
        const newQuestions = this.data.page === 1 
          ? data.items 
          : [...this.data.questions, ...data.items]
        
        this.setData({
          questions: newQuestions,
          total: data.total,
          hasMore: newQuestions.length < data.total
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载问题列表失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 切换筛选状态
   */
  switchFilter(e) {
    const status = e.currentTarget.dataset.status
    if (status === this.data.filterStatus) return
    
    this.setData({
      filterStatus: status,
      page: 1,
      questions: [],
      hasMore: true
    })
    
    this.loadQuestions()
  },

  /**
   * 跳转到提问页面
   */
  goToAsk() {
    wx.navigateTo({
      url: '/pages/qa/ask/ask'
    })
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.setData({
      page: 1,
      questions: [],
      hasMore: true
    })
    
    this.loadQuestions().then(() => {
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
      this.loadQuestions()
    }
  }
})
