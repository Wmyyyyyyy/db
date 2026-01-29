/**
 * 递归评论项组件
 * 支持无限层级嵌套回复
 */

Component({
  options: {
    // 允许组件递归引用自己
    addGlobalClass: true
  },

  /**
   * 组件属性
   */
  properties: {
    // 评论数据
    comment: {
      type: Object,
      required: true
    },
    // 当前用户
    currentUser: {
      type: Object,
      value: null
    },
    // 当前层级（用于限制嵌套深度）
    level: {
      type: Number,
      value: 1
    },
    // 最大层级
    maxLevel: {
      type: Number,
      value: 3
    }
  },

  /**
   * 组件数据
   */
  data: {},

  /**
   * 组件方法
   */
  methods: {
    /**
     * 点赞评论
     */
    handleLike() {
      this.triggerEvent('like', {
        commentId: this.properties.comment.id
      })
    },

    /**
     * 回复评论
     */
    handleReply() {
      this.triggerEvent('reply', {
        comment: this.properties.comment,
        user: this.properties.comment.author
      })
    },

    /**
     * 删除评论
     */
    handleDelete() {
      this.triggerEvent('delete', {
        commentId: this.properties.comment.id
      })
    },

    /**
     * 冒泡回复事件（用于子评论）
     */
    handleReplyBubble(e) {
      this.triggerEvent('reply', e.detail)
    },

    /**
     * 冒泡点赞事件（用于子评论）
     */
    handleLikeBubble(e) {
      this.triggerEvent('like', e.detail)
    },

    /**
     * 冒泡删除事件（用于子评论）
     */
    handleDeleteBubble(e) {
      this.triggerEvent('delete', e.detail)
    }
  }
})
