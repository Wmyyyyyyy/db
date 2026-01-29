// subpages/blog/detail/detail.js
const { getBlogDetail, likeBlog, collectBlog } = require('../../../api/blog')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { requireAuth } = require('../../../utils/auth')
const { getCurrentPageUrl } = require('../../../utils/navigation')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    // 博客数据
    blog: null,

    // 加载状态
    loading: true,

    // 错误状态
    error: null,

    // 交互状态
    isLiking: false,
    isCollecting: false,

    // 用户交互状态
    isLiked: false,
    isCollected: false,

    // 统计数据
    likeCount: 0,
    collectCount: 0,
    viewCount: 0,

    // 作者信息
    author: null,

    // 标签列表
    tags: [],

    // 相关推荐
    relatedBlogs: []
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('=== 博客详情页 onLoad 被调用 ===')
    console.log('接收到的参数:', options)

    const blogId = options.id
    if (!blogId) {
      console.error('博客ID为空')
      this.setData({
        error: '博客ID不能为空',
        loading: false
      })
      return
    }

    console.log('博客ID:', blogId)
    this.blogId = blogId

    console.log('准备加载博客详情')
    this.loadBlogDetail()
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {
    // 设置页面标题
    if (this.data.blog && this.data.blog.title) {
      wx.setNavigationBarTitle({
        title: this.data.blog.title.length > 10
          ? this.data.blog.title.substring(0, 10) + '...'
          : this.data.blog.title
      })
    }
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 页面显示时可以刷新交互状态
  },

  /**
   * 加载博客详情
   */
  async loadBlogDetail() {
    console.log('=== loadBlogDetail 开始执行 ===')
    console.log('博客ID:', this.blogId)

    try {
      this.setData({ loading: true, error: null })

      console.log('准备调用 getBlogDetail API')
      const response = await getBlogDetail(this.blogId)
      console.log('API 响应:', response)

      if (isSuccess(response)) {
        const blog = getData(response)
        console.log('博客数据:', blog)

        this.setData({
          blog: blog,
          author: blog.author,
          tags: blog.tags || [],
          likeCount: blog.like_count || 0,
          collectCount: blog.collect_count || 0,
          viewCount: blog.view_count || 0,
          isLiked: blog.is_liked || false,
          isCollected: blog.is_collected || false,
          loading: false
        })

        console.log('博客数据设置完成')

        // 设置页面标题
        if (blog.title) {
          wx.setNavigationBarTitle({
            title: blog.title.length > 10
              ? blog.title.substring(0, 10) + '...'
              : blog.title
          })
        }

        // 加载相关推荐（可选）
        this.loadRelatedBlogs()

      } else {
        console.error('API 响应失败:', response)
        this.setData({
          error: getErrorMessage(response),
          loading: false
        })
      }
    } catch (error) {
      console.error('加载博客详情失败:', error)
      this.setData({
        error: '网络请求失败，请稍后重试',
        loading: false
      })
    }
  },

  /**
   * 加载相关推荐博客
   */
  async loadRelatedBlogs() {
    // 这里可以根据标签或作者加载相关博客
    // 暂时留空，后续可以扩展
  },

  /**
   * 点赞博客
   */
  async handleLike() {
    if (this.data.isLiking) return

    // 检查登录状态
    if (!requireAuth(getCurrentPageUrl())) {
      return
    }

    try {
      this.setData({ isLiking: true })

      const response = await likeBlog(this.blogId)

      if (isSuccess(response)) {
        const newIsLiked = !this.data.isLiked
        const newLikeCount = newIsLiked
          ? this.data.likeCount + 1
          : this.data.likeCount - 1

        this.setData({
          isLiked: newIsLiked,
          likeCount: newLikeCount
        })

        wx.showToast({
          title: newIsLiked ? '点赞成功' : '取消点赞',
          icon: 'success'
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('点赞失败:', error)
      wx.showToast({
        title: '操作失败，请稍后重试',
        icon: 'none'
      })
    } finally {
      this.setData({ isLiking: false })
    }
  },

  /**
   * 收藏博客
   */
  async handleCollect() {
    if (this.data.isCollecting) return

    // 检查登录状态
    if (!requireAuth(getCurrentPageUrl())) {
      return
    }

    try {
      this.setData({ isCollecting: true })

      const response = await collectBlog(this.blogId)

      if (isSuccess(response)) {
        const newIsCollected = !this.data.isCollected
        const newCollectCount = newIsCollected
          ? this.data.collectCount + 1
          : this.data.collectCount - 1

        this.setData({
          isCollected: newIsCollected,
          collectCount: newCollectCount
        })

        wx.showToast({
          title: newIsCollected ? '收藏成功' : '取消收藏',
          icon: 'success'
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('收藏失败:', error)
      wx.showToast({
        title: '操作失败，请稍后重试',
        icon: 'none'
      })
    } finally {
      this.setData({ isCollecting: false })
    }
  },

  /**
   * 分享博客
   */
  handleShare() {
    // 触发微信分享
    return {
      title: this.data.blog.title,
      desc: this.data.blog.summary,
      path: `/subpages/blog/detail/detail?id=${this.blogId}`
    }
  },

  /**
   * 查看作者主页
   */
  handleViewAuthor() {
    if (this.data.author && this.data.author.id) {
      wx.navigateTo({
        url: `/subpages/user/profile/profile?id=${this.data.author.id}`
      })
    }
  },

  /**
   * 编辑博客
   */
  handleEdit() {
    wx.navigateTo({
      url: `/subpages/blog/edit/edit?id=${this.blogId}`
    })
  },

  /**
   * 重新加载
   */
  handleRetry() {
    this.loadBlogDetail()
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return this.handleShare()
  },

  /**
   * 用户点击右上角分享到朋友圈
   */
  onShareTimeline() {
    return this.handleShare()
  }
})