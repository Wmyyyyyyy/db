// subpages/qa/detail/detail.js

const { getQuestionDetail, getAnswerList, createAnswer } = require('../../../api/qa')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { isLoggedIn, getCurrentUser } = require('../../../utils/auth')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    questionId: null,
    question: null,
    answers: [],
    
    // 分页相关
    page: 1,
    pageSize: 20,
    total: 0,
    hasMore: true,
    
    // 状态控制
    loading: false,
    answersLoading: false,
    submitting: false,
    
    // 回答相关
    showAnswerInput: false,
    answerContent: '',
    
    // 用户信息
    currentUser: null,
    isLoggedIn: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('QA Detail onLoad:', options)
    
    if (!options.id) {
      wx.showToast({
        title: '问题ID不能为空',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }

    this.setData({
      questionId: parseInt(options.id),
      currentUser: getCurrentUser(),
      isLoggedIn: isLoggedIn()
    })

    this.loadQuestionDetail()
    this.loadAnswers()
  },

  /**
   * 加载问题详情
   */
  async loadQuestionDetail() {
    this.setData({ loading: true })

    try {
      const response = await getQuestionDetail(this.data.questionId)
      
      if (isSuccess(response)) {
        const question = getData(response)
        this.setData({ question })
        
        // 设置页面标题
        wx.setNavigationBarTitle({
          title: question.title.length > 10 ? question.title.substring(0, 10) + '...' : question.title
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载问题详情失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 加载回答列表
   */
  async loadAnswers(isRefresh = false) {
    if (this.data.answersLoading || (!this.data.hasMore && !isRefresh)) return

    this.setData({ answersLoading: true })

    const page = isRefresh ? 1 : this.data.page

    try {
      const response = await getAnswerList(this.data.questionId, {
        page,
        page_size: this.data.pageSize
      })

      if (isSuccess(response)) {
        const data = getData(response)
        const newAnswers = isRefresh ? data.items : [...this.data.answers, ...data.items]
        
        this.setData({
          answers: newAnswers,
          total: data.total,
          page: data.page,
          hasMore: newAnswers.length < data.total
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载回答列表失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ answersLoading: false })
    }
  },

  /**
   * 显示回答输入框
   */
  showAnswerInput() {
    if (!this.data.isLoggedIn) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    this.setData({ showAnswerInput: true })
  },

  /**
   * 隐藏回答输入框
   */
  hideAnswerInput() {
    this.setData({ 
      showAnswerInput: false,
      answerContent: ''
    })
  },

  /**
   * 回答内容输入
   */
  onAnswerInput(e) {
    this.setData({
      answerContent: e.detail.value
    })
  },

  /**
   * 提交回答
   */
  async submitAnswer() {
    const content = this.data.answerContent.trim()
    
    if (!content) {
      wx.showToast({
        title: '请输入回答内容',
        icon: 'none'
      })
      return
    }

    if (content.length < 10) {
      wx.showToast({
        title: '回答内容至少10个字符',
        icon: 'none'
      })
      return
    }

    this.setData({ submitting: true })

    try {
      const response = await createAnswer(this.data.questionId, {
        content: content
      })

      if (isSuccess(response)) {
        wx.showToast({
          title: '回答发布成功',
          icon: 'success'
        })
        
        this.hideAnswerInput()
        this.loadAnswers(true) // 刷新回答列表
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('提交回答失败:', error)
      wx.showToast({
        title: '提交失败',
        icon: 'none'
      })
    } finally {
      this.setData({ submitting: false })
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
   * 复制问题链接
   */
  copyQuestionLink() {
    const link = `pages/qa/detail?id=${this.data.questionId}`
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
    this.loadQuestionDetail()
    this.loadAnswers(true)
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
      this.loadAnswers()
    }
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    const question = this.data.question
    return {
      title: question ? question.title : '问答详情',
      path: `/subpages/qa/detail/detail?id=${this.data.questionId}`,
      imageUrl: question && question.author ? question.author.avatar : ''
    }
  }
})