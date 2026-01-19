// pages/qa/ask/ask.js

const { createQuestion } = require('../../../api/question')
const { isSuccess, getData, getErrorMessage, getFieldErrors } = require('../../../utils/response')
const { isLoggedIn } = require('../../../utils/auth')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    title: '',
    content: '',
    submitting: false,
    
    // 表单验证错误
    errors: {
      title: '',
      content: ''
    }
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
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
    }
  },

  /**
   * 标题输入
   */
  onTitleInput(e) {
    this.setData({
      title: e.detail.value,
      'errors.title': ''
    })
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

    // 验证标题
    if (!this.data.title.trim()) {
      errors.title = '请输入问题标题'
      isValid = false
    } else if (this.data.title.trim().length < 5) {
      errors.title = '标题至少5个字符'
      isValid = false
    } else if (this.data.title.trim().length > 200) {
      errors.title = '标题不能超过200个字符'
      isValid = false
    }

    // 验证内容
    if (!this.data.content.trim()) {
      errors.content = '请输入问题描述'
      isValid = false
    } else if (this.data.content.trim().length < 10) {
      errors.content = '问题描述至少10个字符'
      isValid = false
    }

    this.setData({ errors })
    return isValid
  },

  /**
   * 提交问题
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
      const response = await createQuestion({
        title: this.data.title.trim(),
        content_markdown: this.data.content.trim()
      })

      if (isSuccess(response)) {
        const question = getData(response)
        
        wx.showToast({
          title: '提问成功',
          icon: 'success'
        })

        // 跳转到问题详情页
        setTimeout(() => {
          wx.redirectTo({
            url: `/pages/qa/detail/detail?id=${question.id}`
          })
        }, 1500)
      } else {
        // 处理字段错误
        const fieldErrors = getFieldErrors(response)
        if (fieldErrors && Object.keys(fieldErrors).length > 0) {
          const errors = {}
          if (fieldErrors.title) {
            errors.title = Array.isArray(fieldErrors.title) 
              ? fieldErrors.title[0] 
              : fieldErrors.title
          }
          if (fieldErrors.content_markdown) {
            errors.content = Array.isArray(fieldErrors.content_markdown) 
              ? fieldErrors.content_markdown[0] 
              : fieldErrors.content_markdown
          }
          this.setData({ errors })
        }
        
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('提问失败:', error)
      wx.showToast({
        title: '提问失败',
        icon: 'none'
      })
    } finally {
      this.setData({ submitting: false })
    }
  },

  /**
   * 取消提问
   */
  handleCancel() {
    if (this.data.title || this.data.content) {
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
