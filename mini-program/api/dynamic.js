/**
 * 动态相关API
 */

const { request } = require('../utils/request')

/**
 * 获取动态流
 * @param {Object} params - 查询参数
 * @param {string} params.filter - 筛选类型 (following=关注的动态, all=全部动态)
 * @param {string} params.type - 动态类型 (status, blog, question, answer, follow)
 * @param {string} params.sort - 排序方式 (time=时间倒序, hot=热度)
 * @param {number} params.page - 页码
 * @param {number} params.page_size - 每页数量
 */
function getDynamicFeed(params) {
  return request({
    url: '/dynamics/feed/',
    method: 'GET',
    data: params
  })
}

/**
 * 获取用户的动态列表
 * @param {number} userId - 用户ID
 * @param {Object} params - 查询参数
 */
function getUserDynamics(userId, params) {
  return request({
    url: `/dynamics/user/${userId}/`,
    method: 'GET',
    data: params
  })
}

/**
 * 获取动态详情
 * @param {number} dynamicId - 动态ID
 */
function getDynamicDetail(dynamicId) {
  return request({
    url: `/dynamics/${dynamicId}/`,
    method: 'GET'
  })
}

/**
 * 发布状态动态
 * @param {Object} data - 动态数据
 * @param {string} data.content - 动态内容
 * @param {Array<string>} data.images - 图片路径数组（最多9张）
 * @param {string} data.visibility - 可见性 (public, followers, private)
 */
function createStatusDynamic(data) {
  return request({
    url: '/dynamics/status/',
    method: 'POST',
    data: data
  })
}

/**
 * 删除动态
 * @param {number} dynamicId - 动态ID
 */
function deleteDynamic(dynamicId) {
  return request({
    url: `/dynamics/${dynamicId}/delete/`,
    method: 'DELETE'
  })
}

/**
 * 点赞/取消点赞动态
 * @param {number} dynamicId - 动态ID
 */
function likeDynamic(dynamicId) {
  return request({
    url: `/dynamics/${dynamicId}/like/`,
    method: 'POST'
  })
}

/**
 * 评论动态
 * @param {number} dynamicId - 动态ID
 * @param {Object} data - 评论数据
 * @param {string} data.content - 评论内容
 * @param {number} data.parent - 父评论ID（可选）
 */
function commentDynamic(dynamicId, data) {
  return request({
    url: `/dynamics/${dynamicId}/comment/`,
    method: 'POST',
    data: data
  })
}

/**
 * 获取动态的评论列表
 * @param {number} dynamicId - 动态ID
 * @param {Object} params - 查询参数
 */
function getDynamicComments(dynamicId, params) {
  return request({
    url: `/dynamics/${dynamicId}/comments/`,
    method: 'GET',
    data: params
  })
}

/**
 * 删除评论
 * @param {number} commentId - 评论ID
 */
function deleteDynamicComment(commentId) {
  return request({
    url: `/dynamics/comments/${commentId}/delete/`,
    method: 'DELETE'
  })
}

module.exports = {
  getDynamicFeed,
  getUserDynamics,
  getDynamicDetail,
  createStatusDynamic,
  deleteDynamic,
  likeDynamic,
  commentDynamic,
  getDynamicComments,
  deleteDynamicComment
}
