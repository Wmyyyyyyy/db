import request from "@/utils/request";

/**
 * 举报相关API
 */
export const reportApi = {
  /**
   * 获取举报列表（管理员）
   * @param {Object} params - 查询参数
   */
  getReports(params) {
    return request({
      url: "/admin/reports/",
      method: "get",
      params,
    });
  },

  /**
   * 获取举报详情（管理员）
   * @param {number} reportId - 举报ID
   */
  getReportDetail(reportId) {
    return request({
      url: `/admin/reports/${reportId}/`,
      method: "get",
    });
  },

  /**
   * 处理举报（管理员）
   * @param {number} reportId - 举报ID
   * @param {Object} data - 处理数据
   */
  handleReport(reportId, data) {
    return request({
      url: `/admin/reports/${reportId}/handle/`,
      method: "post",
      data,
    });
  },

  /**
   * 获取举报统计（管理员）
   */
  getReportStats() {
    return request({
      url: "/admin/reports/stats/",
      method: "get",
    });
  },
};
