import request from '@/utils/request'

/**
 * 举报相关API
 */
export const reportApi = {
  /**
   * 创建举报
   * @param {Object} data - 举报数据
   */
  createReport(data) {
    return request({
      url: '/reports/',
      method: 'post',
      data,
    })
  },

  /**
   * 获取我的举报记录
   * @param {Object} params - 查询参数
   */
  getMyReports(params) {
    return request({
      url: '/reports/my-reports/',
      method: 'get',
      params,
    })
  },

  /**
   * 检查是否已举报
   * @param {Object} params - 查询参数
   */
  checkReport(params) {
    return request({
      url: '/reports/check/',
      method: 'get',
      params,
    })
  },

  // ==================== 管理员接口 ====================

  /**
   * 获取举报列表（管理员）
   * @param {Object} params - 查询参数
   */
  getReports(params) {
    return request({
      url: '/reports/admin/',
      method: 'get',
      params,
    })
  },

  /**
   * 获取举报详情（管理员）
   * @param {number} reportId - 举报ID
   */
  getReportDetail(reportId) {
    return request({
      url: `/reports/admin/${reportId}/`,
      method: 'get',
    })
  },

  /**
   * 处理举报（管理员）
   * @param {number} reportId - 举报ID
   * @param {Object} data - 处理数据
   */
  handleReport(reportId, data) {
    return request({
      url: `/reports/admin/${reportId}/handle/`,
      method: 'post',
      data,
    })
  },

  /**
   * 获取举报统计（管理员）
   */
  getReportStats() {
    return request({
      url: '/reports/admin/stats/',
      method: 'get',
    })
  },
}
