import request from '@/utils/request'

/**
 * 交互相关API (收藏、关注)
 */
export const interactionApi = {
  /**
   * 收藏内容
   * @param {Object} data - 收藏数据
   * @param {string} data.content_type - 内容类型 (blog/question)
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
   * 收藏内容 (别名)
   * @param {Object} data - 收藏数据
   * @param {string} data.content_type - 内容类型 (blog/question)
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
   * 点赞内容
   * @param {Object} data - 点赞数据
   * @param {string} data.content_type - 内容类型 (blog/question/answer/comment/dynamic)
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
   * @param {number} likeId - 点赞ID
   */
  unlike(likeId) {
    return request({
      url: `/interactions/likes/${likeId}/`,
      method: 'delete',
    })
  },

  /**
   * 点赞评论（切换点赞状态）
   * @param {number} commentId - 评论ID
   */
  likeComment(commentId) {
    return request({
      url: `/comments/${commentId}/like/`,
      method: 'post',
    })
  },
}

/**
 * 点赞动态
 * @param {number} dynamicId - 动态ID
 */
export function likeDynamic(dynamicId) {
  return request({
    url: `/dynamics/${dynamicId}/like/`,
    method: 'post',
  })
}
