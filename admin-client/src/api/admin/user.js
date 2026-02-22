/**
 * User Management API
 *
 * Handles user management operations for admins
 * Requirements: 22.1-22.7
 */

import request from "@/utils/request";

export default {
  /**
   * Get user list
   * @param {Object} params - Query parameters
   * @param {number} params.page - Page number
   * @param {number} params.page_size - Page size
   * @param {string} params.search - Search keyword
   * @param {string} params.status - User status filter
   * @returns {Promise} Response with user list
   */
  getUserList(params) {
    return request({
      url: "/admin/users/",
      method: "get",
      params,
    });
  },

  /**
   * Get user detail
   * @param {number} userId - User ID
   * @returns {Promise} Response with user detail
   */
  getUserDetail(userId) {
    return request({
      url: `/admin/users/${userId}/`,
      method: "get",
    });
  },

  /**
   * Disable user
   * @param {number} userId - User ID
   * @returns {Promise} Response
   */
  disableUser(userId) {
    return request({
      url: `/admin/users/${userId}/disable/`,
      method: "post",
    });
  },

  /**
   * Enable user
   * @param {number} userId - User ID
   * @returns {Promise} Response
   */
  enableUser(userId) {
    return request({
      url: `/admin/users/${userId}/enable/`,
      method: "post",
    });
  },

  /**
   * Delete user
   * @param {number} userId - User ID
   * @returns {Promise} Response
   */
  deleteUser(userId) {
    return request({
      url: `/admin/users/${userId}/delete/`,
      method: "delete",
    });
  },

  /**
   * Update user information
   * @param {number} userId - User ID
   * @param {Object} data - User data to update
   * @param {string} data.email - User email
   * @param {string} data.real_name - User real name
   * @param {string} data.nickname - User nickname
   * @param {string} data.bio - User bio
   * @returns {Promise} Response
   */
  updateUser(userId, data) {
    return request({
      url: `/admin/users/${userId}/update/`,
      method: "put",
      data,
    });
  },

  /**
   * Reset user password
   * @param {number} userId - User ID
   * @returns {Promise} Response with new password
   */
  resetPassword(userId) {
    return request({
      url: `/admin/users/${userId}/reset-password/`,
      method: "post",
    });
  },

  /**
   * Update current admin profile
   * @param {Object} data - Profile data
   * @returns {Promise} Response
   */
  updateMeProfile(data) {
    return request({
      url: "/users/me/",
      method: "put",
      data,
    });
  },

  /**
   * Change current admin password
   * @param {Object} data - Password data
   * @returns {Promise} Response
   */
  changeMePassword(data) {
    return request({
      url: "/auth/change-password/",
      method: "post",
      data,
    });
  },

  /**
   * Upload avatar
   * @param {FormData} formData - Form data with image
   * @returns {Promise} Response with avatar URL
   */
  uploadAvatar(formData) {
    return request({
      url: "/users/me/avatar/",
      method: "post",
      data: formData,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  /**
   * Sync user information
   * @param {number} version - Current version timestamp
   * @returns {Promise} Response with sync status
   */
  syncUser(version) {
    return request({
      url: "/users/sync/",
      method: "post",
      data: { version },
      returnOriginalResponse: true,
    });
  },

  /**
   * Get user sessions
   * @returns {Promise} Response with session list
   */
  getSessions() {
    return request({
      url: "/users/sessions/",
      method: "get",
    });
  },

  /**
   * Revoke a session
   * @param {number} sessionId - Session ID
   * @returns {Promise} Response
   */
  revokeSession(sessionId) {
    return request({
      url: `/users/sessions/${sessionId}/revoke/`,
      method: "post",
    });
  },

  /**
   * Revoke all other sessions
   * @returns {Promise} Response
   */
  revokeAllSessions() {
    return request({
      url: "/users/sessions/revoke-all/",
      method: "post",
    });
  },
};

// Export as named export for consistency
export const userApi = {
  getUserList: (params) =>
    request({ url: "/admin/users/", method: "get", params }),
  getUserDetail: (userId) =>
    request({ url: `/admin/users/${userId}/`, method: "get" }),
  disableUser: (userId) =>
    request({ url: `/admin/users/${userId}/disable/`, method: "post" }),
  enableUser: (userId) =>
    request({ url: `/admin/users/${userId}/enable/`, method: "post" }),
  deleteUser: (userId) =>
    request({ url: `/admin/users/${userId}/delete/`, method: "delete" }),
  updateUser: (userId, data) =>
    request({ url: `/admin/users/${userId}/update/`, method: "put", data }),
  resetPassword: (userId) =>
    request({ url: `/admin/users/${userId}/reset-password/`, method: "post" }),
  syncUser: (version) =>
    request({
      url: "/users/sync/",
      method: "post",
      data: { version },
      returnOriginalResponse: true,
    }),
  getSessions: () => request({ url: "/users/sessions/", method: "get" }),
  revokeSession: (sessionId) =>
    request({ url: `/users/sessions/${sessionId}/revoke/`, method: "post" }),
  revokeAllSessions: () =>
    request({ url: "/users/sessions/revoke-all/", method: "post" }),
};
