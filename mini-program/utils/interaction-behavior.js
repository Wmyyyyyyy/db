/**
 * 互动行为混入
 * 为页面提供通用的互动功能处理
 */

const { handleLike, handleCollect, handleNeedLogin } = require('./interaction')
const { isLoggedIn } = require('./auth')

/**
 * 互动行为混入
 * 使用方法：在页面的behaviors数组中引入
 * 
 * 示例：
 * const interactionBehavior = require('../../utils/interaction-behavior')
 * Page({
 *   behaviors: [interactionBehavior],
 *   // ... 其他配置
 * })
 */
module.exports = Behavior({
  data: {
    // 互动状态
    interactionState: {
      isLiked: false,
      isCollected: false,
      likeCount: 0,
      collectCount: 0,
      commentCount: 0
    },
    // 显示评论输入框
    showCommentInput: false,
    // 回复信息
    replyInfo: {
      commentId: null,
      username: ''
    }
  },

  methods: {
    /**
     * 处理点赞
     * @param {Object} e - 事件对象
     */
    onLike(e) {
      const { contentType, contentId, isLiked } = e.detail || e.currentTarget.dataset

      handleLike({
        contentType: contentType || this.data.contentType,
        contentId: contentId || this.data.contentId,
        isLiked: isLiked !== undefined ? isLiked : this.data.interactionState.isLiked,
        onSuccess: (newIsLiked) => {
          this.setData({
            'interactionState.isLiked': newIsLiked,
            'interactionState.likeCount': newIsLiked 
              ? this.data.interactionState.likeCount + 1 
              : this.data.interactionState.likeCount - 1
          })
        },
        onNeedLogin: () => {
          this.onNeedLogin({ action: 'like' })
        }
      })
    },

    /**
     * 处理收藏
     * @param {Object} e - 事件对象
     */
    onCollect(e) {
      const { contentType, contentId, isCollected } = e.detail || e.currentTarget.dataset

      handleCollect({
        contentType: contentType || this.data.contentType,
        contentId: contentId || this.data.contentId,
        isCollected: isCollected !== undefined ? isCollected : this.data.interactionState.isCollected,
        onSuccess: (newIsCollected) => {
          this.setData({
            'interactionState.isCollected': newIsCollected,
            'interactionState.collectCount': newIsCollected 
              ? this.data.interactionState.collectCount + 1 
              : this.data.interactionState.collectCount - 1
          })
        },
        onNeedLogin: () => {
          this.onNeedLogin({ action: 'collect' })
        }
      })
    },

    /**
     * 处理评论按钮点击
     * @param {Object} e - 事件对象
     */
    onComment(e) {
      // 显示评论输入框
      this.setData({
        showCommentInput: true,
        replyInfo: {
          commentId: null,
          username: ''
        }
      })
    },

    /**
     * 处理回复评论
     * @param {Object} e - 事件对象
     */
    onReply(e) {
      const { commentId, username } = e.detail

      // 检查登录状态
      if (!isLoggedIn()) {
        this.onNeedLogin({ action: 'comment' })
        return
      }

      // 显示评论输入框并设置回复信息
      this.setData({
        showCommentInput: true,
        replyInfo: {
          commentId,
          username
        }
      })
    },

    /**
     * 处理评论成功
     */
    onCommentSuccess() {
      // 刷新评论列表
      if (this.selectComponent('#comment-list')) {
        this.selectComponent('#comment-list').refresh()
      }

      // 更新评论数
      this.setData({
        'interactionState.commentCount': this.data.interactionState.commentCount + 1
      })
    },

    /**
     * 关闭评论输入框
     */
    onCloseCommentInput() {
      this.setData({
        showCommentInput: false,
        replyInfo: {
          commentId: null,
          username: ''
        }
      })
    },

    /**
     * 取消回复
     */
    onCancelReply() {
      this.setData({
        'replyInfo.commentId': null,
        'replyInfo.username': ''
      })
    },

    /**
     * 处理需要登录
     * @param {Object} e - 事件对象
     */
    onNeedLogin(e) {
      const { action } = e.detail || e
      const currentPage = getCurrentPages().pop()
      const redirectUrl = currentPage ? currentPage.route : ''
      
      handleNeedLogin(action, redirectUrl)
    },

    /**
     * 更新互动状态
     * @param {Object} state - 状态对象
     */
    updateInteractionState(state) {
      this.setData({
        interactionState: {
          ...this.data.interactionState,
          ...state
        }
      })
    },

    /**
     * 处理评论数变化
     * @param {Object} e - 事件对象
     */
    onCommentCountChange(e) {
      const { count } = e.detail
      this.setData({
        'interactionState.commentCount': count
      })
    }
  }
})
