/**
 * 问答API接口
 */

const { request } = require('../utils/request')

/**
 * 获取问题列表
 * @param {Object} params - 查询参数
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
 * @returns {Promise} API响应
 */
function createQuestion(data) {
  return request({
    url: '/questions/',
    method: 'POST',
    data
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
 * @returns {Promise} API响应
 */
function createAnswer(questionId, data) {
  return request({
    url: `/questions/${questionId}/answers/`,
    method: 'POST',
    data
  })
}

module.exports = {
  getQuestionList,
  getQuestionDetail,
  createQuestion,
  getAnswerList,
  createAnswer
}
