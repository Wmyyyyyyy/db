// pages/qa/detail/detail.js

const { getQuestionDetail, getAnswerList, likeQuestion, collectQuestion, acceptAnswer } = require('../../../api/question')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { isLoggedIn } = require('../../../utils/auth')
const { handleInteractionError } = require('../../../utils/interaction')
const { getUserAvatarUrl } = require('../../../utils/image')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    questionId: null,
    question: null,
    questionAuthorAvatarUrl: '',
    answers: [],
    loading: true,
    
    // 互动状态
    isLiked: false,
    isCollected: false,
    likeCount: 0,
    collectCount: 0,
    
    // 回答列表
    answersPage: 1,
    answersPageSize: 20,
    answersTotal: 0,
    answersLoading: false,
    answersHasMore: true,
    
    // 当前用户
    currentUserId: null,
    isQuestionAuthor: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    const questionId = parseInt(options.id)
    if (!questionId) {
      wx.showToast({
        title: '问题不存在',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }
    
    this.setData({ questionId })
    
    // 获取当前用户ID
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo && userInfo.id) {
      this.setData({ currentUserId: userInfo.id })
    }
    
    this.loadQuestionDetail()
    this.loadAnswers()
  },

  /**
   * 加载问题详情
   */
  async loadQuestionDetail() {
    try {
      const response = await getQuestionDetail(this.data.questionId)
      
      if (isSuccess(response)) {
        const question = getData(response)
        const isQuestionAuthor = this.data.currentUserId && 
                                 question.author && 
                                 question.author.id === this.data.currentUserId
        
        this.setData({
          question,
          questionAuthorAvatarUrl: getUserAvatarUrl(question.author),
          isLiked: question.is_liked || false,
          isCollected: question.is_collected || false,
          likeCount: question.like_count || 0,
          collectCount: question.collection_count || 0,
          isQuestionAuthor,
          loading: false
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
        this.setData({ loading: false })
      }
    } catch (error) {
      console.error('加载问题详情失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
      this.setData({ loading: false })
    }
  },

  /**
   * 加载回答列表
   */
  async loadAnswers() {
    if (this.data.answersLoading || !this.data.answersHasMore) return
    
    this.setData({ answersLoading: true })

    try {
      const response = await getAnswerList(this.data.questionId, {
        page: this.data.answersPage,
        page_size: this.data.answersPageSize
      })

      if (isSuccess(response)) {
        const data = getData(response)
        
        // 处理回答列表，添加头像URL
        const answersWithAvatar = data.items.map(answer => ({
          ...answer,
          authorAvatarUrl: getUserAvatarUrl(answer.author)
        }))
        
        const newAnswers = this.data.answersPage === 1 
          ? answersWithAvatar 
          : [...this.data.answers, ...answersWithAvatar]
        
        this.setData({
          answers: newAnswers,
          answersTotal: data.total,
          answersHasMore: newAnswers.length < data.total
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
   * 点赞问题
   */
  async handleLike() {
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

    // 乐观更新UI
    const originalLiked = this.data.isLiked
    const originalCount = this.data.likeCount
    
    this.setData({
      isLiked: !originalLiked,
      likeCount: originalLiked ? originalCount - 1 : originalCount + 1
    })

    try {
      const response = await likeQuestion(this.data.questionId)
      
      if (!isSuccess(response)) {
        // 回滚UI
        this.setData({
          isLiked: originalLiked,
          likeCount: originalCount
        })
        handleInteractionError(response)
      }
    } catch (error) {
      // 回滚UI
      this.setData({
        isLiked: originalLiked,
        likeCount: originalCount
      })
      console.error('点赞失败:', error)
      wx.showToast({
        title: '操作失败',
        icon: 'none'
      })
    }
  },

  /**
   * 收藏问题
   */
  async handleCollect() {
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

    // 乐观更新UI
    const originalCollected = this.data.isCollected
    const originalCount = this.data.collectCount
    
    this.setData({
      isCollected: !originalCollected,
      collectCount: originalCollected ? originalCount - 1 : originalCount + 1
    })

    try {
      const response = await collectQuestion(this.data.questionId)
      
      if (!isSuccess(response)) {
        // 回滚UI
        this.setData({
          isCollected: originalCollected,
          collectCount: originalCount
        })
        handleInteractionError(response)
      }
    } catch (error) {
      // 回滚UI
      this.setData({
        isCollected: originalCollected,
        collectCount: originalCount
      })
      console.error('收藏失败:', error)
      wx.showToast({
        title: '操作失败',
        icon: 'none'
      })
    }
  },

  /**
   * 采纳答案
   */
  async handleAcceptAnswer(e) {
    const answerId = e.currentTarget.dataset.answerId
    
    if (!answerId) return

    // 确认对话框
    wx.showModal({
      title: '采纳答案',
      content: '确定要采纳这个答案吗？采纳后问题将标记为已解决。',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' })
          
          try {
            const response = await acceptAnswer(this.data.questionId, answerId)
            
            if (isSuccess(response)) {
              wx.showToast({
                title: '采纳成功',
                icon: 'success'
              })
              
              // 刷新页面数据
              this.setData({
                answersPage: 1,
                answers: [],
                answersHasMore: true
              })
              
              await Promise.all([
                this.loadQuestionDetail(),
                this.loadAnswers()
              ])
            } else {
              wx.showToast({
                title: getErrorMessage(response),
                icon: 'none'
              })
            }
          } catch (error) {
            console.error('采纳答案失败:', error)
            wx.showToast({
              title: '操作失败',
              icon: 'none'
            })
          } finally {
            wx.hideLoading()
          }
        }
      }
    })
  },

  /**
   * 跳转到回答页面
   */
  goToAnswer() {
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
      url: `/pages/qa/answer/answer?questionId=${this.data.questionId}`
    })
  },

  /**
   * 查看作者主页
   */
  viewAuthor() {
    if (this.data.question && this.data.question.author) {
      wx.navigateTo({
        url: `/pages/user/profile/profile?id=${this.data.question.author.id}`
      })
    }
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.setData({
      answersPage: 1,
      answers: [],
      answersHasMore: true
    })
    
    Promise.all([
      this.loadQuestionDetail(),
      this.loadAnswers()
    ]).then(() => {
      wx.stopPullDownRefresh()
    })
  },

  /**
   * 上拉加载更多回答
   */
  onReachBottom() {
    if (this.data.answersHasMore && !this.data.answersLoading) {
      this.setData({
        answersPage: this.data.answersPage + 1
      })
      this.loadAnswers()
    }
  },

  /**
   * 分享
   */
  onShareAppMessage() {
    return {
      title: this.data.question ? this.data.question.title : '问答详情',
      path: `/pages/qa/detail/detail?id=${this.data.questionId}`
    }
  }
})
