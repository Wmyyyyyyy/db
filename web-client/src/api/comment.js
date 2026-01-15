import request from '@/utils/request'

/**
 * 评论相关API
 */
export const commentApi = {
  /**
   * 获取评论列表
   * @param {Object} params - 查询参数
   * @param {string} params.content_type - 内容类型 (blog/question/answer)
   * @param {number} params.content_id - 内容ID
   */
  getComments(params) {
    return request({
      url: '/comments/',
      method: 'get',
      params,
    })
  },

  /**
   * 创建评论
   * @param {Object} data - 评论数据
   * @param {string} data.content_type - 内容类型
   * @param {number} data.content_id - 内容ID
   * @param {number} data.parent_id - 父评论ID (可选)
   * @param {string} data.content - 评论内容
   */
  createComment(data) {
    return request({
      url: '/comments/',
      method: 'post',
      data,
    })
  },

  /**
   * 删除评论
   * @param {number} commentId - 评论ID
   */
  deleteComment(commentId) {
    return request({
      url: `/comments/${commentId}/`,
      method: 'delete',
    })
  },

  /**
   * 点赞/取消点赞评论
   * @param {number} commentId - 评论ID
   */
  likeComment(commentId) {
    return request({
      url: `/comments/${commentId}/like/`,
      method: 'post',
    })
  },
}
