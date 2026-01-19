/**
 * 问答API接口
 */

const { request } = require('../utils/request')

/**
 * 获取问题列表
 * @param {Object} params - 查询参数
 * @param {Number} params.page - 页码
 * @param {Number} params.page_size - 每页数量
 * @param {Boolean} params.has_accepted_answer - 是否有已采纳答案（可选）
 * @returns {Promise} API响应
 */
function getQuestionList(params) {
  return request({
    url: '/questions/',
    method: 'GET',
    data: params
  })
}

/**
 * 获取问题详情
 * @param {Number} questionId - 问题ID
 * @returns {Promise} API响应
 */
function getQuestionDetail(questionId) {
  return request({
    url: `/questions/${questionId}/`,
    method: 'GET'
  })
}

/**
 * 创建问题
 * @param {Object} data - 问题数据
 * @param {String} data.title - 标题
 * @param {String} data.content_markdown - Markdown内容
 * @param {Array} data.tags - 标签ID数组（可选）
 * @returns {Promise} API响应
 */
function createQuestion(data) {
  return request({
    url: '/questions/',
    method: 'POST',
    data: data
  })
}

/**
 * 更新问题
 * @param {Number} questionId - 问题ID
 * @param {Object} data - 更新数据
 * @returns {Promise} API响应
 */
function updateQuestion(questionId, data) {
  return request({
    url: `/questions/${questionId}/`,
    method: 'PUT',
    data: data
  })
}

/**
 * 删除问题
 * @param {Number} questionId - 问题ID
 * @returns {Promise} API响应
 */
function deleteQuestion(questionId) {
  return request({
    url: `/questions/${questionId}/`,
    method: 'DELETE'
  })
}

/**
 * 点赞问题
 * @param {Number} questionId - 问题ID
 * @returns {Promise} API响应
 */
function likeQuestion(questionId) {
  return request({
    url: `/questions/${questionId}/like/`,
    method: 'POST'
  })
}

/**
 * 收藏问题
 * @param {Number} questionId - 问题ID
 * @returns {Promise} API响应
 */
function collectQuestion(questionId) {
  return request({
    url: `/questions/${questionId}/collect/`,
    method: 'POST'
  })
}

/**
 * 获取问题的回答列表
 * @param {Number} questionId - 问题ID
 * @param {Object} params - 查询参数
 * @returns {Promise} API响应
 */
function getAnswerList(questionId, params) {
  return request({
    url: `/questions/${questionId}/answers/`,
    method: 'GET',
    data: params
  })
}

/**
 * 创建回答
 * @param {Number} questionId - 问题ID
 * @param {Object} data - 回答数据
 * @param {String} data.content_markdown - Markdown内容
 * @returns {Promise} API响应
 */
function createAnswer(questionId, data) {
  return request({
    url: `/questions/${questionId}/answers/`,
    method: 'POST',
    data: data
  })
}

/**
 * 采纳答案
 * @param {Number} questionId - 问题ID
 * @param {Number} answerId - 答案ID
 * @returns {Promise} API响应
 */
function acceptAnswer(questionId, answerId) {
  return request({
    url: `/questions/${questionId}/answers/${answerId}/accept/`,
    method: 'POST'
  })
}

/**
 * 删除回答
 * @param {Number} questionId - 问题ID
 * @param {Number} answerId - 答案ID
 * @returns {Promise} API响应
 */
function deleteAnswer(questionId, answerId) {
  return request({
    url: `/questions/${questionId}/answers/${answerId}/`,
    method: 'DELETE'
  })
}

module.exports = {
  getQuestionList,
  getQuestionDetail,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  likeQuestion,
  collectQuestion,
  getAnswerList,
  createAnswer,
  acceptAnswer,
  deleteAnswer
}
