/**
 * 系统专栏管理API
 * 管理员专属接口
 */

import request from '@/utils/request'

export const adminColumnApi = {
  /**
   * 获取系统专栏列表
   * @param {Object} params - 查询参数
   */
  getSystemColumns(params) {
    return request({
      url: '/columns/system/',
      method: 'get',
      params,
    })
  },

  /**
   * 获取系统专栏详情
   * @param {number} columnId - 专栏ID
   */
  getSystemColumnDetail(columnId) {
    return request({
      url: `/columns/system/${columnId}/`,
      method: 'get',
    })
  },

  /**
   * 创建系统专栏
   * @param {Object} data - 专栏数据
   */
  createSystemColumn(data) {
    return request({
      url: '/columns/system/create/',
      method: 'post',
      data,
    })
  },

  /**
   * 更新系统专栏
   * @param {number} columnId - 专栏ID
   * @param {Object} data - 专栏数据
   */
  updateSystemColumn(columnId, data) {
    return request({
      url: `/columns/system/${columnId}/`,
      method: 'put',
      data,
    })
  },

  /**
   * 获取系统专栏统计信息
   * @param {number} columnId - 专栏ID
   */
  getSystemColumnStats(columnId) {
    return request({
      url: `/columns/system/${columnId}/stats/`,
      method: 'get',
    })
  },

  /**
   * 获取系统专栏分析数据
   * @param {number} columnId - 专栏ID
   * @param {Object} params - 查询参数
   */
  getSystemColumnAnalytics(columnId, params) {
    return request({
      url: `/columns/system/${columnId}/analytics/`,
      method: 'get',
      params,
    })
  },

  /**
   * 获取系统专栏仪表板数据
   */
  getSystemColumnDashboard() {
    return request({
      url: '/columns/system/dashboard/',
      method: 'get',
    })
  },

  /**
   * 获取专栏月度统计数据
   * @param {number} columnId - 专栏ID
   * @param {Object} params - 查询参数
   */
  getMonthlyStats(columnId, params) {
    return request({
      url: `/columns/system/${columnId}/monthly-stats/`,
      method: 'get',
      params,
    })
  },

  /**
   * 获取专栏作者贡献榜
   * @param {number} columnId - 专栏ID
   */
  getAuthorRanking(columnId) {
    return request({
      url: `/columns/system/${columnId}/authors/`,
      method: 'get',
    })
  },

  /**
   * 获取专栏热门文章
   * @param {number} columnId - 专栏ID
   * @param {Object} params - 查询参数
   */
  getTopPosts(columnId, params) {
    return request({
      url: `/columns/system/${columnId}/top-posts/`,
      method: 'get',
      params,
    })
  },

  /**
   * 导出专栏统计数据
   * @param {number} columnId - 专栏ID
   * @param {Object} params - 查询参数
   */
  exportStats(columnId, params) {
    return request({
      url: `/columns/system/${columnId}/export/`,
      method: 'get',
      params,
      responseType: 'blob',
    })
  },

  /**
   * 批量更新专栏质量评分
   * @param {Array} columnIds - 专栏ID数组
   */
  batchUpdateQualityScores(columnIds) {
    return request({
      url: '/columns/system/batch-update-scores/',
      method: 'post',
      data: { column_ids: columnIds },
    })
  },

  /**
   * 设置专栏推荐状态
   * @param {number} columnId - 专栏ID
   * @param {boolean} recommended - 是否推荐
   */
  setRecommendStatus(columnId, recommended) {
    return request({
      url: `/columns/system/${columnId}/recommend/`,
      method: 'post',
      data: { is_recommended: recommended },
    })
  },
}

export default adminColumnApi