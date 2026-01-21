// subpages/dynamic/detail/detail.js

const { getDynamicDetail, getDynamicComments, commentDynamic, likeDynamic, deleteDynamic } = require('../../../api/dynamic')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { isLoggedIn, getCurrentUser } = require('../../../utils/auth')
const { getUserAvatarUrl } = require('../../../utils/image')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    dynamicId: null,
    dynamic: null,
    comments: [],
    
    // 分页相关
    page: 1,
    pageSize: 20,
    total: 0,
    hasMore: true,
    
    // 状态控制
    loading: false,
    commentsLoading: false,
    submitting: false,
    liking: false,
    
    // 评论相关
    showCommentInput: false,
    commentContent: '',
    
    // 用户信息
    currentUser: null,
    isLoggedIn: false,
    isOwner: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('Dynamic Detail onLoad:', options)
    
    if (!options.id) {
      wx.showToast({
        title: '动态ID不能为空',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }

    const currentUser = getCurrentUser()
    this.setData({
      dynamicId: parseInt(options.id),
      currentUser,
      isLoggedIn: isLoggedIn()
    })

    this.loadDynamicDetail()
    this.loadComments()
  },

  /**
   * 加载动态详情
   */
  async loadDynamicDetail() {
    this.setData({ loading: true })

    try {
      const response = await getDynamicDetail(this.data.dynamicId)
      
      if (isSuccess(response)) {
        const dynamic = getData(response)
        const isOwner = this.data.currentUser && this.data.currentUser.id === dynamic.user.id
        
        // 处理用户头像URL
        const userAvatarUrl = getUserAvatarUrl(dynamic.user)
        
        this.setData({ 
          dynamic,
          userAvatarUrl,
          isOwner
        })
        
        // 设置页面标题
        wx.setNavigationBarTitle({
          title: `${dynamic.user.username}的动态`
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
      this.setData({ loading: false })
    }
  },

  /**
   * 加载评论列表
   */
  async loadComments(isRefresh = false) {
    if (this.data.commentsLoading || (!this.data.hasMore && !isRefresh)) return

    this.setData({ commentsLoading: true })

    const page = isRefresh ? 1 : this.data.page

    try {
      const response = await getDynamicComments(this.data.dynamicId, {
        page,
        page_size: this.data.pageSize
      })

      if (isSuccess(response)) {
        const data = getData(response)
        
        // 处理评论中的用户头像URL
        const commentsWithAvatars = data.items.map(comment => ({
          ...comment,
          userAvatarUrl: getUserAvatarUrl(comment.user)
        }))
        
        const newComments = isRefresh ? commentsWithAvatars : [...this.data.comments, ...commentsWithAvatars]
        
        this.setData({
          comments: newComments,
          total: data.total,
          page: data.page,
          hasMore: newComments.length < data.total
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载评论列表失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ commentsLoading: false })
    }
  },

  /**
   * 点赞/取消点赞
   */
  async toggleLike() {
    if (!this.data.isLoggedIn) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    if (this.data.liking) return

    this.setData({ liking: true })

    try {
      const response = await likeDynamic(this.data.dynamicId)

      if (isSuccess(response)) {
        const data = getData(response)
        this.setData({
          dynamic: {
            ...this.data.dynamic,
            is_liked: data.is_liked,
            like_count: data.like_count
          }
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('点赞操作失败:', error)
      wx.showToast({
        title: '操作失败',
        icon: 'none'
      })
    } finally {
      this.setData({ liking: false })
    }
  },

  /**
   * 显示评论输入框
   */
  showCommentInput() {
    if (!this.data.isLoggedIn) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    this.setData({ showCommentInput: true })
  },

  /**
   * 隐藏评论输入框
   */
  hideCommentInput() {
    this.setData({ 
      showCommentInput: false,
      commentContent: ''
    })
  },

  /**
   * 评论内容输入
   */
  onCommentInput(e) {
    this.setData({
      commentContent: e.detail.value
    })
  },

  /**
   * 提交评论
   */
  async submitComment() {
    const content = this.data.commentContent.trim()
    
    if (!content) {
      wx.showToast({
        title: '请输入评论内容',
        icon: 'none'
      })
      return
    }

    this.setData({ submitting: true })

    try {
      const response = await commentDynamic(this.data.dynamicId, {
        content: content
      })

      if (isSuccess(response)) {
        wx.showToast({
          title: '评论发布成功',
          icon: 'success'
        })
        
        this.hideCommentInput()
        this.loadComments(true) // 刷新评论列表
        
        // 更新动态的评论数
        this.setData({
          dynamic: {
            ...this.data.dynamic,
            comment_count: this.data.dynamic.comment_count + 1
          }
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('提交评论失败:', error)
      wx.showToast({
        title: '提交失败',
        icon: 'none'
      })
    } finally {
      this.setData({ submitting: false })
    }
  },

  /**
   * 删除动态
   */
  deleteDynamic() {
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条动态吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const response = await deleteDynamic(this.data.dynamicId)
            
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
            console.error('删除动态失败:', error)
            wx.showToast({
              title: '删除失败',
              icon: 'none'
            })
          }
        }
      }
    })
  },

  /**
   * 预览图片
   */
  previewImage(e) {
    const current = e.currentTarget.dataset.src
    const urls = this.data.dynamic.images || []
    
    wx.previewImage({
      current,
      urls
    })
  },

  /**
   * 点击用户头像
   */
  onUserTap(e) {
    const userId = e.currentTarget.dataset.userId
    if (userId) {
      wx.navigateTo({
        url: `/subpages/user/profile/profile?id=${userId}`
      })
    }
  },

  /**
   * 复制动态链接
   */
  copyDynamicLink() {
    const link = `pages/dynamic/detail?id=${this.data.dynamicId}`
    wx.setClipboardData({
      data: link,
      success: () => {
        wx.showToast({
          title: '链接已复制',
          icon: 'success'
        })
      }
    })
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {
    this.loadDynamicDetail()
    this.loadComments(true)
    wx.stopPullDownRefresh()
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {
    if (this.data.hasMore) {
      this.setData({
        page: this.data.page + 1
      })
      this.loadComments()
    }
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    const dynamic = this.data.dynamic
    return {
      title: dynamic ? `${dynamic.user.username}的动态` : '动态详情',
      path: `/subpages/dynamic/detail/detail?id=${this.data.dynamicId}`,
      imageUrl: dynamic && dynamic.images && dynamic.images.length > 0 ? dynamic.images[0] : ''
    }
  }
})