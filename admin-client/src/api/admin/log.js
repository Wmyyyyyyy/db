/**
 * Operation Log API
 *
 * Handles operation log queries for admins
 * Requirements: 28.1-28.5
 */

import request from "@/utils/request";

export default {
  /**
   * Get operation logs
   * @param {Object} params - Query parameters
   * @param {number} params.page - Page number
   * @param {number} params.page_size - Page size
   * @param {string} params.operator_id - Filter by operator ID
   * @param {string} params.action_type - Filter by action type
   * @param {string} params.date_from - Filter by start date
   * @param {string} params.date_to - Filter by end date
   * @returns {Promise} Response with operation logs
   */
  getOperationLogs(params) {
    return request({
      url: "/admin/logs/",
      method: "get",
      params,
    });
  },

  /**
   * Get operation log detail
   * @param {number} logId - Log ID
   * @returns {Promise} Response with log detail
   */
  getOperationLogDetail(logId) {
    return request({
      url: `/admin/logs/${logId}/`,
      method: "get",
    });
  },

  /**
   * Export operation logs
   * @param {Object} params - Query parameters
   * @returns {Promise} Response with export file
   */
  exportOperationLogs(params) {
    return request({
      url: "/admin/logs/export/",
      method: "get",
      params,
      responseType: "blob",
    });
  },
};
