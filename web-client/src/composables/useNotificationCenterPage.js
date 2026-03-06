import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  batchMarkAsRead,
  deleteNotification,
  batchDeleteNotifications,
  clearAllNotifications,
} from '@/api/notification'
import { isSuccess, getErrorMessage, getData } from '@/utils/response'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'

const UNDO_TIMEOUT = 5000

const getNotificationQueryParams = (tab, page, pageSize) => {
  const params = {
    page,
    page_size: pageSize,
  }

  if (tab === 'unread') {
    params.status = 'unread'
  } else if (tab !== 'all') {
    params.type = tab
  }
  return params
}

export function useNotificationCenterPage() {
  const router = useRouter()
  const authStore = useAuthStore()

  const activeTab = ref('all')
  const notifications = ref([])
  const loading = ref(false)
  const loadingMore = ref(false)
  const currentPage = ref(1)
  const pageSize = ref(20)
  const total = ref(0)
  const unreadCount = ref(0)

  const selectedIds = ref([])
  const focusedIndex = ref(-1)
  const notificationListRef = ref(null)
  const loadMoreRef = ref(null)
  const detailDialogVisible = ref(false)
  const selectedNotification = ref(null)

  const undoQueue = ref([])
  const undoTimers = new Map()
  let undoIdSeed = 0
  let scrollObserver = null

  const hasMore = computed(() => notifications.value.length < total.value)

  const isAllSelected = computed({
    get: () => {
      return (
        notifications.value.length > 0
        && selectedIds.value.length === notifications.value.length
      )
    },
    set: () => {},
  })

  const isIndeterminate = computed(() => {
    return selectedIds.value.length > 0 && selectedIds.value.length < notifications.value.length
  })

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

  const scheduleUndoCommit = (undoId, commitFn) => {
    const timer = setTimeout(async () => {
      undoTimers.delete(undoId)
      const index = undoQueue.value.findIndex(item => item.id === undoId)
      if (index === -1) return

      undoQueue.value.splice(index, 1)
      try {
        await commitFn()
      } catch (error) {
        console.error('批量删除失败:', error)
      }
    }, UNDO_TIMEOUT)

    undoTimers.set(undoId, timer)
  }

  const loadNotifications = async () => {
    loading.value = true
    currentPage.value = 1

    try {
      const params = getNotificationQueryParams(
        activeTab.value,
        currentPage.value,
        pageSize.value,
      )
      const response = await getNotifications(params)

      if (isSuccess(response)) {
        const data = getData(response)
        notifications.value = data.items || []
        total.value = data.total || 0
        unreadCount.value = data.unread_count || 0
      } else {
        ElMessage.error(getErrorMessage(response))
      }
    } catch (error) {
      if (!error.message?.includes('ERR_ABORTED')) {
        console.error('加载通知失败:', error)
      }
    } finally {
      loading.value = false
    }
  }

  const loadMore = async () => {
    if (loadingMore.value || !hasMore.value) return

    loadingMore.value = true
    currentPage.value += 1

    try {
      const params = getNotificationQueryParams(
        activeTab.value,
        currentPage.value,
        pageSize.value,
      )

      const response = await getNotifications(params)
      if (isSuccess(response)) {
        const data = getData(response)
        notifications.value = [...notifications.value, ...(data.items || [])]
      }
    } catch (error) {
      console.error('加载更多失败:', error)
      currentPage.value -= 1
    } finally {
      loadingMore.value = false
    }
  }

  const setupScrollObserver = () => {
    if (!loadMoreRef.value) return
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return

    scrollObserver = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore.value && !loadingMore.value) {
          loadMore()
        }
      },
      { rootMargin: '100px' },
    )

    scrollObserver.observe(loadMoreRef.value)
  }

  const handleTabChange = () => {
    currentPage.value = 1
    selectedIds.value = []
    loadNotifications()
  }

  const handleSelectAll = val => {
    selectedIds.value = val ? notifications.value.map(n => n.id) : []
  }

  const handleNotificationClick = async notification => {
    if (notification.status === 'unread') {
      await handleMarkRead(notification)
    }

    if (notification.link) {
      router.push(notification.link)
    } else {
      selectedNotification.value = notification
      detailDialogVisible.value = true
    }
  }

  const handleDetailMarkRead = async notification => {
    if (notification) {
      await handleMarkRead(notification)
    }
  }

  const handleMarkRead = async notification => {
    try {
      const response = await markAsRead(notification.id)
      if (isSuccess(response)) {
        notification.status = 'read'
        unreadCount.value = Math.max(0, unreadCount.value - 1)
      }
    } catch (error) {
      console.error('标记失败:', error)
    }
  }

  const handleMarkAllRead = async () => {
    try {
      const response = await markAllAsRead()
      if (isSuccess(response)) {
        notifications.value.forEach(item => {
          item.status = 'read'
        })
        unreadCount.value = 0
        ElMessage.success('已全部标记为已读')
      } else {
        ElMessage.error(getErrorMessage(response))
      }
    } catch (error) {
      console.error('操作失败:', error)
    }
  }

  const handleBatchMarkRead = async () => {
    if (selectedIds.value.length === 0) return

    try {
      const response = await batchMarkAsRead(selectedIds.value)
      if (isSuccess(response)) {
        const data = getData(response)
        notifications.value.forEach(item => {
          if (selectedIds.value.includes(item.id)) {
            item.status = 'read'
          }
        })
        unreadCount.value = Math.max(0, unreadCount.value - data.updated_count)
        selectedIds.value = []
        ElMessage.success(`已标记 ${data.updated_count} 条通知为已读`)
      } else {
        ElMessage.error(getErrorMessage(response))
      }
    } catch (error) {
      console.error('批量标记失败:', error)
      ElMessage.error('批量标记失败')
    }
  }

  const handleDelete = async notificationId => {
    try {
      await ElMessageBox.confirm('确定要删除这条通知吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      const response = await deleteNotification(notificationId)
      if (isSuccess(response)) {
        const notification = notifications.value.find(item => item.id === notificationId)
        if (notification && notification.status === 'unread') {
          unreadCount.value = Math.max(0, unreadCount.value - 1)
        }

        notifications.value = notifications.value.filter(item => item.id !== notificationId)
        total.value = Math.max(0, total.value - 1)
        selectedIds.value = selectedIds.value.filter(id => id !== notificationId)
        ElMessage.success('删除成功')
      } else {
        ElMessage.error(getErrorMessage(response))
      }
    } catch (error) {
      if (error !== 'cancel') {
        console.error('删除失败:', error)
      }
    }
  }

  const handleUndo = undoId => {
    clearUndoTimer(undoId)

    const index = undoQueue.value.findIndex(item => item.id === undoId)
    if (index === -1) return

    const undoItem = undoQueue.value[index]
    undoQueue.value.splice(index, 1)

    if (undoItem.type === 'batch_delete') {
      undoItem.notifications.forEach(notification => {
        notifications.value.unshift(notification)
      })
      total.value += undoItem.notifications.length
      unreadCount.value += undoItem.deletedUnread
      ElMessage.success(`已撤销删除 ${undoItem.notifications.length} 条通知`)
    }
  }

  const handleBatchDelete = async () => {
    if (selectedIds.value.length === 0) return

    const deletedNotifications = notifications.value.filter(item => selectedIds.value.includes(item.id))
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

    undoQueue.value.push(undoItem)

    ElMessage({
      message: `已删除 ${deletedNotifications.length} 条通知`,
      type: 'success',
      duration: UNDO_TIMEOUT,
      showClose: true,
      action: {
        text: '撤销',
        handler: () => handleUndo(undoItem.id),
      },
    })

    scheduleUndoCommit(undoItem.id, () => batchDeleteNotifications(deletedIds))
  }

  const handleClearAll = async () => {
    try {
      await ElMessageBox.confirm('确定要清空所有通知吗？此操作不可恢复！', '警告', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      const response = await clearAllNotifications()
      if (isSuccess(response)) {
        clearUndoTimers()
        undoQueue.value = []
        notifications.value = []
        total.value = 0
        unreadCount.value = 0
        selectedIds.value = []
        ElMessage.success('已清空所有通知')
      } else {
        ElMessage.error(getErrorMessage(response))
      }
    } catch (error) {
      if (error !== 'cancel') {
        console.error('操作失败:', error)
      }
    }
  }

  const handleKeydown = event => {
    const items = notifications.value

    switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      focusedIndex.value = Math.min(focusedIndex.value + 1, items.length - 1)
      break
    case 'ArrowUp':
      event.preventDefault()
      focusedIndex.value = Math.max(focusedIndex.value - 1, 0)
      break
    case 'Enter':
      event.preventDefault()
      if (focusedIndex.value >= 0 && items[focusedIndex.value]) {
        handleNotificationClick(items[focusedIndex.value])
      }
      break
    case 'Delete':
      event.preventDefault()
      if (focusedIndex.value >= 0 && items[focusedIndex.value]) {
        handleDelete(items[focusedIndex.value].id)
      }
      break
    case 'Escape':
      event.preventDefault()
      selectedIds.value = []
      break
    case 'a':
    case 'A':
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault()
        handleSelectAll(!isAllSelected.value)
      }
      break
    }
  }

  const getTypeTagType = type => {
    const typeMap = {
      like: 'danger',
      comment: 'primary',
      follow: 'success',
      system: 'info',
      reply: 'primary',
      subscribe: 'warning',
      audit: 'danger',
    }
    return typeMap[type] || 'info'
  }

  const getTypeLabel = type => {
    const labelMap = {
      like: '点赞',
      comment: '评论',
      follow: '关注',
      system: '系统',
      reply: '回复',
      subscribe: '订阅',
      audit: '审核',
    }
    return labelMap[type] || '通知'
  }

  const formatTime = time => {
    try {
      return formatDistanceToNow(new Date(time), { addSuffix: true, locale: zhCN })
    } catch {
      return time
    }
  }

  onMounted(() => {
    if (!authStore.isAuthenticated) {
      ElMessage.warning('请先登录')
      router.push({
        path: '/login',
        query: {
          redirect: router.currentRoute.value.fullPath,
        },
      })
      return
    }

    loadNotifications().then(() => {
      nextTick(() => {
        setupScrollObserver()
      })
    })
  })

  onUnmounted(() => {
    if (scrollObserver) {
      scrollObserver.disconnect()
    }
    clearUndoTimers()
    undoQueue.value = []
  })

  return {
    activeTab,
    notifications,
    loading,
    loadingMore,
    total,
    unreadCount,
    selectedIds,
    focusedIndex,
    notificationListRef,
    loadMoreRef,
    hasMore,
    isAllSelected,
    isIndeterminate,
    detailDialogVisible,
    selectedNotification,
    handleBatchMarkRead,
    handleBatchDelete,
    handleMarkAllRead,
    handleClearAll,
    handleTabChange,
    handleSelectAll,
    handleNotificationClick,
    handleMarkRead,
    handleDelete,
    loadMore,
    handleKeydown,
    getTypeTagType,
    getTypeLabel,
    formatTime,
    handleDetailMarkRead,
  }
}
