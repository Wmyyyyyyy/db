/**
 * Announcement Management API
 *
 * Handles announcement management operations for admins
 * Requirements: 29.1-29.6
 */

import request from "@/utils/request";

export default {
  /**
   * Get announcement list
   * @param {Object} params - Query parameters
   * @returns {Promise} Response with announcement list
   */
  getAnnouncementList(params) {
    return request({
      url: "/admin/announcements/",
      method: "get",
      params,
    });
  },

  /**
   * Get announcement detail
   * @param {number} announcementId - Announcement ID
   * @returns {Promise} Response with announcement detail
   */
  getAnnouncementDetail(announcementId) {
    return request({
      url: `/admin/announcements/${announcementId}/`,
      method: "get",
    });
  },

  /**
   * Create announcement
   * @param {Object} data - Announcement data
   * @returns {Promise} Response with created announcement
   */
  createAnnouncement(data) {
    return request({
      url: "/admin/announcements/",
      method: "post",
      data,
    });
  },

  /**
   * Update announcement
   * @param {number} announcementId - Announcement ID
   * @param {Object} data - Announcement data
   * @returns {Promise} Response with updated announcement
   */
  updateAnnouncement(announcementId, data) {
    return request({
      url: `/admin/announcements/${announcementId}/`,
      method: "put",
      data,
    });
  },

  /**
   * Delete announcement
   * @param {number} announcementId - Announcement ID
   * @returns {Promise} Response
   */
  deleteAnnouncement(announcementId) {
    return request({
      url: `/admin/announcements/${announcementId}/`,
      method: "delete",
    });
  },

  /**
   * Publish announcement
   * @param {number} announcementId - Announcement ID
   * @returns {Promise} Response
   */
  publishAnnouncement(announcementId) {
    return request({
      url: `/admin/announcements/${announcementId}/publish/`,
      method: "post",
    });
  },
};
