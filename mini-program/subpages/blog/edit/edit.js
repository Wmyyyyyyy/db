// subpages/blog/edit/edit.js
const { getBlogDetail, updateBlog, createBlog } = require('../../../api/blog')
const { isSuccess, getData, getErrorMessage, getFieldErrors } = require('../../../utils/response')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    // 编辑模式：create 或 edit
    mode: 'create',
    
    // 博客数据
    blog: {
      title: '',
      content_markdown: '',
      summary: '',
      tags: []
    },
    
    // 表单状态
    loading: false,
    saving: false,
    
    // 错误信息
    errors: {},
    
    // 标签相关
    availableTags: [],
    selectedTags: [],
    
    // 字数统计
    titleLength: 0,
    contentLength: 0,
    summaryLength: 0,
    
    // 限制
    maxTitleLength: 100,
    maxSummaryLength: 200,
    maxContentLength: 10000
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    const blogId = options.id
    
    if (blogId) {
      // 编辑模式
      this.setData({ mode: 'edit' })
      this.blogId = blogId
      this.loadBlogDetail()
    } else {
      // 创建模式
      this.setData({ mode: 'create' })
    }
    
    // 设置页面标题
    wx.setNavigationBarTitle({
      title: blogId ? '编辑博客' : '创建博客'
    })
    
    // 加载可用标签
    this.loadAvailableTags()
  },

  /**
   * 加载博客详情（编辑模式）
   */
  async loadBlogDetail() {
    try {
      this.setData({ loading: true })
      
      const response = await getBlogDetail(this.blogId)
      
      if (isSuccess(response)) {
        const blog = getData(response)
        
        this.setData({
          blog: {
            title: blog.title || '',
            content_markdown: blog.content_markdown || '',
            summary: blog.summary || '',
            tags: blog.tags || []
          },
          selectedTags: blog.tags || [],
          titleLength: (blog.title || '').length,
          contentLength: (blog.content_markdown || '').length,
          summaryLength: (blog.summary || '').length,
          loading: false
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
        setTimeout(() => {
          wx.navigateBack()
        }, 2000)
      }
    } catch (error) {
      console.error('加载博客详情失败:', error)
      wx.showToast({
        title: '加载失败，请稍后重试',
        icon: 'none'
      })
    }
  },

  /**
   * 加载可用标签
   */
  async loadAvailableTags() {
    // 这里应该调用标签API，暂时使用模拟数据
    const mockTags = [
      { id: 1, name: '技术' },
      { id: 2, name: '生活' },
      { id: 3, name: '思考' },
      { id: 4, name: '学习' },
      { id: 5, name: '工作' }
    ]
    
    this.setData({
      availableTags: mockTags
    })
  },

  /**
   * 标题输入
   */
  onTitleInput(e) {
    const title = e.detail.value
    this.setData({
      'blog.title': title,
      titleLength: title.length,
      'errors.title': null
    })
  },

  /**
   * 内容输入
   */
  onContentInput(e) {
    const content = e.detail.value
    this.setData({
      'blog.content_markdown': content,
      contentLength: content.length,
      'errors.content_markdown': null
    })
  },

  /**
   * 摘要输入
   */
  onSummaryInput(e) {
    const summary = e.detail.value
    this.setData({
      'blog.summary': summary,
      summaryLength: summary.length,
      'errors.summary': null
    })
  },

  /**
   * 选择标签
   */
  onTagSelect(e) {
    const tagId = e.currentTarget.dataset.tagId
    const tag = this.data.availableTags.find(t => t.id === tagId)
    
    if (!tag) return
    
    const selectedTags = [...this.data.selectedTags]
    const existingIndex = selectedTags.findIndex(t => t.id === tagId)
    
    if (existingIndex >= 0) {
      // 取消选择
      selectedTags.splice(existingIndex, 1)
    } else {
      // 选择标签（最多5个）
      if (selectedTags.length < 5) {
        selectedTags.push(tag)
      } else {
        wx.showToast({
          title: '最多选择5个标签',
          icon: 'none'
        })
        return
      }
    }
    
    this.setData({
      selectedTags: selectedTags,
      'blog.tags': selectedTags
    })
  },

  /**
   * 验证表单
   */
  validateForm() {
    const errors = {}
    const { title, content_markdown, summary } = this.data.blog
    
    if (!title.trim()) {
      errors.title = '标题不能为空'
    } else if (title.length > this.data.maxTitleLength) {
      errors.title = `标题不能超过${this.data.maxTitleLength}个字符`
    }
    
    if (!content_markdown.trim()) {
      errors.content_markdown = '内容不能为空'
    } else if (content_markdown.length > this.data.maxContentLength) {
      errors.content_markdown = `内容不能超过${this.data.maxContentLength}个字符`
    }
    
    if (summary && summary.length > this.data.maxSummaryLength) {
      errors.summary = `摘要不能超过${this.data.maxSummaryLength}个字符`
    }
    
    this.setData({ errors })
    return Object.keys(errors).length === 0
  },

  /**
   * 保存博客
   */
  async handleSave() {
    if (!this.validateForm()) {
      wx.showToast({
        title: '请检查表单内容',
        icon: 'none'
      })
      return
    }
    
    if (this.data.saving) return
    
    try {
      this.setData({ saving: true })
      
      const blogData = {
        title: this.data.blog.title.trim(),
        content_markdown: this.data.blog.content_markdown.trim(),
        summary: this.data.blog.summary.trim(),
        tags: this.data.selectedTags.map(tag => tag.id)
      }
      
      let response
      if (this.data.mode === 'edit') {
        response = await updateBlog(this.blogId, blogData)
      } else {
        response = await createBlog(blogData)
      }
      
      if (isSuccess(response)) {
        wx.showToast({
          title: this.data.mode === 'edit' ? '更新成功' : '创建成功',
          icon: 'success'
        })
        
        // 跳转到博客详情页
        const blog = getData(response)
        setTimeout(() => {
          wx.redirectTo({
            url: `/subpages/blog/detail/detail?id=${blog.id}`
          })
        }, 1500)
      } else {
        const fieldErrors = getFieldErrors(response)
        this.setData({ errors: fieldErrors })
        
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('保存博客失败:', error)
      wx.showToast({
        title: '保存失败，请稍后重试',
        icon: 'none'
      })
    } finally {
      this.setData({ saving: false })
    }
  },

  /**
   * 预览博客
   */
  handlePreview() {
    // 这里可以实现预览功能
    wx.showToast({
      title: '预览功能开发中',
      icon: 'none'
    })
  },

  /**
   * 取消编辑
   */
  handleCancel() {
    wx.showModal({
      title: '确认取消',
      content: '取消后将丢失未保存的内容，确定要取消吗？',
      success: (res) => {
        if (res.confirm) {
          wx.navigateBack()
        }
      }
    })
  }
})
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {

  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {

  }
})