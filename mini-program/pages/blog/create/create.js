// pages/blog/create/create.js
const { createBlog } = require('../../../api/blog')
const { getTags } = require('../../../api/common')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { requireAuth } = require('../../../utils/auth')
const { uploadImage } = require('../../../utils/image')

Page({
  data: {
    // 表单数据
    form: {
      title: '',
      content: '',
      tags: [],
      category: '',
      cover_image: ''
    },
    
    // 可选标签列表
    availableTags: [],
    selectedTags: [],
    
    // 分类列表
    categories: [
      { value: 'tech', label: '技术' },
      { value: 'life', label: '生活' },
      { value: 'culture', label: '文化' },
      { value: 'art', label: '艺术' },
      { value: 'other', label: '其他' }
    ],
    categoryIndex: 0,
    
    // 封面图
    coverImage: '',
    
    // 状态
    loading: false,
    submitting: false
  },

  onLoad() {
    // 检查登录状态
    if (!requireAuth('/pages/blog/create/create')) {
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
   * 选择分类
   */
  onCategoryChange(e) {
    const index = e.detail.value
    this.setData({
      categoryIndex: index,
      'form.category': this.data.categories[index].value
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
      // 取消选择
      selectedTags.splice(index, 1)
    } else {
      // 选择标签（最多5个）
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
   * 选择封面图
   */
  async chooseCover() {
    try {
      const res = await wx.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera']
      })
      
      const tempFilePath = res.tempFilePaths[0]
      
      // 显示加载提示
      wx.showLoading({ title: '上传中...' })
      
      // 上传图片
      const imageUrl = await uploadImage(tempFilePath)
      
      wx.hideLoading()
      
      this.setData({
        coverImage: imageUrl,
        'form.cover_image': imageUrl
      })
      
      wx.showToast({
        title: '上传成功',
        icon: 'success'
      })
    } catch (error) {
      wx.hideLoading()
      wx.showToast({
        title: '上传失败',
        icon: 'none'
      })
    }
  },

  /**
   * 删除封面图
   */
  removeCover() {
    this.setData({
      coverImage: '',
      'form.cover_image': ''
    })
  },

  /**
   * 验证表单
   */
  validateForm() {
    const { title, content } = this.data.form
    
    if (!title || !title.trim()) {
      wx.showToast({
        title: '请输入标题',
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
        title: '请输入内容',
        icon: 'none'
      })
      return false
    }
    
    if (content.length < 10) {
      wx.showToast({
        title: '内容至少10个字',
        icon: 'none'
      })
      return false
    }
    
    return true
  },

  /**
   * 保存草稿
   */
  async saveDraft() {
    if (!this.validateForm()) return
    
    if (this.data.submitting) return
    
    this.setData({ submitting: true })
    
    try {
      const response = await createBlog({
        ...this.data.form,
        status: 'draft'
      })
      
      if (isSuccess(response)) {
        wx.showToast({
          title: '草稿保存成功',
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
      wx.showToast({
        title: '保存失败',
        icon: 'none'
      })
    } finally {
      this.setData({ submitting: false })
    }
  },

  /**
   * 发布博客
   */
  async publish() {
    if (!this.validateForm()) return
    
    if (this.data.submitting) return
    
    // 确认发布
    const confirmRes = await wx.showModal({
      title: '确认发布',
      content: '确定要发布这篇文章吗？',
      confirmText: '发布',
      cancelText: '取消'
    })
    
    if (!confirmRes.confirm) return
    
    this.setData({ submitting: true })
    
    wx.showLoading({ title: '发布中...' })
    
    try {
      const response = await createBlog({
        ...this.data.form,
        content_markdown: this.data.form.content, // 纯文本作为markdown
        status: 'published'
      })
      
      wx.hideLoading()
      
      if (isSuccess(response)) {
        wx.showToast({
          title: '发布成功',
          icon: 'success'
        })
        
        // 延迟返回并刷新列表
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
        title: '发布失败',
        icon: 'none'
      })
    } finally {
      this.setData({ submitting: false })
    }
  }
})
