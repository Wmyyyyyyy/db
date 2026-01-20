// pages/qa/create/create.js
const { createQuestion } = require('../../../api/qa')
const { getTags } = require('../../../api/common')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { requireAuth } = require('../../../utils/auth')

Page({
  data: {
    // 表单数据
    form: {
      title: '',
      content: '',
      tags: []
    },
    
    // 可选标签列表
    availableTags: [],
    selectedTags: [],
    
    // 状态
    submitting: false
  },

  onLoad() {
    // 检查登录状态
    if (!requireAuth('/pages/qa/create/create')) {
      return
    }
    
    this.loadTags()
  },

  /**
   * 加载标签列表
   */
  async loadTags() {
    try {
      const response = await getTags()
      if (isSuccess(response)) {
        const data = getData(response)
        this.setData({
          availableTags: data.items.map(tag => tag.name)
        })
      }
    } catch (error) {
      console.error('加载标签失败:', error)
    }
  },

  /**
   * 标题输入
   */
  onTitleInput(e) {
    this.setData({
      'form.title': e.detail.value
    })
  },

  /**
   * 内容输入
   */
  onContentInput(e) {
    this.setData({
      'form.content': e.detail.value
    })
  },

  /**
   * 选择标签
   */
  onTagTap(e) {
    const tag = e.currentTarget.dataset.tag
    const selectedTags = this.data.selectedTags
    
    const index = selectedTags.indexOf(tag)
    if (index > -1) {
      selectedTags.splice(index, 1)
    } else {
      if (selectedTags.length >= 5) {
        wx.showToast({
          title: '最多选择5个标签',
          icon: 'none'
        })
        return
      }
      selectedTags.push(tag)
    }
    
    this.setData({
      selectedTags,
      'form.tags': selectedTags
    })
  },

  /**
   * 验证表单
   */
  validateForm() {
    const { title, content } = this.data.form
    
    if (!title || !title.trim()) {
      wx.showToast({
        title: '请输入问题标题',
        icon: 'none'
      })
      return false
    }
    
    if (title.length > 200) {
      wx.showToast({
        title: '标题不能超过200字',
        icon: 'none'
      })
      return false
    }
    
    if (!content || !content.trim()) {
      wx.showToast({
        title: '请描述你的问题',
        icon: 'none'
      })
      return false
    }
    
    if (content.length < 10) {
      wx.showToast({
        title: '问题描述至少10个字',
        icon: 'none'
      })
      return false
    }
    
    return true
  },

  /**
   * 提交问题
   */
  async submit() {
    if (!this.validateForm()) return
    
    if (this.data.submitting) return
    
    // 确认提交
    const confirmRes = await wx.showModal({
      title: '确认提交',
      content: '确定要提交这个问题吗？',
      confirmText: '提交',
      cancelText: '取消'
    })
    
    if (!confirmRes.confirm) return
    
    this.setData({ submitting: true })
    
    wx.showLoading({ title: '提交中...' })
    
    try {
      const response = await createQuestion({
        ...this.data.form,
        content_markdown: this.data.form.content
      })
      
      wx.hideLoading()
      
      if (isSuccess(response)) {
        wx.showToast({
          title: '提交成功',
          icon: 'success'
        })
        
        // 延迟返回
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      wx.hideLoading()
      wx.showToast({
        title: '提交失败',
        icon: 'none'
      })
    } finally {
      this.setData({ submitting: false })
    }
  }
})
