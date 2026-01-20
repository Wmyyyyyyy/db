/**
 * 评论列表组件
 */

const { getComments, likeComment } = require('../../api/interaction')
const { isSuccess, getData, getErrorMessage, getPaginationData } = require('../../utils/response')
const { isLoggedIn } = require('../../utils/auth')
const { formatTime } = require('../../utils/format')
const { getUserAvatarUrl } = require('../../utils/image')

Component({
  /**
   * 组件属性
   */
  properties: {
    // 内容类型: 'blog', 'question', 'dynamic'
    contentType: {
      type: String,
      required: true
    },
    // 内容ID
    contentId: {
      type: Number,
      required: true
    }
  },

  /**
   * 组件数据
   */
  data: {
    comments: [],
    total: 0,
    page: 1,
    pageSize: 20,
    hasMore: true,
    loading: false
  },

  /**
   * 组件生命周期
   */
  lifetimes: {
    attached() {
      this.loadComments()
    }
  },

  /**
   * 组件方法
   */
  methods: {
    /**
     * 加载评论列表
     */
    async loadComments(refresh = false) {
      if (this.data.loading) return

      // 如果是刷新，重置页码
      if (refresh) {
        this.setData({
          page: 1,
          comments: [],
          hasMore: true
        })
      }

      this.setData({ loading: true })

      try {
        const response = await getComments(
          this.properties.contentType,
          this.properties.contentId,
          {
            page: this.data.page,
            page_size: this.data.pageSize
          }
        )

        if (isSuccess(response)) {
          const paginationData = getPaginationData(response)
          const newComments = paginationData.items.map(comment => ({
            ...comment,
            created_at: formatTime(comment.created_at),
            authorAvatarUrl: getUserAvatarUrl(comment.author)
          }))

          this.setData({
            comments: refresh ? newComments : [...this.data.comments, ...newComments],
            total: paginationData.total,
            hasMore: this.data.comments.length + newComments.length < paginationData.total
          })

          // 通知父组件评论数变化
          this.triggerEvent('commentcountchange', { count: paginationData.total })
        } else {
          wx.showToast({
            title: getErrorMessage(response),
            icon: 'none'
          })
        }
      } catch (error) {
        console.error('加载评论失败:', error)
        wx.showToast({
          title: '加载评论失败',
          icon: 'none'
        })
      } finally {
        this.setData({ loading: false })
      }
    },

    /**
     * 加载更多评论
     */
    handleLoadMore() {
      if (!this.data.hasMore || this.data.loading) return

      this.setData({
        page: this.data.page + 1
      })
      this.loadComments()
    },

    /**
     * 点赞评论
     */
    async handleLikeComment(e) {
      const { id, liked } = e.currentTarget.dataset

      // 检查登录状态
      if (!isLoggedIn()) {
        this.triggerEvent('needlogin', { action: 'like_comment' })
        return
      }

      try {
        const response = await likeComment(id)

        if (isSuccess(response)) {
          // 更新评论点赞状态
          const comments = this.data.comments.map(comment => {
            if (comment.id === id) {
              return {
                ...comment,
                is_liked: !liked,
                like_count: liked ? comment.like_count - 1 : comment.like_count + 1
              }
            }
            return comment
          })

          this.setData({ comments })

          wx.showToast({
            title: liked ? '取消点赞' : '点赞成功',
            icon: 'success'
          })
        } else {
          wx.showToast({
            title: getErrorMessage(response),
            icon: 'none'
          })
        }
      } catch (error) {
        console.error('点赞评论失败:', error)
        wx.showToast({
          title: '操作失败',
          icon: 'none'
        })
      }
    },

    /**
     * 回复评论
     */
    handleReply(e) {
      const { id, username } = e.currentTarget.dataset
      
      // 触发回复事件
      this.triggerEvent('reply', {
        commentId: id,
        username: username
      })
    },

    /**
     * 刷新评论列表（供外部调用）
     */
    refresh() {
      this.loadComments(true)
    }
  }
})
