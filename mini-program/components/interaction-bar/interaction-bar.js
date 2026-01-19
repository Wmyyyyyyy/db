/**
 * 互动栏组件
 * 提供点赞、收藏、评论功能
 */

const { isLoggedIn } = require('../../utils/auth')

Component({
  /**
   * 组件属性
   */
  properties: {
    // 内容类型: 'blog', 'question', 'dynamic'
    contentType: {
      type: String,
      value: 'blog'
    },
    // 内容ID
    contentId: {
      type: Number,
      required: true
    },
    // 是否已点赞
    isLiked: {
      type: Boolean,
      value: false
    },
    // 是否已收藏
    isCollected: {
      type: Boolean,
      value: false
    },
    // 点赞数
    likeCount: {
      type: Number,
      value: 0
    },
    // 收藏数
    collectCount: {
      type: Number,
      value: 0
    },
    // 评论数
    commentCount: {
      type: Number,
      value: 0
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
     * 处理点赞
     */
    handleLike() {
      // 检查登录状态
      if (!isLoggedIn()) {
        this.triggerEvent('needlogin', { action: 'like' })
        return
      }

      // 触发点赞事件
      this.triggerEvent('like', {
        contentType: this.properties.contentType,
        contentId: this.properties.contentId,
        isLiked: this.properties.isLiked
      })
    },

    /**
     * 处理收藏
     */
    handleCollect() {
      // 检查登录状态
      if (!isLoggedIn()) {
        this.triggerEvent('needlogin', { action: 'collect' })
        return
      }

      // 触发收藏事件
      this.triggerEvent('collect', {
        contentType: this.properties.contentType,
        contentId: this.properties.contentId,
        isCollected: this.properties.isCollected
      })
    },

    /**
     * 处理评论
     */
    handleComment() {
      // 触发评论事件（评论可以不登录查看，但提交需要登录）
      this.triggerEvent('comment', {
        contentType: this.properties.contentType,
        contentId: this.properties.contentId
      })
    }
  }
})
