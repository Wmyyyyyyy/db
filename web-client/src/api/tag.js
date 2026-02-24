import request from '@/utils/request'

/**
 * 标签相关API
 */
export const tagApi = {
  /**
   * 获取标签列表
   * @param {Object} params - 查询参数
   */
  getTags(params, config = {}) {
    return request({
      url: '/tags/',
      method: 'get',
      params,
      ...config,
    })
  },

  /**
   * 获取标签详情
   * @param {number} tagId - 标签ID
   */
  getTagDetail(tagId) {
    return request({
      url: `/tags/${tagId}/`,
      method: 'get',
    })
  },
}
