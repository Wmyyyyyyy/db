// pages/qa/answer/answer.js

const { createAnswer, getQuestionDetail } = require('../../../api/question')
const { isSuccess, getData, getErrorMessage, getFieldErrors } = require('../../../utils/response')
const { isLoggedIn } = require('../../../utils/auth')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    questionId: null,
    question: null,
    content: '',
    submitting: false,
    loading: true,
    
    // 表单验证错误
    errors: {
      content: ''
    }
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    const questionId = parseInt(options.questionId)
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

    // 检查登录状态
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
    
    this.setData({ questionId })
    this.loadQuestionInfo()
  },

  /**
   * 加载问题信息
   */
  async loadQuestionInfo() {
    try {
      const response = await getQuestionDetail(this.data.questionId)
      
      if (isSuccess(response)) {
        const question = getData(response)
        this.setData({
          question,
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
      console.error('加载问题信息失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
      this.setData({ loading: false })
    }
  },

  /**
   * 内容输入
   */
  onContentInput(e) {
    this.setData({
      content: e.detail.value,
      'errors.content': ''
    })
  },

  /**
   * 验证表单
   */
  validateForm() {
    const errors = {}
    let isValid = true

    // 验证内容
    if (!this.data.content.trim()) {
      errors.content = '请输入回答内容'
      isValid = false
    } else if (this.data.content.trim().length < 10) {
      errors.content = '回答内容至少10个字符'
      isValid = false
    }

    this.setData({ errors })
    return isValid
  },

  /**
   * 提交回答
   */
  async handleSubmit() {
    // 验证表单
    if (!this.validateForm()) {
      return
    }

    // 检查登录状态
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

    this.setData({ submitting: true })

    try {
      const response = await createAnswer(this.data.questionId, {
        content_markdown: this.data.content.trim()
      })

      if (isSuccess(response)) {
        wx.showToast({
          title: '回答成功',
          icon: 'success'
        })

        // 返回问题详情页
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      } else {
        // 处理字段错误
        const fieldErrors = getFieldErrors(response)
        if (fieldErrors && fieldErrors.content_markdown) {
          this.setData({
            'errors.content': Array.isArray(fieldErrors.content_markdown) 
              ? fieldErrors.content_markdown[0] 
              : fieldErrors.content_markdown
          })
        }
        
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('回答失败:', error)
      wx.showToast({
        title: '回答失败',
        icon: 'none'
      })
    } finally {
      this.setData({ submitting: false })
    }
  },

  /**
   * 取消回答
   */
  handleCancel() {
    if (this.data.content) {
      wx.showModal({
        title: '提示',
        content: '确定要放弃编辑吗？',
        success: (res) => {
          if (res.confirm) {
            wx.navigateBack()
          }
        }
      })
    } else {
      wx.navigateBack()
    }
  }
})
