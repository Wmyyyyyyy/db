/**
 * System Configuration API
 *
 * Handles system configuration management for admins
 * Requirements: 27.1-27.6
 */

import request from "@/utils/request";

export default {
  /**
   * Get system configurations
   * @returns {Promise} Response with all configurations
   */
  getConfigs() {
    return request({
      url: "/admin/configs/",
      method: "get",
    });
  },

  /**
   * Update system configurations
   * @param {Object} data - Configuration data
   * @returns {Promise} Response
   */
  updateConfigs(data) {
    return request({
      url: "/admin/configs/",
      method: "put",
      data,
    });
  },

  /**
   * Get specific configuration by key
   * @param {string} key - Configuration key
   * @returns {Promise} Response with configuration value
   */
  getConfigByKey(key) {
    return request({
      url: `/admin/configs/${key}/`,
      method: "get",
    });
  },

  /**
   * Update specific configuration
   * @param {string} key - Configuration key
   * @param {Object} data - Configuration data
   * @returns {Promise} Response
   */
  updateConfigByKey(key, data) {
    return request({
      url: `/admin/configs/${key}/`,
      method: "put",
      data,
    });
  },
};
