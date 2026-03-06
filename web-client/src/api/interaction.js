import request from '@/utils/request'

/**
 * 交互相关API (收藏、关注)
 */
export const interactionApi = {
  /**
   * 收藏内容
   * @param {Object} data - 收藏数据
   * @param {string} data.content_type - 内容类型 (blog/column/dynamic)
   * @param {number} data.content_id - 内容ID
   */
  collect(data) {
    return request({
      url: '/interactions/collections/',
      method: 'post',
      data,
    })
  },

  /**
   * 取消收藏
   * @param {number} collectionId - 收藏ID
   */
  uncollect(collectionId) {
    return request({
      url: `/interactions/collections/${collectionId}/`,
      method: 'delete',
    })
  },

  /**
   * 通过内容类型和ID取消收藏
   * @param {string} contentType - 内容类型 (blog/column/dynamic)
   * @param {number} contentId - 内容ID
   */
  uncollectByContent(contentType, contentId) {
    return request({
      url: '/interactions/collections/',
      method: 'delete',
      params: {
        content_type: contentType,
        content_id: contentId,
      },
    })
  },

  /**
   * 收藏内容 (别名)
   * @param {Object} data - 收藏数据
   * @param {string} data.content_type - 内容类型 (blog/column/dynamic)
   * @param {number} data.content_id - 内容ID
   */
  createCollection(data) {
    return this.collect(data)
  },

  /**
   * 取消收藏 (别名)
   * @param {number} collectionId - 收藏ID
   */
  deleteCollection(collectionId) {
    return this.uncollect(collectionId)
  },

  /**
   * 通过内容类型和ID取消收藏 (别名)
   * @param {string} contentType - 内容类型 (blog/column/dynamic)
   * @param {number} contentId - 内容ID
   */
  deleteCollectionByContent(contentType, contentId) {
    return this.uncollectByContent(contentType, contentId)
  },

  /**
   * 获取收藏列表
   * @param {Object} params - 查询参数
   */
  getCollections(params) {
    return request({
      url: '/interactions/collections/',
      method: 'get',
      params,
    })
  },

  /**
   * 获取关注列表
   * @param {Object} params - 查询参数
   */
  getFollows(params) {
    return request({
      url: '/interactions/follows/',
      method: 'get',
      params,
    })
  },

  /**
   * 关注用户
   * @param {Object} data - 关注数据
   * @param {number} data.following_id - 被关注用户ID
   */
  followUser(data) {
    return request({
      url: '/interactions/follows/',
      method: 'post',
      data,
    })
  },

  /**
   * 取消关注
   * @param {number} followId - 关注ID
   */
  unfollowUser(followId) {
    return request({
      url: `/interactions/follows/${followId}/`,
      method: 'delete',
    })
  },

  /**
   * 兼容旧接口：按用户ID切换关注状态（关注/取消关注）
   * @param {number} userId - 目标用户ID
   */
  toggleFollowUser(userId) {
    return request({
      url: `/users/${userId}/follow/`,
      method: 'post',
    })
  },

  /**
   * 订阅内容 (目前支持专栏)
   * @param {Object} data - 订阅数据
   * @param {string} data.content_type - 内容类型 (column)
   * @param {number} data.content_id - 内容ID
   */
  subscribe(data) {
    return request({
      url: '/interactions/subscriptions/',
      method: 'post',
      data,
    })
  },

  /**
   * 取消订阅
   * @param {number} subscriptionId - 订阅ID
   */
  unsubscribe(subscriptionId) {
    return request({
      url: `/interactions/subscriptions/${subscriptionId}/`,
      method: 'delete',
    })
  },

  /**
   * 通过内容类型和ID取消订阅
   * @param {string} contentType - 内容类型 (column)
   * @param {number} contentId - 内容ID
   */
  unsubscribeByContent(contentType, contentId) {
    return request({
      url: '/interactions/subscriptions/delete/',
      method: 'delete',
      params: {
        content_type: contentType,
        content_id: contentId,
      },
    })
  },

  /**
   * 获取订阅列表
   * @param {Object} params - 查询参数
   */
  getSubscriptions(params) {
    return request({
      url: '/interactions/subscriptions/',
      method: 'get',
      params,
    })
  },

  /**
   * 点赞内容
   * @param {Object} data - 点赞数据
   * @param {string} data.content_type - 内容类型 (blog/comment/dynamic)
   * @param {number} data.content_id - 内容ID
   */
  like(data) {
    return request({
      url: '/interactions/likes/',
      method: 'post',
      data,
    })
  },

  /**
   * 取消点赞
   * @param {number} _likeId - 点赞ID (已废弃，请使用 unlikeByContent)
   * @deprecated 使用 unlikeByContent 代替
   */
  unlike() {
    console.warn(
      'unlike(likeId) is deprecated, use unlikeByContent(contentType, contentId) instead',
    )
    return request({
      url: '/interactions/likes/delete/',
      method: 'delete',
    })
  },

  /**
   * 通过内容类型和ID取消点赞
   * @param {string} contentType - 内容类型 (blog/comment/dynamic)
   * @param {number} contentId - 内容ID
   */
  unlikeByContent(contentType, contentId) {
    return request({
      url: '/interactions/likes/delete/',
      method: 'delete',
      params: {
        content_type: contentType,
        content_id: contentId,
      },
    })
  },

  /**
   * 查询点赞状态
   * @param {string} contentType - 内容类型
   * @param {number} contentId - 内容ID
   */
  getLikeStatus(contentType, contentId) {
    return request({
      url: '/interactions/likes/status/',
      method: 'get',
      params: {
        content_type: contentType,
        content_id: contentId,
      },
    })
  },

  /**
   * 点赞评论（切换点赞状态）
   * @param {number} commentId - 评论ID
   * @deprecated 使用 like 和 unlikeByContent 函数代替
   */
  likeComment(commentId) {
    console.warn('likeComment(commentId) is deprecated, use like and unlikeByContent functions with content_type: "comment" instead')
    // 为了向后兼容，仍然调用旧端点
    return request({
      url: `/comments/${commentId}/like/`,
      method: 'post',
    })
  },
}

/**
 * 点赞动态
 * @param {number} dynamicId - 动态ID
 * @deprecated 使用 interactionApi.like({ content_type: 'dynamic', content_id: dynamicId }) 代替
 */
export function likeDynamic(dynamicId) {
  console.warn('likeDynamic(dynamicId) is deprecated, use interactionApi.like({ content_type: "dynamic", content_id: dynamicId }) instead')
  return interactionApi.like({
    content_type: 'dynamic',
    content_id: dynamicId,
  })
}
