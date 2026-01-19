/**
 * 互动工具
 * 处理点赞、收藏、评论等互动功能的通用逻辑
 */

const { isLoggedIn, requireAuth } = require('./auth')
const { likeContent, collectContent } = require('../api/interaction')
const { isSuccess, getErrorMessage } = require('./response')
const { handleInteractionError } = require('./error-handler')

/**
 * 处理点赞操作
 * @param {Object} options - 配置选项
 * @param {String} options.contentType - 内容类型
 * @param {Number} options.contentId - 内容ID
 * @param {Boolean} options.isLiked - 当前是否已点赞
 * @param {Function} options.onSuccess - 成功回调
 * @param {Function} options.onError - 错误回调
 * @param {Function} options.onNeedLogin - 需要登录回调
 * @returns {Promise}
 */
async function handleLike(options) {
  const {
    contentType,
    contentId,
    isLiked,
    onSuccess,
    onError,
    onNeedLogin
  } = options

  // 检查登录状态
  if (!isLoggedIn()) {
    if (onNeedLogin) {
      onNeedLogin()
    } else {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
    }
    return
  }

  try {
    const response = await likeContent(contentType, contentId)

    if (isSuccess(response)) {
      const newIsLiked = !isLiked
      
      wx.showToast({
        title: newIsLiked ? '点赞成功' : '取消点赞',
        icon: 'success',
        duration: 1500
      })

      if (onSuccess) {
        onSuccess(newIsLiked)
      }
    } else {
      // 使用统一错误处理
      handleInteractionError({
        action: 'like',
        response,
        originalState: { isLiked },
        onRestore: (state) => {
          if (onError) {
            onError(getErrorMessage(response))
          }
        }
      })
    }
  } catch (error) {
    console.error('点赞操作失败:', error)
    
    // 使用统一错误处理
    handleInteractionError({
      action: 'like',
      response: null,
      originalState: { isLiked },
      onRestore: (state) => {
        if (onError) {
          onError('操作失败，请重试')
        }
      }
    })
  }
}

/**
 * 处理收藏操作
 * @param {Object} options - 配置选项
 * @param {String} options.contentType - 内容类型
 * @param {Number} options.contentId - 内容ID
 * @param {Boolean} options.isCollected - 当前是否已收藏
 * @param {Function} options.onSuccess - 成功回调
 * @param {Function} options.onError - 错误回调
 * @param {Function} options.onNeedLogin - 需要登录回调
 * @returns {Promise}
 */
async function handleCollect(options) {
  const {
    contentType,
    contentId,
    isCollected,
    onSuccess,
    onError,
    onNeedLogin
  } = options

  // 检查登录状态
  if (!isLoggedIn()) {
    if (onNeedLogin) {
      onNeedLogin()
    } else {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
    }
    return
  }

  try {
    const response = await collectContent(contentType, contentId)

    if (isSuccess(response)) {
      const newIsCollected = !isCollected
      
      wx.showToast({
        title: newIsCollected ? '收藏成功' : '取消收藏',
        icon: 'success',
        duration: 1500
      })

      if (onSuccess) {
        onSuccess(newIsCollected)
      }
    } else {
      // 使用统一错误处理
      handleInteractionError({
        action: 'collect',
        response,
        originalState: { isCollected },
        onRestore: (state) => {
          if (onError) {
            onError(getErrorMessage(response))
          }
        }
      })
    }
  } catch (error) {
    console.error('收藏操作失败:', error)
    
    // 使用统一错误处理
    handleInteractionError({
      action: 'collect',
      response: null,
      originalState: { isCollected },
      onRestore: (state) => {
        if (onError) {
          onError('操作失败，请重试')
        }
      }
    })
  }
}

/**
 * 处理需要登录的情况
 * @param {String} action - 操作类型
 * @param {String} redirectUrl - 登录后跳转的页面
 */
function handleNeedLogin(action, redirectUrl) {
  const actionText = {
    'like': '点赞',
    'collect': '收藏',
    'comment': '评论',
    'follow': '关注'
  }

  wx.showModal({
    title: '需要登录',
    content: `${actionText[action] || '此操作'}需要登录，是否前往登录？`,
    confirmText: '去登录',
    cancelText: '取消',
    success: (res) => {
      if (res.confirm) {
        wx.navigateTo({
          url: `/pages/auth/login?redirect=${encodeURIComponent(redirectUrl || '')}`
        })
      }
    }
  })
}

/**
 * 获取互动状态（用于页面初始化）
 * @param {String} contentType - 内容类型
 * @param {Number} contentId - 内容ID
 * @returns {Object} 互动状态 {isLiked, isCollected}
 */
function getInteractionState(contentType, contentId) {
  // 如果未登录，返回默认状态
  if (!isLoggedIn()) {
    return {
      isLiked: false,
      isCollected: false
    }
  }

  // 从缓存中获取状态（如果有的话）
  const cacheKey = `interaction_${contentType}_${contentId}`
  const cached = wx.getStorageSync(cacheKey)
  
  if (cached) {
    return cached
  }

  return {
    isLiked: false,
    isCollected: false
  }
}

/**
 * 保存互动状态到缓存
 * @param {String} contentType - 内容类型
 * @param {Number} contentId - 内容ID
 * @param {Object} state - 状态对象
 */
function saveInteractionState(contentType, contentId, state) {
  const cacheKey = `interaction_${contentType}_${contentId}`
  wx.setStorageSync(cacheKey, state)
}

/**
 * 清除互动状态缓存
 * @param {String} contentType - 内容类型（可选）
 * @param {Number} contentId - 内容ID（可选）
 */
function clearInteractionState(contentType, contentId) {
  if (contentType && contentId) {
    const cacheKey = `interaction_${contentType}_${contentId}`
    wx.removeStorageSync(cacheKey)
  } else {
    // 清除所有互动状态缓存
    const info = wx.getStorageInfoSync()
    info.keys.forEach(key => {
      if (key.startsWith('interaction_')) {
        wx.removeStorageSync(key)
      }
    })
  }
}

module.exports = {
  handleLike,
  handleCollect,
  handleNeedLogin,
  getInteractionState,
  saveInteractionState,
  clearInteractionState
}
