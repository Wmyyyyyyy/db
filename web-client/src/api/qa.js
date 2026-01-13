import request from '@/utils/request'

/**
 * 问答相关API
 */
export const qaApi = {
  /**
   * 获取问题列表
   * @param {Object} params - 查询参数
   */
  getQuestions(params) {
    return request({
      url: '/questions/',
      method: 'get',
      params,
    })
  },

  /**
   * 获取问题详情
   * @param {number} questionId - 问题ID
   */
  getQuestionDetail(questionId) {
    return request({
      url: `/questions/${questionId}/`,
      method: 'get',
    })
  },

  /**
   * 创建问题
   * @param {Object} data - 问题数据
   */
  createQuestion(data) {
    return request({
      url: '/questions/',
      method: 'post',
      data,
    })
  },

  /**
   * 更新问题
   * @param {number} questionId - 问题ID
   * @param {Object} data - 问题数据
   */
  updateQuestion(questionId, data) {
    return request({
      url: `/questions/${questionId}/`,
      method: 'put',
      data,
    })
  },

  /**
   * 删除问题
   * @param {number} questionId - 问题ID
   */
  deleteQuestion(questionId) {
    return request({
      url: `/questions/${questionId}/`,
      method: 'delete',
    })
  },

  /**
   * 创建答案
   * @param {number} questionId - 问题ID
   * @param {Object} data - 答案数据
   */
  createAnswer(questionId, data) {
    return request({
      url: `/questions/${questionId}/answers/`,
      method: 'post',
      data,
    })
  },

  /**
   * 更新答案
   * @param {number} answerId - 答案ID
   * @param {Object} data - 答案数据
   */
  updateAnswer(answerId, data) {
    return request({
      url: `/answers/${answerId}/`,
      method: 'put',
      data,
    })
  },

  /**
   * 删除答案
   * @param {number} answerId - 答案ID
   */
  deleteAnswer(answerId) {
    return request({
      url: `/answers/${answerId}/`,
      method: 'delete',
    })
  },

  /**
   * 采纳答案
   * @param {number} answerId - 答案ID
   */
  acceptAnswer(answerId) {
    return request({
      url: `/answers/${answerId}/accept/`,
      method: 'post',
    })
  },
}
