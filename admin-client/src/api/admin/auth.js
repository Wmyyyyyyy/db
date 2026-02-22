/**
 * Admin Authentication API
 *
 * Handles admin authentication operations
 * Requirements: 21.1, 21.3
 */

import request from "@/utils/request";

export default {
  /**
   * Admin login
   * @param {Object} data - Login credentials
   * @param {string} data.username - Username
   * @param {string} data.password - Password
   * @returns {Promise} Response with token and user info
   */
  login(data) {
    return request({
      url: "admin/auth/login/",
      method: "post",
      data,
    });
  },

  /**
   * Admin logout
   * @returns {Promise} Response
   */
  logout() {
    return request({
      url: "admin/auth/logout/",
      method: "post",
    });
  },

  /**
   * Refresh admin token
   * @returns {Promise} Response with new token
   */
  refreshToken() {
    return request({
      url: "admin/auth/refresh/",
      method: "post",
    });
  },

  /**
   * Get current admin profile
   * 用于 Cookie 模式下恢复会话
   * @returns {Promise} Response with user info
   */
  getProfile() {
    return request({
      url: "users/me/",
      method: "get",
    });
  },
};
