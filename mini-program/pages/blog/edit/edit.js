// pages/blog/edit/edit.js
const { createBlog, updateBlog, getBlogDetail } = require('../../../api/blog')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    blogId: null,
    isEdit: false,
    title: '',
    content: '',
    summary: '',
    showPreview: false,
    submitting: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    const { id } = options
    if (id) {
      // 编辑模式
      this.setData({
        blogId: id,
        isEdit: true
      })
      this.loadBlogDetail(id)
      wx.setNavigationBarTitle({
        title: '编辑博客'
      })
    } else {
      // 创建模式
      wx.setNavigationBarTitle({
        title: '发布博客'
      })
    }
  },

  /**
   * 加载博客详情（编辑模式）
   */
  async loadBlogDetail(blogId) {
    wx.showLoading({ title: '加载中...' })

    try {
      const response = await getBlogDetail(blogId)

      if (isSuccess(response)) {
        const blog = getData(response)
        this.setData({
          title: blog.title || '',
          content: blog.content_markdown || '',
          summary: blog.summary || ''
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      }
    } catch (error) {
      console.error('加载博客失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 标题输入
   */
  onTitleInput(e) {
    this.setData({
      title: e.detail.value
    })
  },

  /**
   * 内容输入
   */
  onContentInput(e) {
    this.setData({
      content: e.detail.value
    })
  },

  /**
   * 摘要输入
   */
  onSummaryInput(e) {
    this.setData({
      summary: e.detail.value
    })
  },

  /**
   * 切换预览
   */
  togglePreview() {
    this.setData({
      showPreview: !this.data.showPreview
    })
  },

  /**
   * 验证表单
   */
  validateForm() {
    const { title, content } = this.data

    if (!title || !title.trim()) {
      wx.showToast({
        title: '请输入标题',
        icon: 'none'
      })
      return false
    }

    if (title.length > 100) {
      wx.showToast({
        title: '标题不能超过100个字符',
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

    return true
  },

  /**
   * 提交博客
   */
  async handleSubmit() {
    if (!this.validateForm()) return
    if (this.data.submitting) return

    this.setData({ submitting: true })
    wx.showLoading({ title: '提交中...' })

    const { blogId, isEdit, title, content, summary } = this.data
    const data = {
      title: title.trim(),
      content_markdown: content.trim(),
      summary: summary.trim() || content.trim().substring(0, 200)
    }

    try {
      let response
      if (isEdit) {
        response = await updateBlog(blogId, data)
      } else {
        response = await createBlog(data)
      }

      if (isSuccess(response)) {
        const blog = getData(response)
        wx.showToast({
          title: isEdit ? '更新成功' : '发布成功',
          icon: 'success'
        })
        
        setTimeout(() => {
          // 跳转到博客详情页
          wx.redirectTo({
            url: `/pages/blog/detail/detail?id=${blog.id}`
          })
        }, 1500)
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none',
          duration: 2000
        })
      }
    } catch (error) {
      console.error('提交博客失败:', error)
      wx.showToast({
        title: '提交失败，请重试',
        icon: 'none'
      })
    } finally {
      this.setData({ submitting: false })
      wx.hideLoading()
    }
  },

  /**
   * 取消编辑
   */
  handleCancel() {
    wx.showModal({
      title: '提示',
      content: '确定要放弃编辑吗？',
      success: (res) => {
        if (res.confirm) {
          wx.navigateBack()
        }
      }
    })
  }
})
