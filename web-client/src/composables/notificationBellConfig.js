import {
  Bell,
  ChatDotRound,
  Star,
  User,
  Document,
  Warning,
  InfoFilled,
} from '@element-plus/icons-vue'

export const NOTIFICATION_ENDPOINT = 'notifications'
export const UNDO_TIMEOUT = 5000
export const SEARCH_DEBOUNCE_DELAY = 300
export const POLLING_INTERVAL = 30000

export const NOTIFICATION_ICONS = {
  like: Star,
  comment: ChatDotRound,
  follow: User,
  system: InfoFilled,
  reply: ChatDotRound,
  subscribe: Bell,
  audit: Warning,
  moderation: Warning,
}

export const NOTIFICATION_COLORS = {
  like: '#f56c6c',
  comment: '#409eff',
  follow: '#67c23a',
  system: '#909399',
  reply: '#409eff',
  subscribe: '#e6a23c',
  audit: '#f56c6c',
  moderation: '#e6a23c',
}

export const NOTIFICATION_TYPE_MAP = {
  like: 'success',
  comment: 'info',
  follow: 'success',
  system: 'info',
  warning: 'warning',
  moderation: 'warning',
}

export const NOTIFICATION_TAG_TYPE_MAP = {
  like: 'danger',
  comment: 'primary',
  follow: 'success',
  system: 'info',
  reply: 'primary',
  subscribe: 'warning',
  audit: 'danger',
  moderation: 'warning',
}

export const NOTIFICATION_LABEL_MAP = {
  like: '点赞',
  comment: '评论',
  follow: '关注',
  system: '系统',
  reply: '回复',
  subscribe: '订阅',
  audit: '审核',
  moderation: '审核',
}

export const DEFAULT_SETTINGS = {
  types: ['like', 'comment', 'follow', 'system'],
  sound: true,
  desktop: true,
  frequency: 'realtime',
}

export function isAbortError(error) {
  return error?.name === 'CanceledError' || error?.message?.includes('ERR_ABORTED')
}

export function getNotificationParams(activeTab, currentPage, pageSize, searchKeyword) {
  const params = {
    page: currentPage,
    page_size: pageSize,
  }

  if (activeTab === 'unread') {
    params.status = 'unread'
  } else if (activeTab !== 'all') {
    params.type = activeTab
  }

  const keyword = String(searchKeyword || '').trim()
  if (keyword) {
    params.search = keyword
  }

  return params
}

export function safeParseJSON(value, fallback) {
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

export function formatNotificationTime(timestamp) {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now - date

  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`

  return date.toLocaleDateString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function getNotificationIcon(type) {
  return NOTIFICATION_ICONS[type] || Document
}

export function getNotificationColor(type) {
  return NOTIFICATION_COLORS[type] || '#909399'
}

export function getNotificationType(type) {
  return NOTIFICATION_TYPE_MAP[type] || 'info'
}

export function getTypeTagType(type) {
  return NOTIFICATION_TAG_TYPE_MAP[type] || 'info'
}

export function getTypeLabel(type) {
  return NOTIFICATION_LABEL_MAP[type] || '通知'
}
