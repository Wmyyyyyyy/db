/**
 * Report Management API
 *
 * Handles report management operations for admins
 * Requirements: 30.1-30.6
 */

import request from "@/utils/request";

export default {
  /**
   * Get report list
   * @param {Object} params - Query parameters
   * @param {number} params.page - Page number
   * @param {number} params.page_size - Page size
   * @param {string} params.status - Filter by status
   * @param {string} params.content_type - Filter by content type
   * @returns {Promise} Response with report list
   */
  getReportList(params) {
    return request({
      url: "/admin/reports/",
      method: "get",
      params,
    });
  },

  /**
   * Get report detail
   * @param {number} reportId - Report ID
   * @returns {Promise} Response with report detail
   */
  getReportDetail(reportId) {
    return request({
      url: `/admin/reports/${reportId}/`,
      method: "get",
    });
  },

  /**
   * Handle report
   * @param {number} reportId - Report ID
   * @param {Object} data - Handle data
   * @param {string} data.action - Action to take (delete_content/warn_user/ignore)
   * @param {string} data.result - Handle result description
   * @returns {Promise} Response
   */
  handleReport(reportId, data) {
    return request({
      url: `/admin/reports/${reportId}/handle/`,
      method: "post",
      data,
    });
  },

  /**
   * Batch handle reports
   * @param {Object} data - Batch handle data
   * @param {Array} data.report_ids - Array of report IDs
   * @param {string} data.action - Action to take
   * @returns {Promise} Response
   */
  batchHandleReports(data) {
    return request({
      url: "/admin/reports/batch-handle/",
      method: "post",
      data,
    });
  },
};
