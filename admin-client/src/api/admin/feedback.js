/**
 * Feedback Management API
 *
 * Handles feedback management operations for admins
 */

import request from "@/utils/request";

export default {
  /**
   * Get feedback list
   * @param {Object} params - Query parameters
   * @param {number} params.page - Page number
   * @param {number} params.page_size - Page size
   * @param {string} params.status - Filter by status
   * @param {string} params.type - Filter by feedback type
   * @returns {Promise} Response with feedback list
   */
  getFeedbackList(params) {
    return request({
      url: "admin/feedbacks/",
      method: "get",
      params,
    });
  },

  /**
   * Get feedback detail
   * @param {number} feedbackId - Feedback ID
   * @returns {Promise} Response with feedback detail
   */
  getFeedbackDetail(feedbackId) {
    return request({
      url: `admin/feedbacks/${feedbackId}/`,
      method: "get",
    });
  },

  /**
   * Handle feedback
   * @param {number} feedbackId - Feedback ID
   * @param {Object} data - Handle data
   * @param {string} data.status - New status (reviewing/resolved/ignored)
   * @param {string} data.note - Handle note
   * @returns {Promise} Response
   */
  handleFeedback(feedbackId, data) {
    return request({
      url: `admin/feedbacks/${feedbackId}/handle/`,
      method: "post",
      data,
    });
  },
};
