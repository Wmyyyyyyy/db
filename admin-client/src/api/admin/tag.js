/**
 * Tag Management API
 *
 * Handles tag management operations for admins
 * Requirements: 26.1-26.5
 */

import request from "@/utils/request";

export default {
  /**
   * Get tag list
   * @param {Object} params - Query parameters
   * @returns {Promise} Response with tag list
   */
  getTagList(params) {
    return request({
      url: "/admin/tags/",
      method: "get",
      params,
    });
  },

  /**
   * Create tag
   * @param {Object} data - Tag data
   * @param {string} data.name - Tag name
   * @returns {Promise} Response with created tag
   */
  createTag(data) {
    return request({
      url: "/admin/tags/",
      method: "post",
      data,
    });
  },

  /**
   * Update tag
   * @param {number} tagId - Tag ID
   * @param {Object} data - Tag data
   * @returns {Promise} Response with updated tag
   */
  updateTag(tagId, data) {
    return request({
      url: `/admin/tags/${tagId}/`,
      method: "put",
      data,
    });
  },

  /**
   * Delete tag
   * @param {number} tagId - Tag ID
   * @returns {Promise} Response
   */
  deleteTag(tagId) {
    return request({
      url: `/admin/tags/${tagId}/`,
      method: "delete",
    });
  },

  /**
   * Merge tags
   * @param {number} sourceTagId - Source tag ID
   * @param {Object} data - Merge data
   * @param {number} data.target_tag_id - Target tag ID
   * @returns {Promise} Response
   */
  mergeTags(sourceTagId, data) {
    return request({
      url: `/admin/tags/${sourceTagId}/merge/`,
      method: "post",
      data,
    });
  },
};
