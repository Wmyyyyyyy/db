import request from '@/utils/request'

/**
 * 反馈建议相关API
 */
export const feedbackApi = {
  /**
   * 提交反馈
   * @param {Object} data - 反馈数据 { type, content, email }
   */
  submitFeedback(data) {
    return request({
      url: 'feedback/',
      method: 'post',
      data,
    })
  },

  // ==================== 管理员接口 ====================

  /**
   * 获取反馈列表（管理员）
   * @param {Object} params - 查询参数 { page, page_size, status, type }
   */
  getFeedbackList(params) {
    return request({
      url: 'admin/feedbacks/',
      method: 'get',
      params,
    })
  },

  /**
   * 获取反馈详情（管理员）
   * @param {number} feedbackId - 反馈ID
   */
  getFeedbackDetail(feedbackId) {
    return request({
      url: `admin/feedbacks/${feedbackId}/`,
      method: 'get',
    })
  },

  /**
   * 处理反馈（管理员）
   * @param {number} feedbackId - 反馈ID
   * @param {Object} data - 处理数据 { status, note }
   */
  handleFeedback(feedbackId, data) {
    return request({
      url: `admin/feedbacks/${feedbackId}/handle/`,
      method: 'post',
      data,
    })
  },
}
