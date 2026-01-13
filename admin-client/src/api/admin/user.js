/**
 * User Management API
 * 
 * Handles user management operations for admins
 * Requirements: 22.1-22.7
 */

import request from '@/utils/request'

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
      url: '/admin/users',
      method: 'get',
      params,
    })
  },

  /**
   * Get user detail
   * @param {number} userId - User ID
   * @returns {Promise} Response with user detail
   */
  getUserDetail(userId) {
    return request({
      url: `/admin/users/${userId}`,
      method: 'get',
    })
  },

  /**
   * Disable user
   * @param {number} userId - User ID
   * @returns {Promise} Response
   */
  disableUser(userId) {
    return request({
      url: `/admin/users/${userId}/disable`,
      method: 'post',
    })
  },

  /**
   * Enable user
   * @param {number} userId - User ID
   * @returns {Promise} Response
   */
  enableUser(userId) {
    return request({
      url: `/admin/users/${userId}/enable`,
      method: 'post',
    })
  },

  /**
   * Delete user
   * @param {number} userId - User ID
   * @returns {Promise} Response
   */
  deleteUser(userId) {
    return request({
      url: `/admin/users/${userId}`,
      method: 'delete',
    })
  },

  /**
   * Reset user password
   * @param {number} userId - User ID
   * @returns {Promise} Response with new password
   */
  resetPassword(userId) {
    return request({
      url: `/admin/users/${userId}/reset-password`,
      method: 'post',
    })
  },
}
