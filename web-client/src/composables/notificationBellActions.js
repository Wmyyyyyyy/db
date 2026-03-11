import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  markAsRead,
  markAllAsRead,
  batchMarkAsRead,
  deleteNotification,
  batchDeleteNotifications,
  clearAllNotifications,
} from '@/api/notification'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'
import { UNDO_TIMEOUT } from './notificationBellConfig'

function showUndoMessage(message, undoId, handleUndo) {
  ElMessage({
    message,
    type: 'success',
    duration: UNDO_TIMEOUT,
    showClose: true,
    action: {
      text: '撤销',
      handler: () => handleUndo(undoId),
    },
  })
}

export function createNotificationBellActions({
  router,
  notifications,
  unreadCount,
  total,
  selectedIds,
  focusedIndex,
  drawerVisible,
  isAllSelected,
}) {
  const undoQueue = ref([])
  const undoTimers = new Map()
  let undoIdSeed = 0

  const createUndoId = () => {
    undoIdSeed += 1
    return `${Date.now()}-${undoIdSeed}`
  }

  const clearUndoTimer = undoId => {
    const timer = undoTimers.get(undoId)
    if (!timer) return
    clearTimeout(timer)
    undoTimers.delete(undoId)
  }

  const clearUndoTimers = () => {
    undoTimers.forEach(timer => clearTimeout(timer))
    undoTimers.clear()
  }

  const handleSelectAll = val => {
    selectedIds.value = val ? notifications.value.map(item => item.id) : []
  }

  const isSelected = notificationId => selectedIds.value.includes(notificationId)

  const toggleSelection = notificationId => {
    const index = selectedIds.value.indexOf(notificationId)
    if (index === -1) {
      selectedIds.value.push(notificationId)
      return
    }
    selectedIds.value.splice(index, 1)
  }

  const handleMarkRead = async notification => {
    try {
      const response = await markAsRead(notification.id)
      if (!isSuccess(response)) return
      notification.status = 'read'
      unreadCount.value = Math.max(0, unreadCount.value - 1)
    } catch (error) {
      console.error('mark read failed:', error)
    }
  }

  const handleNotificationClick = async notification => {
    if (notification.status === 'unread') {
      await handleMarkRead(notification)
    }

    drawerVisible.value = false
    if (notification.link) {
      router.push(notification.link)
    } else {
      ElMessage.warning('该通知暂无跳转链接')
    }
  }

  const handleMarkAllRead = async () => {
    try {
      const response = await markAllAsRead()
      if (!isSuccess(response)) {
        ElMessage.error(getErrorMessage(response))
        return
      }

      notifications.value.forEach(item => {
        item.status = 'read'
      })
      unreadCount.value = 0
      ElMessage.success('已全部标记为已读')
    } catch (error) {
      console.error('mark all read failed:', error)
      ElMessage.error('操作失败')
    }
  }

  const handleBatchMarkRead = async () => {
    if (selectedIds.value.length === 0) return

    try {
      const response = await batchMarkAsRead(selectedIds.value)
      if (!isSuccess(response)) {
        ElMessage.error(getErrorMessage(response))
        return
      }

      const data = getData(response)
      notifications.value.forEach(item => {
        if (selectedIds.value.includes(item.id)) item.status = 'read'
      })

      unreadCount.value = Math.max(0, unreadCount.value - Number(data.updated_count || 0))
      selectedIds.value = []
      ElMessage.success(`已标记 ${data.updated_count} 条通知为已读`)
    } catch (error) {
      console.error('batch mark read failed:', error)
      ElMessage.error('批量标记失败')
    }
  }

  const pushUndoTask = (undoItem, commitDelete) => {
    undoQueue.value.push(undoItem)
    const timer = setTimeout(async () => {
      undoTimers.delete(undoItem.id)
      const idx = undoQueue.value.findIndex(item => item.id === undoItem.id)
      if (idx === -1) return

      undoQueue.value.splice(idx, 1)
      await commitDelete()
    }, UNDO_TIMEOUT)
    undoTimers.set(undoItem.id, timer)
  }

  const handleUndo = undoId => {
    clearUndoTimer(undoId)

    const idx = undoQueue.value.findIndex(item => item.id === undoId)
    if (idx === -1) return

    const undoItem = undoQueue.value[idx]
    undoQueue.value.splice(idx, 1)

    if (undoItem.type === 'delete') {
      notifications.value.splice(undoItem.notificationIndex, 0, undoItem.notification)
      total.value += 1
      if (undoItem.wasUnread) unreadCount.value += 1
      ElMessage.success('已撤销删除')
      return
    }

    undoItem.notifications.forEach(item => {
      notifications.value.unshift(item)
    })
    total.value += undoItem.notifications.length
    unreadCount.value += undoItem.deletedUnread
    ElMessage.success(`已撤销删除 ${undoItem.notifications.length} 条通知`)
  }

  const handleDelete = async notificationId => {
    const notification = notifications.value.find(item => item.id === notificationId)
    if (!notification) return

    const notificationIndex = notifications.value.findIndex(item => item.id === notificationId)
    const wasUnread = notification.status === 'unread'

    notifications.value = notifications.value.filter(item => item.id !== notificationId)
    total.value = Math.max(0, total.value - 1)
    if (wasUnread) unreadCount.value = Math.max(0, unreadCount.value - 1)
    selectedIds.value = selectedIds.value.filter(id => id !== notificationId)

    const undoItem = {
      id: createUndoId(),
      type: 'delete',
      notificationId,
      notification,
      notificationIndex,
      wasUnread,
    }

    pushUndoTask(undoItem, async () => {
      await deleteNotification(notificationId).catch(() => {})
    })
    showUndoMessage('已删除通知', undoItem.id, handleUndo)
  }

  const handleBatchDelete = async () => {
    if (selectedIds.value.length === 0) return

    const deletedNotifications = notifications.value.filter(item =>
      selectedIds.value.includes(item.id)
    )
    if (deletedNotifications.length === 0) return

    const deletedUnread = deletedNotifications.filter(item => item.status === 'unread').length
    const deletedIds = [...selectedIds.value]

    notifications.value = notifications.value.filter(item => !deletedIds.includes(item.id))
    total.value = Math.max(0, total.value - deletedNotifications.length)
    unreadCount.value = Math.max(0, unreadCount.value - deletedUnread)
    selectedIds.value = []

    const undoItem = {
      id: createUndoId(),
      type: 'batch_delete',
      notificationIds: deletedIds,
      notifications: deletedNotifications,
      deletedUnread,
    }

    pushUndoTask(undoItem, async () => {
      await batchDeleteNotifications(deletedIds)
    })
    showUndoMessage(`已删除 ${deletedNotifications.length} 条通知`, undoItem.id, handleUndo)
  }

  const handleClearAll = async () => {
    try {
      await ElMessageBox.confirm('确定要清空所有通知吗？此操作不可恢复！', '警告', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      const response = await clearAllNotifications()
      if (!isSuccess(response)) return

      clearUndoTimers()
      undoQueue.value = []
      notifications.value = []
      total.value = 0
      unreadCount.value = 0
      selectedIds.value = []
      ElMessage.success('已清空所有通知')
    } catch (error) {
      if (error !== 'cancel') {
        console.error('clear notifications failed:', error)
      }
    }
  }

  const handleKeydown = event => {
    const items = notifications.value
    if (items.length === 0) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      focusedIndex.value = Math.min(focusedIndex.value + 1, items.length - 1)
      return
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      focusedIndex.value = Math.max(focusedIndex.value - 1, 0)
      return
    }

    if (event.key === 'Enter' && focusedIndex.value >= 0) {
      event.preventDefault()
      handleNotificationClick(items[focusedIndex.value])
      return
    }

    if (event.key === 'Delete' && focusedIndex.value >= 0) {
      event.preventDefault()
      handleDelete(items[focusedIndex.value].id)
      return
    }

    if (event.key === 'Escape') {
      event.preventDefault()
      drawerVisible.value = false
      return
    }

    if ((event.key === 'a' || event.key === 'A') && (event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      handleSelectAll(!isAllSelected.value)
    }
  }

  const goToNotificationCenter = () => {
    drawerVisible.value = false
    router.push('/notifications')
  }

  const dispose = () => {
    clearUndoTimers()
    undoQueue.value = []
  }

  return {
    handleSelectAll,
    isSelected,
    toggleSelection,
    handleNotificationClick,
    handleMarkRead,
    handleMarkAllRead,
    handleBatchMarkRead,
    handleDelete,
    handleBatchDelete,
    handleClearAll,
    handleKeydown,
    goToNotificationCenter,
    dispose,
  }
}
