import request from "@/utils/request";

/**
 * 获取通知列表
 */
export function getNotifications(params, signal = null) {
  return request({
    url: "/notifications/",
    method: "get",
    params,
    signal,
  });
}

/**
 * 获取未读通知数量
 */
export function getUnreadCount(signal = null) {
  return request({
    url: "/notifications/unread-count/",
    method: "get",
    signal,
  });
}

/**
 * 获取通知摘要
 */
export function getNotificationSummary(signal = null) {
  return request({
    url: "/notifications/summary/",
    method: "get",
    signal,
  });
}

/**
 * 标记通知为已读
 */
export function markAsRead(notificationId) {
  return request({
    url: `/notifications/${notificationId}/mark-as-read/`,
    method: "post",
  });
}

/**
 * 批量标记已读
 */
export function batchMarkAsRead(ids) {
  return request({
    url: "/notifications/batch-mark-read/",
    method: "post",
    data: { ids },
  });
}

/**
 * 全部标记为已读
 */
export function markAllAsRead() {
  return request({
    url: "/notifications/mark-all-as-read/",
    method: "post",
  });
}

/**
 * 删除通知
 */
export function deleteNotification(notificationId) {
  return request({
    url: `/notifications/${notificationId}/`,
    method: "delete",
  });
}

/**
 * 批量删除通知
 */
export function batchDeleteNotifications(ids) {
  return request({
    url: "/notifications/batch-delete/",
    method: "post",
    data: { ids },
  });
}

/**
 * 清空所有通知
 */
export function clearAllNotifications() {
  return request({
    url: "/notifications/clear-all/",
    method: "delete",
  });
}

/**
 * 清空已读通知
 */
export function clearReadNotifications() {
  return request({
    url: "/notifications/clear-read/",
    method: "delete",
  });
}
