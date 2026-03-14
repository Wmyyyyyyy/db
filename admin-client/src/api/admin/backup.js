/**
 * Backup Management API
 *
 * Handles backup management operations for admins
 *
 * @module api/admin/backup
 */

import request from '@/utils/request'

/**
 * Backup list query parameters
 * @typedef {Object} BackupListParams
 * @property {number} page - Page number
 * @property {number} page_size - Page size
 * @property {string} [status] - Backup status filter
 * @property {string} [backup_type] - Backup type filter
 */

/**
 * Backup create data
 * @typedef {Object} BackupCreateData
 * @property {string} backup_type - Backup type: full | database | media
 * @property {boolean} [sync] - Whether to execute synchronously
 */

export default {
  /**
   * Get backup list
   * @param {BackupListParams} params - Query parameters
   * @returns {Promise} Response with backup list
   */
  getBackupList(params) {
    return request({
      url: '/admin/backups/',
      method: 'get',
      params,
    })
  },

  /**
   * Create backup
   * @param {BackupCreateData} data - Backup data
   * @returns {Promise} Response with created backup
   */
  createBackup(data) {
    return request({
      url: '/admin/backups/create/',
      method: 'post',
      data,
    })
  },

  /**
   * Get backup detail
   * @param {number} backupId - Backup ID
   * @returns {Promise} Response with backup detail
   */
  getBackupDetail(backupId) {
    return request({
      url: `/admin/backups/${backupId}/`,
      method: 'get',
    })
  },

  /**
   * Download backup file
   * @param {number} backupId - Backup ID
   * @returns {Promise} Response with file download
   */
  downloadBackup(backupId) {
    return request({
      url: `/admin/backups/${backupId}/download/`,
      method: 'get',
      responseType: 'blob',
      timeout: 0,
    })
  },

  /**
   * Delete backup
   * @param {number} backupId - Backup ID
   * @returns {Promise} Response
   */
  deleteBackup(backupId) {
    return request({
      url: `/admin/backups/${backupId}/delete/`,
      method: 'delete',
    })
  },

  /**
   * Get backup statistics
   * @returns {Promise} Response with backup statistics
   */
  getBackupStats() {
    return request({
      url: '/admin/backups/stats/',
      method: 'get',
    })
  },

  /**
   * Get Celery worker status
   * @returns {Promise} Response with Celery status
   */
  getCeleryStatus() {
    return request({
      url: '/admin/backups/celery-status/',
      method: 'get',
    })
  },
}

// Export as named export for consistency
export const backupApi = {
  getBackupList: params => request({ url: '/admin/backups/', method: 'get', params }),
  createBackup: data => request({ url: '/admin/backups/create/', method: 'post', data }),
  getBackupDetail: backupId => request({ url: `/admin/backups/${backupId}/`, method: 'get' }),
  downloadBackup: backupId =>
    request({
      url: `/admin/backups/${backupId}/download/`,
      method: 'get',
      responseType: 'blob',
      timeout: 0,
    }),
  deleteBackup: backupId =>
    request({ url: `/admin/backups/${backupId}/delete/`, method: 'delete' }),
  getBackupStats: () => request({ url: '/admin/backups/stats/', method: 'get' }),
  getCeleryStatus: () => request({ url: '/admin/backups/celery-status/', method: 'get' }),
}
