/**
 * Column Management API
 *
 * Handles column management operations for admins
 * Requirements: 24.1-24.5
 */

import request from "@/utils/request";

export default {
  /**
   * Get column list
   * @param {Object} params - Query parameters
   * @returns {Promise} Response with column list
   */
  getColumnList(params) {
    return request({
      url: "/admin/columns/",
      method: "get",
      params,
    });
  },

  /**
   * Get column detail
   * @param {number} columnId - Column ID
   * @returns {Promise} Response with column detail
   */
  getColumnDetail(columnId) {
    return request({
      url: `/admin/columns/${columnId}/`,
      method: "get",
    });
  },

  /**
   * Recommend column
   * @param {number} columnId - Column ID
   * @returns {Promise} Response
   */
  recommendColumn(columnId) {
    return request({
      url: `/admin/columns/${columnId}/recommend/`,
      method: "post",
    });
  },

  /**
   * Unrecommend column
   * @param {number} columnId - Column ID
   * @returns {Promise} Response
   */
  unrecommendColumn(columnId) {
    return request({
      url: `/admin/columns/${columnId}/unrecommend/`,
      method: "post",
    });
  },

  /**
   * Delete column
   * @param {number} columnId - Column ID
   * @returns {Promise} Response
   */
  deleteColumn(columnId) {
    return request({
      url: `/admin/columns/${columnId}/`,
      method: "delete",
    });
  },
};
