/**
 * 互动API接口
 * 包括点赞、收藏、评论等功能
 */

const { request } = require('../utils/request')

/**
 * 点赞内容
 * @param {String} contentType - 内容类型: 'blog', 'question', 'dynamic'
 * @param {Number} contentId - 内容ID
 * @returns {Promise} API响应
 */
function likeContent(contentType, contentId) {
  const urlMap = {
    'blog': `/blogs/${contentId}/like/`,
    'question': `/questions/${contentId}/like/`,
    'dynamic': `/dynamics/${contentId}/like/`
  }
  
  return request({
    url: urlMap[contentType],
    method: 'POST'
  })
}

/**
 * 收藏内容
 * @param {String} contentType - 内容类型: 'blog', 'question', 'dynamic'
 * @param {Number} contentId - 内容ID
 * @returns {Promise} API响应
 */
function collectContent(contentType, contentId) {
  const urlMap = {
    'blog': `/blogs/${contentId}/collect/`,
    'question': `/questions/${contentId}/collect/`,
    'dynamic': `/dynamics/${contentId}/collect/`
  }
  
  return request({
    url: urlMap[contentType],
    method: 'POST'
  })
}

/**
 * 获取评论列表
 * @param {String} contentType - 内容类型: 'blog', 'question', 'dynamic'
 * @param {Number} contentId - 内容ID
 * @param {Object} params - 查询参数
 * @param {Number} params.page - 页码
 * @param {Number} params.page_size - 每页数量
 * @returns {Promise} API响应
 */
function getComments(contentType, contentId, params) {
  return request({
    url: `/comments/`,
    method: 'GET',
    data: {
      content_type: contentType,
      content_id: contentId,  // 修复：改为 content_id 与后端一致
      ...params
    }
  })
}

/**
 * 创建评论
 * @param {Object} data - 评论数据
 * @param {String} data.content_type - 内容类型
 * @param {Number} data.object_id - 内容ID
 * @param {String} data.content - 评论内容
 * @param {Number} data.parent_id - 父评论ID（可选，用于回复）
 * @returns {Promise} API响应
 */
function createComment(data) {
  return request({
    url: '/comments/',
    method: 'POST',
    data: data
  })
}

/**
 * 删除评论
 * @param {Number} commentId - 评论ID
 * @returns {Promise} API响应
 */
function deleteComment(commentId) {
  return request({
    url: `/comments/${commentId}/`,
    method: 'DELETE'
  })
}

/**
 * 点赞评论
 * @param {Number} commentId - 评论ID
 * @returns {Promise} API响应
 */
function likeComment(commentId) {
  return request({
    url: `/comments/${commentId}/like/`,
    method: 'POST'
  })
}

module.exports = {
  likeContent,
  collectContent,
  getComments,
  createComment,
  deleteComment,
  likeComment
}
