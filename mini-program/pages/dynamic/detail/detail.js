const { getDynamicDetail, likeDynamic, deleteDynamic, commentDynamic, getDynamicComments } = require('../../../api/dynamic')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { isLoggedIn, getCurrentUser } = require('../../../utils/auth')
const { formatRelativeTime } = require('../../../utils/format')
const { getUserAvatarUrl } = require('../../../utils/image')

Page({
  data: {
    dynamicId: null,
    dynamic: null,
    userAvatarUrl: '',
    comments: [],
    isAuthor: false,
    loadingComments: false
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ dynamicId: options.id })
      this.loadDynamicDetail()
      this.loadComments()
    }
  },

  // 加载动态详情
  async loadDynamicDetail() {
    wx.showLoading({ title: '加载中...' })

    try {
      const response = await getDynamicDetail(this.data.dynamicId)

      if (isSuccess(response)) {
        const dynamic = getData(response)
        
        // 格式化时间
        dynamic.created_at = formatRelativeTime(dynamic.created_at)
        
        // 检查是否是作者
        let isAuthor = false
        if (isLoggedIn()) {
          const currentUser = getCurrentUser()
          isAuthor = currentUser && currentUser.id === dynamic.user.id
        }

        this.setData({
          dynamic,
          userAvatarUrl: getUserAvatarUrl(dynamic.user),
          isAuthor
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载动态详情失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      wx.hideLoading()
    }
  },

  // 加载评论列表
  async loadComments() {
    this.setData({ loadingComments: true })

    try {
      const response = await getDynamicComments(this.data.dynamicId, {
        page: 1,
        page_size: 100
      })

      if (isSuccess(response)) {
        const data = getData(response)
        this.setData({
          comments: data.items || []
        })
      }
    } catch (error) {
      console.error('加载评论失败:', error)
    } finally {
      this.setData({ loadingComments: false })
    }
  },

  // 点击用户头像
  handleUserTap() {
    if (this.data.dynamic && this.data.dynamic.user) {
      wx.navigateTo({
        url: `/pages/user/profile/profile?id=${this.data.dynamic.user.id}`
      })
    }
  },

  // 点赞/取消点赞
  async handleLike() {
    if (!isLoggedIn()) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    const dynamic = this.data.dynamic
    const originalLiked = dynamic.is_liked
    const originalCount = dynamic.like_count

    // 乐观更新UI
    this.setData({
      'dynamic.is_liked': !originalLiked,
      'dynamic.like_count': originalLiked ? originalCount - 1 : originalCount + 1
    })

    try {
      const response = await likeDynamic(dynamic.id)

      if (isSuccess(response)) {
        const data = getData(response)
        this.setData({
          'dynamic.is_liked': data.liked,
          'dynamic.like_count': data.like_count
        })
      } else {
        // 失败时回滚
        this.setData({
          'dynamic.is_liked': originalLiked,
          'dynamic.like_count': originalCount
        })
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      // 失败时回滚
      this.setData({
        'dynamic.is_liked': originalLiked,
        'dynamic.like_count': originalCount
      })
      wx.showToast({
        title: '操作失败',
        icon: 'none'
      })
    }
  },

  // 预览图片
  handlePreviewImage(e) {
    const index = e.currentTarget.dataset.index
    const images = this.data.dynamic.images

    wx.previewImage({
      current: images[index],
      urls: images
    })
  },

  // 点击关联内容
  handleRelatedContent() {
    const dynamic = this.data.dynamic

    if (dynamic.type === 'blog' && dynamic.content_object_data) {
      wx.navigateTo({
        url: `/pages/blog/detail/detail?id=${dynamic.content_object_data.id}`
      })
    } else if (dynamic.type === 'question' && dynamic.content_object_data) {
      wx.navigateTo({
        url: `/pages/qa/detail/detail?id=${dynamic.content_object_data.id}`
      })
    } else if (dynamic.type === 'follow' && dynamic.content_object_data) {
      wx.navigateTo({
        url: `/pages/user/profile/profile?id=${dynamic.content_object_data.id}`
      })
    }
  },

  // 删除动态
  handleDelete() {
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条动态吗？',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...' })

          try {
            const response = await deleteDynamic(this.data.dynamicId)

            if (isSuccess(response)) {
              wx.hideLoading()
              wx.showToast({
                title: '删除成功',
                icon: 'success'
              })

              // 返回上一页
              setTimeout(() => {
                wx.navigateBack()
              }, 1500)
            } else {
              wx.hideLoading()
              wx.showToast({
                title: getErrorMessage(response),
                icon: 'none'
              })
            }
          } catch (error) {
            wx.hideLoading()
            wx.showToast({
              title: '删除失败',
              icon: 'none'
            })
          }
        }
      }
    })
  },

  // 提交评论
  async handleCommentSubmit(e) {
    const content = e.detail.content

    if (!content || !content.trim()) {
      wx.showToast({
        title: '请输入评论内容',
        icon: 'none'
      })
      return
    }

    if (!isLoggedIn()) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    wx.showLoading({ title: '发送中...' })

    try {
      const response = await commentDynamic(this.data.dynamicId, {
        content: content.trim()
      })

      if (isSuccess(response)) {
        wx.hideLoading()
        wx.showToast({
          title: '评论成功',
          icon: 'success'
        })

        // 更新评论数
        this.setData({
          'dynamic.comment_count': this.data.dynamic.comment_count + 1
        })

        // 重新加载评论列表
        this.loadComments()
      } else {
        wx.hideLoading()
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      wx.hideLoading()
      wx.showToast({
        title: '评论失败',
        icon: 'none'
      })
    }
  },

  // 处理评论删除
  handleCommentDelete(e) {
    // 更新评论数
    this.setData({
      'dynamic.comment_count': Math.max(0, this.data.dynamic.comment_count - 1)
    })

    // 重新加载评论列表
    this.loadComments()
  }
})
