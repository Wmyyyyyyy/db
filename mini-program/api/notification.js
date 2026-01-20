/**
 * 通知API接口
 */

const { request } = require('../utils/request')

/**
 * 获取通知列表
 * @param {Object} params - 查询参数
 * @param {String} params.status - 状态筛选 (unread/read)
 * @param {String} params.type - 类型筛选
 * @param {Number} params.page - 页码
 * @param {Number} params.page_size - 每页数量
 * @returns {Promise} API响应
 */
function getNotificationList(params) {
  return request({
    url: '/notifications/',
    method: 'GET',
    data: params
  })
}

/**
 * 获取未读通知数量
 * @returns {Promise} API响应
 */
function getUnreadCount() {
  return request({
    url: '/notifications/unread-count/',
    method: 'GET'
  })
}

/**
 * 标记通知为已读
 * @param {Number} notificationId - 通知ID
 * @returns {Promise} API响应
 */
function markAsRead(notificationId) {
  return request({
    url: `/notifications/${notificationId}/mark-as-read/`,
    method: 'POST'
  })
}

/**
 * 全部标记为已读
 * @returns {Promise} API响应
 */
function markAllAsRead() {
  return request({
    url: '/notifications/mark-all-as-read/',
    method: 'POST'
  })
}

/**
 * 删除通知
 * @param {Number} notificationId - 通知ID
 * @returns {Promise} API响应
 */
function deleteNotification(notificationId) {
  return request({
    url: `/notifications/${notificationId}/`,
    method: 'DELETE'
  })
}

/**
 * 清空所有通知
 * @returns {Promise} API响应
 */
function clearAllNotifications() {
  return request({
    url: '/notifications/clear-all/',
    method: 'DELETE'
  })
}

/**
 * 获取通知摘要
 * @returns {Promise} API响应
 */
function getNotificationSummary() {
  return request({
    url: '/notifications/summary/',
    method: 'GET'
  })
}

/**
 * 清空已读通知
 * @returns {Promise} API响应
 */
function clearReadNotifications() {
  return request({
    url: '/notifications/clear-read/',
    method: 'DELETE'
  })
}

module.exports = {
  getNotificationList,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearAllNotifications,
  clearReadNotifications,
  getNotificationSummary
}
