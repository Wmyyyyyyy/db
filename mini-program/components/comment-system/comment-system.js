/**
 * 统一评论系统组件（容器组件）
 * 职责：组合子组件、管理全局状态、处理组件间通信
 * 
 * 重构说明：
 * - 使用服务层封装业务逻辑
 * - 拆分为 comment-list 和 comment-input 子组件
 * - 简化容器组件职责
 */

const { commentService } = require('../../services/comment-service')
const { isLoggedIn, getCurrentUser } = require('../../utils/auth')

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
    },
    // 是否显示评论输入框
    showInput: {
      type: Boolean,
      value: true
    },
    // 是否自动加载评论
    autoLoad: {
      type: Boolean,
      value: true
    }
  },

  /**
   * 组件数据
   */
  data: {
    // 评论列表数据
    comments: [],
    total: 0,
    page: 1,
    pageSize: 20,
    hasMore: true,
    loading: false,
    
    // 评论输入状态
    showCommentInput: false,
    replyTo: null,
    submitting: false,
    
    // 当前用户
    currentUser: null
  },

  /**
   * 组件生命周期
   */
  lifetimes: {
    attached() {
      // 获取当前用户
      const user = getCurrentUser()
      this.setData({ currentUser: user })
      
      // 初始化资源引用
      this.timers = []
      this.eventHandlers = []
      
      // 自动加载评论
      if (this.properties.autoLoad) {
        this.loadComments()
      }
    },
    
    detached() {
      console.log('评论系统组件detached - 清理资源')
      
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
        comments: [],
        currentUser: null
      })
      
      console.log('评论系统组件资源清理完成')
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
        // 使用服务层加载数据
        const data = await commentService.getComments(
          this.properties.contentType,
          this.properties.contentId,
          {
            page: this.data.page,
            pageSize: this.data.pageSize
          }
        )

        // 合并数据
        const newComments = refresh ? data.items : [...this.data.comments, ...data.items]

        this.setData({
          comments: newComments,
          total: data.total,
          hasMore: newComments.length < data.total
        })

        // 通知父组件评论数变化
        this.triggerEvent('commentcountchange', { count: data.total })
      } catch (error) {
        console.error('加载评论失败:', error)
        wx.showToast({
          title: error.message || '加载评论失败',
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
     * 刷新评论列表
     */
    refresh() {
      this.loadComments(true)
    },

    /**
     * 显示评论输入框
     */
    handleShowInput() {
      if (!isLoggedIn()) {
        this.triggerEvent('needlogin', { action: 'comment' })
        return
      }

      this.setData({
        showCommentInput: true,
        replyTo: null
      })
    },

    /**
     * 回复评论
     */
    handleReply(e) {
      const { comment } = e.detail

      if (!isLoggedIn()) {
        this.triggerEvent('needlogin', { action: 'reply' })
        return
      }

      this.setData({
        showCommentInput: true,
        replyTo: comment
      })
    },

    /**
     * 提交评论
     */
    async handleSubmit(e) {
      const { content } = e.detail

      this.setData({ submitting: true })
      wx.showLoading({ title: '提交中...' })

      try {
        // 使用服务层创建评论
        await commentService.createComment({
          content_type: this.properties.contentType,
          content_id: this.properties.contentId,
          content: content,
          parent_id: this.data.replyTo ? this.data.replyTo.id : null
        })

        wx.hideLoading()
        wx.showToast({
          title: '评论成功',
          icon: 'success'
        })

        // 清空输入框
        this.setData({
          showCommentInput: false,
          replyTo: null
        })

        // 清空子组件输入框
        const inputComponent = this.selectComponent('#comment-input')
        if (inputComponent && inputComponent.clear) {
          inputComponent.clear()
        }

        // 刷新评论列表
        this.refresh()
      } catch (error) {
        console.error('提交评论失败:', error)
        wx.hideLoading()
        wx.showToast({
          title: error.message || '评论失败',
          icon: 'none'
        })
      } finally {
        this.setData({ submitting: false })
      }
    },

    /**
     * 取消评论
     */
    handleCancel() {
      this.setData({
        showCommentInput: false,
        replyTo: null
      })
    },

    /**
     * 点赞评论
     */
    async handleLike(e) {
      const { commentId } = e.detail

      if (!isLoggedIn()) {
        this.triggerEvent('needlogin', { action: 'like_comment' })
        return
      }

      try {
        // 使用服务层点赞
        await commentService.likeComment(commentId)

        // 更新本地状态
        this.updateCommentLikeStatus(commentId)
      } catch (error) {
        console.error('点赞评论失败:', error)
        wx.showToast({
          title: error.message || '操作失败',
          icon: 'none'
        })
      }
    },

    /**
     * 更新评论点赞状态（递归更新）
     */
    updateCommentLikeStatus(commentId) {
      const updateComment = (comments) => {
        return comments.map(comment => {
          if (comment.id === commentId) {
            return {
              ...comment,
              is_liked: !comment.is_liked,
              like_count: comment.is_liked ? comment.like_count - 1 : comment.like_count + 1
            }
          }
          if (comment.replies && comment.replies.length > 0) {
            return {
              ...comment,
              replies: updateComment(comment.replies)
            }
          }
          return comment
        })
      }

      this.setData({
        comments: updateComment(this.data.comments)
      })
    },

    /**
     * 删除评论
     */
    async handleDelete(e) {
      const { commentId } = e.detail

      wx.showModal({
        title: '确认删除',
        content: '删除后无法恢复，确定要删除这条评论吗？',
        confirmText: '删除',
        confirmColor: '#d97a6a',
        success: async (res) => {
          if (res.confirm) {
            await this.confirmDelete(commentId)
          }
        }
      })
    },

    /**
     * 确认删除评论
     */
    async confirmDelete(commentId) {
      wx.showLoading({ title: '删除中...' })

      try {
        // 使用服务层删除评论
        await commentService.deleteComment(
          commentId,
          this.properties.contentType,
          this.properties.contentId
        )

        wx.hideLoading()
        wx.showToast({
          title: '删除成功',
          icon: 'success'
        })

        // 刷新评论列表
        this.refresh()
      } catch (error) {
        console.error('删除评论失败:', error)
        wx.hideLoading()
        wx.showToast({
          title: error.message || '删除失败',
          icon: 'none'
        })
      }
    }
  }
})
