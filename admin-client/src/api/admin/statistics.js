/**
 * Statistics API
 *
 * Handles statistics data queries for admins
 * Requirements: 25.1-25.5
 */

import request from "@/utils/request";

export default {
  /**
   * Get system overview statistics
   * @returns {Promise} Response with overview data
   */
  getOverview() {
    return request({
      url: "/admin/statistics/overview/",
      method: "get",
    });
  },

  /**
   * Get user growth statistics
   * @param {Object} params - Query parameters
   * @param {number} params.days - Number of days (default: 30)
   * @returns {Promise} Response with user growth data
   */
  getUserGrowth(params) {
    return request({
      url: "/admin/statistics/user-growth/",
      method: "get",
      params,
    });
  },

  /**
   * Get content growth statistics
   * @param {Object} params - Query parameters
   * @param {number} params.days - Number of days (default: 30)
   * @returns {Promise} Response with content growth data
   */
  getContentGrowth(params) {
    return request({
      url: "/admin/statistics/content-growth/",
      method: "get",
      params,
    });
  },

  /**
   * Get active users ranking
   * @param {Object} params - Query parameters
   * @param {number} params.limit - Number of users to return (default: 10)
   * @returns {Promise} Response with active users data
   */
  getActiveUsers(params) {
    return request({
      url: "/admin/statistics/active-users/",
      method: "get",
      params,
    });
  },

  /**
   * Get hot content ranking
   * @param {Object} params - Query parameters
   * @param {number} params.limit - Number of items to return (default: 10)
   * @param {string} params.type - Content type (blog/question)
   * @returns {Promise} Response with hot content data
   */
  getHotContent(params) {
    return request({
      url: "/admin/statistics/hot-content/",
      method: "get",
      params,
    });
  },
};
