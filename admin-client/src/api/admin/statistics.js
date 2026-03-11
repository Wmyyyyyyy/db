/**
 * Statistics API
 *
 * Handles statistics data queries for admins
 * Requirements: 25.1-25.5
 */

import request from "@/utils/request";
import { withErrorHandling, ErrorLevel } from "@/utils/errorHandler";

export default {
  /**
   * Get system overview statistics
   * @returns {Promise} Response with overview data
   */
  async getOverview() {
    return withErrorHandling(
      () =>
        request({
          url: "/admin/statistics/overview/",
          method: "get",
        }),
      {
        context: "获取统计数据",
        level: ErrorLevel.ERROR,
      },
    );
  },

  /**
   * Get user growth statistics
   * @param {Object} params - Query parameters
   * @param {number} params.days - Number of days (default: 30)
   * @returns {Promise} Response with user growth data
   */
  async getUserGrowth(params) {
    return withErrorHandling(
      () =>
        request({
          url: "/admin/statistics/user-growth/",
          method: "get",
          params,
        }),
      {
        context: "获取用户增长数据",
        level: ErrorLevel.ERROR,
      },
    );
  },

  /**
   * Get content growth statistics
   * @param {Object} params - Query parameters
   * @param {number} params.days - Number of days (default: 30)
   * @returns {Promise} Response with content growth data
   */
  async getContentGrowth(params) {
    return withErrorHandling(
      () =>
        request({
          url: "/admin/statistics/content-growth/",
          method: "get",
          params,
        }),
      {
        context: "获取内容增长数据",
        level: ErrorLevel.ERROR,
      },
    );
  },

  /**
   * Get active users ranking
   * @param {Object} params - Query parameters
   * @param {number} params.limit - Number of users to return (default: 10)
   * @returns {Promise} Response with active users data
   */
  async getActiveUsers(params) {
    return withErrorHandling(
      () =>
        request({
          url: "/admin/statistics/active-users/",
          method: "get",
          params,
        }),
      {
        context: "获取活跃用户数据",
        level: ErrorLevel.ERROR,
      },
    );
  },

  /**
   * Get hot content ranking
   * @param {Object} params - Query parameters
   * @param {number} params.limit - Number of items to return (default: 10)
   * @param {string} params.type - Content type (blog/dynamic)
   * @returns {Promise} Response with hot content data
   */
  async getHotContent(params) {
    return withErrorHandling(
      () =>
        request({
          url: "/admin/statistics/hot-content/",
          method: "get",
          params,
        }),
      {
        context: "获取热门内容数据",
        level: ErrorLevel.ERROR,
      },
    );
  },
};
