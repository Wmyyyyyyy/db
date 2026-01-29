/**
 * 评论列表组件
 * 负责渲染评论列表和处理列表交互
 */

Component({
  /**
   * 组件属性
   */
  properties: {
    // 评论列表
    comments: {
      type: Array,
      value: []
    },
    // 加载状态
    loading: {
      type: Boolean,
      value: false
    },
    // 是否还有更多
    hasMore: {
      type: Boolean,
      value: true
    },
    // 当前用户ID
    currentUserId: {
      type: Number,
      value: null
    },
    // 总数
    total: {
      type: Number,
      value: 0
    }
  },

  /**
   * 组件数据
   */
  data: {
    isEmpty: true
  },

  /**
   * 数据监听器
   */
  observers: {
    'comments': function(comments) {
      this.setData({
        isEmpty: !comments || comments.length === 0
      })
    }
  },

  /**
   * 组件方法
   */
  methods: {
    /**
     * 加载更多
     */
    handleLoadMore() {
      if (!this.data.hasMore || this.data.loading) {
        return
      }
      this.triggerEvent('loadmore')
    },

    /**
     * 回复评论
     */
    handleReply(e) {
      this.triggerEvent('reply', e.detail)
    },

    /**
     * 删除评论
     */
    handleDelete(e) {
      this.triggerEvent('delete', e.detail)
    },

    /**
     * 点赞评论
     */
    handleLike(e) {
      this.triggerEvent('like', e.detail)
    }
  }
})
