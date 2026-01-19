/**
 * 评论输入框组件
 */

const { createComment } = require('../../api/interaction')
const { isSuccess, getErrorMessage } = require('../../utils/response')
const { isLoggedIn } = require('../../utils/auth')

Component({
  /**
   * 组件属性
   */
  properties: {
    // 是否显示
    show: {
      type: Boolean,
      value: false
    },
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
    // 回复的评论ID（可选）
    parentId: {
      type: Number,
      value: null
    },
    // 回复的用户名（可选）
    replyTo: {
      type: String,
      value: ''
    }
  },

  /**
   * 组件数据
   */
  data: {
    content: '',
    submitting: false,
    placeholder: '写下你的评论...'
  },

  /**
   * 组件方法
   */
  methods: {
    /**
     * 处理输入
     */
    handleInput(e) {
      this.setData({
        content: e.detail.value
      })
    },

    /**
     * 提交评论
     */
    async handleSubmit() {
      const content = this.data.content.trim()

      // 验证内容
      if (!content) {
        wx.showToast({
          title: '请输入评论内容',
          icon: 'none'
        })
        return
      }

      // 检查登录状态
      if (!isLoggedIn()) {
        this.triggerEvent('needlogin', { action: 'comment' })
        return
      }

      this.setData({ submitting: true })

      try {
        const response = await createComment({
          content_type: this.properties.contentType,
          object_id: this.properties.contentId,
          content: content,
          parent_id: this.properties.parentId
        })

        if (isSuccess(response)) {
          wx.showToast({
            title: '评论成功',
            icon: 'success'
          })

          // 清空输入
          this.setData({ content: '' })

          // 触发成功事件
          this.triggerEvent('success')

          // 关闭输入框
          this.handleClose()
        } else {
          wx.showToast({
            title: getErrorMessage(response),
            icon: 'none'
          })
        }
      } catch (error) {
        console.error('提交评论失败:', error)
        wx.showToast({
          title: '评论失败',
          icon: 'none'
        })
      } finally {
        this.setData({ submitting: false })
      }
    },

    /**
     * 关闭输入框
     */
    handleClose() {
      this.triggerEvent('close')
    },

    /**
     * 取消回复
     */
    handleCancelReply() {
      this.triggerEvent('cancelreply')
    },

    /**
     * 阻止遮罩层滚动穿透
     */
    preventMove() {
      return false
    }
  }
})
