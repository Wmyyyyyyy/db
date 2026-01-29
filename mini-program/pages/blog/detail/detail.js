// pages/blog/detail/detail.js
const { getBlogDetail, likeBlog, collectBlog, deleteBlog } = require('../../../api/blog')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { formatTime } = require('../../../utils/format')
const { getCurrentUser } = require('../../../utils/auth')
const { cacheBlogDetail, getCachedBlogDetail } = require('../../../utils/cache')
const { getUserAvatarUrl } = require('../../../utils/image')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    blog: null,
    authorAvatarUrl: '',
    loading: true,
    isLiked: false,
    isCollected: false,
    likeCount: 0,
    collectCount: 0,
    commentCount: 0,
    isAuthor: false, // 是否是作者
    showActions: false // 显示操作菜单
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    const { id } = options
    if (id) {
      this.loadBlogDetail(id)
    } else {
      wx.showToast({
        title: '博客ID不存在',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    }
    
    // 初始化资源引用
    this.timers = []
    this.eventHandlers = []
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    console.log('博客详情页onUnload - 清理资源')
    
    // 清理所有定时器
    if (this.timers && this.timers.length > 0) {
      this.timers.forEach(timer => {
        clearTimeout(timer)
        clearInterval(timer)
      })
      this.timers = []
    }
    
    // 移除所有事件监听器
    if (this.eventHandlers && this.eventHandlers.length > 0) {
      this.eventHandlers.forEach(handler => {
        if (handler.off) {
          handler.off()
        }
      })
      this.eventHandlers = []
    }
    
    // 清理数据引用
    this.setData({
      blog: null
    })
    
    console.log('博客详情页资源清理完成')
  },

  /**
   * 加载博客详情
   */
  async loadBlogDetail(blogId) {
    this.setData({ loading: true })

    // 先尝试从缓存加载
    const cachedBlog = getCachedBlogDetail(blogId, true) // 忽略过期时间，离线时也能查看
    if (cachedBlog) {
      const currentUser = getCurrentUser()
      const isAuthor = currentUser && cachedBlog.author && currentUser.id === cachedBlog.author.id
      
      this.setData({
        blog: cachedBlog,
        authorAvatarUrl: getUserAvatarUrl(cachedBlog.author),
        isLiked: cachedBlog.is_liked || false,
        isCollected: cachedBlog.is_collected || false,
        likeCount: cachedBlog.like_count || 0,
        collectCount: cachedBlog.collect_count || 0,
        commentCount: cachedBlog.comment_count || 0,
        isAuthor: isAuthor,
        loading: false
      })

      // 设置页面标题
      wx.setNavigationBarTitle({
        title: cachedBlog.title
      })
    }

    try {
      const response = await getBlogDetail(blogId)

      if (isSuccess(response)) {
        const blog = getData(response)
        const currentUser = getCurrentUser()
        const isAuthor = currentUser && blog.author && currentUser.id === blog.author.id
        
        // 缓存博客数据
        cacheBlogDetail(blogId, blog)
        
        this.setData({
          blog: blog,
          authorAvatarUrl: getUserAvatarUrl(blog.author),
          isLiked: blog.is_liked || false,
          isCollected: blog.is_collected || false,
          likeCount: blog.like_count || 0,
          collectCount: blog.collect_count || 0,
          commentCount: blog.comment_count || 0,
          isAuthor: isAuthor,
          loading: false
        })

        // 设置页面标题
        wx.setNavigationBarTitle({
          title: blog.title
        })
      } else {
        // 如果有缓存数据，即使请求失败也不显示错误
        if (!cachedBlog) {
          wx.showToast({
            title: getErrorMessage(response),
            icon: 'none'
          })
          setTimeout(() => {
            wx.navigateBack()
          }, 1500)
        }
      }
    } catch (error) {
      console.error('加载博客详情失败:', error)
      // 如果有缓存数据，即使请求失败也不显示错误
      if (!cachedBlog) {
        wx.showToast({
          title: '加载失败',
          icon: 'none'
        })
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      }
    }
  },

  /**
   * 显示操作菜单
   */
  showActionMenu() {
    if (!this.data.isAuthor) return

    wx.showActionSheet({
      itemList: ['编辑', '删除'],
      success: (res) => {
        if (res.tapIndex === 0) {
          this.handleEdit()
        } else if (res.tapIndex === 1) {
          this.handleDelete()
        }
      }
    })
  },

  /**
   * 编辑博客
   */
  handleEdit() {
    if (!this.data.blog) return

    wx.navigateTo({
      url: `/pages/blog/edit/edit?id=${this.data.blog.id}`
    })
  },

  /**
   * 删除博客
   */
  handleDelete() {
    if (!this.data.blog) return

    wx.showModal({
      title: '确认删除',
      content: '删除后无法恢复，确定要删除这篇博客吗？',
      confirmText: '删除',
      confirmColor: '#d97a6a',
      success: async (res) => {
        if (res.confirm) {
          await this.confirmDelete()
        }
      }
    })
  },

  /**
   * 确认删除
   */
  async confirmDelete() {
    const blogId = this.data.blog.id
    wx.showLoading({ title: '删除中...' })

    try {
      const response = await deleteBlog(blogId)

      if (isSuccess(response)) {
        wx.showToast({
          title: '删除成功',
          icon: 'success'
        })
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
      console.error('删除博客失败:', error)
      wx.showToast({
        title: '删除失败',
        icon: 'none'
      })
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 点赞
   */
  async handleLike() {
    if (!this.data.blog) return

    const blogId = this.data.blog.id
    const wasLiked = this.data.isLiked

    // 乐观更新UI
    this.setData({
      isLiked: !wasLiked,
      likeCount: wasLiked ? this.data.likeCount - 1 : this.data.likeCount + 1
    })

    try {
      const response = await likeBlog(blogId)

      if (!isSuccess(response)) {
        // 失败时回滚
        this.setData({
          isLiked: wasLiked,
          likeCount: wasLiked ? this.data.likeCount + 1 : this.data.likeCount - 1
        })
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      // 失败时回滚
      this.setData({
        isLiked: wasLiked,
        likeCount: wasLiked ? this.data.likeCount + 1 : this.data.likeCount - 1
      })
      wx.showToast({
        title: '操作失败',
        icon: 'none'
      })
    }
  },

  /**
   * 收藏
   */
  async handleCollect() {
    if (!this.data.blog) return

    const blogId = this.data.blog.id
    const wasCollected = this.data.isCollected

    // 乐观更新UI
    this.setData({
      isCollected: !wasCollected,
      collectCount: wasCollected ? this.data.collectCount - 1 : this.data.collectCount + 1
    })

    try {
      const response = await collectBlog(blogId)

      if (!isSuccess(response)) {
        // 失败时回滚
        this.setData({
          isCollected: wasCollected,
          collectCount: wasCollected ? this.data.collectCount + 1 : this.data.collectCount - 1
        })
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      // 失败时回滚
      this.setData({
        isCollected: wasCollected,
        collectCount: wasCollected ? this.data.collectCount + 1 : this.data.collectCount - 1
      })
      wx.showToast({
        title: '操作失败',
        icon: 'none'
      })
    }
  },

  /**
   * 评论数变化
   */
  handleCommentCountChange(e) {
    this.setData({
      commentCount: e.detail.count
    })
  },

  /**
   * 需要登录
   */
  handleNeedLogin(e) {
    wx.showToast({
      title: '请先登录',
      icon: 'none'
    })
    setTimeout(() => {
      wx.navigateTo({
        url: '/pages/auth/login/login'
      })
    }, 1500)
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    const { blog } = this.data
    return {
      title: blog ? blog.title : '静心启慧 - 博客详情',
      path: `/pages/blog/detail/detail?id=${blog ? blog.id : ''}`
    }
  }
})
