/**
 * User Management API
 *
 * Handles user management operations for admins
 * Requirements: 22.1-22.7
 * 
 * @module api/admin/user
 */

import request from "@/utils/request";

/**
 * User list query parameters
 * @typedef {Object} UserListParams
 * @property {number} page - Page number
 * @property {number} page_size - Page size
 * @property {string} [search] - Search keyword (username or email)
 * @property {string} [status] - User status filter: active | disabled | deleted
 */

/**
 * User update data
 * @typedef {Object} UserUpdateData
 * @property {string} email - User email
 * @property {string} [real_name] - User real name
 * @property {string} [nickname] - User nickname
 * @property {string} [bio] - User bio
 */

/**
 * Password change data
 * @typedef {Object} PasswordChangeData
 * @property {string} current_password - Current password
 * @property {string} new_password - New password
 */

export default {
  /**
   * Get user list
   * @param {UserListParams} params - Query parameters
   * @returns {Promise<import('@/types/jsdoc-types').PaginatedResponse<import('@/types/jsdoc-types').User>>} Response with user list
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
   * @returns {Promise<import('@/types/jsdoc-types').User>} Response with user detail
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
   * @returns {Promise<import('@/types/jsdoc-types').ApiResponse>} Response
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
   * @returns {Promise<import('@/types/jsdoc-types').ApiResponse>} Response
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
   * @returns {Promise<import('@/types/jsdoc-types').ApiResponse>} Response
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
   * @param {UserUpdateData} data - User data to update
   * @returns {Promise<import('@/types/jsdoc-types').User>} Response with updated user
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
   * @returns {Promise<import('@/types/jsdoc-types').ApiResponse>} Response with new password
   */
  resetPassword(userId) {
    return request({
      url: `/admin/users/${userId}/reset-password/`,
      method: "post",
    });
  },

  /**
   * Update current admin profile
   * @param {Partial<UserUpdateData>} data - Profile data
   * @returns {Promise<import('@/types/jsdoc-types').User>} Response with updated profile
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
   * @param {PasswordChangeData} data - Password data
   * @returns {Promise<import('@/types/jsdoc-types').ApiResponse>} Response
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
   * @returns {Promise<import('@/types/jsdoc-types').ApiResponse & { avatar_url: string }>} Response with avatar URL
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
