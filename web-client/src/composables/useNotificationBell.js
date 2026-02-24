import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { ElNotification, ElMessage } from 'element-plus'
import websocket from '@/utils/websocket'
import { useAuthStore } from '@/stores/auth'
import { getNotifications, getUnreadCount } from '@/api/notification'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'
import {
  NOTIFICATION_ENDPOINT,
  SEARCH_DEBOUNCE_DELAY,
  POLLING_INTERVAL,
  DEFAULT_SETTINGS,
  getNotificationParams,
  safeParseJSON,
  isAbortError,
  getNotificationIcon,
  getNotificationColor,
  getNotificationType,
  getTypeTagType,
  getTypeLabel,
  formatNotificationTime,
} from './notificationBellConfig'
import { createNotificationBellActions } from './notificationBellActions'

export function useNotificationBell() {
  const router = useRouter()
  const authStore = useAuthStore()

  const drawerVisible = ref(false)
  const notifications = ref([])
  const unreadCount = ref(0)
  const loading = ref(false)
  const loadingMore = ref(false)

  const activeTab = ref('all')
  const currentPage = ref(1)
  const pageSize = ref(20)
  const total = ref(0)

  const hasMore = computed(() => notifications.value.length < total.value)
  const useVirtualScroll = computed(() => notifications.value.length > 100)
  const virtualScrollRef = ref(null)

  const selectedIds = ref([])
  const focusedIndex = ref(-1)
  const notificationListRef = ref(null)
  const loadMoreRef = ref(null)
  const drawerContent = ref(null)

  const searchKeyword = ref('')
  const showSettings = ref(false)
  const notificationSettings = ref({ ...DEFAULT_SETTINGS })

  const isAllSelected = computed({
    get: () =>
      notifications.value.length > 0 && selectedIds.value.length === notifications.value.length,
    set: () => {},
  })
  const isIndeterminate = computed(
    () => selectedIds.value.length > 0 && selectedIds.value.length < notifications.value.length,
  )

  let pollingTimer = null
  let searchDebounceTimer = null
  let abortController = null

  const getTypeLabelFn = type => getTypeLabel(type)
  const getTypeTagTypeFn = type => getTypeTagType(type)
  const getNotificationColorFn = type => getNotificationColor(type)
  const getNotificationIconFn = type => getNotificationIcon(type)
  const formatTime = timestamp => formatNotificationTime(timestamp)

  const handleMarkReadProxy = async notification => {
    await actions.handleMarkRead(notification)
  }

  const showDesktopNotification = notification => {
    if (!notificationSettings.value.desktop) return
    if (typeof Notification === 'undefined') return
    if (Notification.permission !== 'granted') return

    new Notification(notification.title, {
      body: notification.content,
      icon: '/favicon.ico',
      tag: `notification-${notification.id}`,
    })
  }

  const playNotificationSound = () => {
    if (!notificationSettings.value.sound) return

    try {
      const audio = new Audio('/sounds/notification.mp3')
      audio.volume = 0.5
      audio.play().catch(() => {})
    } catch {
      // ignore sound errors
    }
  }

  const showInAppNotification = notification => {
    ElNotification({
      title: notification.title,
      message: notification.content,
      type: getNotificationType(notification.notification_type),
      duration: 5000,
      onClick: () => {
        actions.handleNotificationClick(notification)
      },
    })
  }

  const loadUnreadCount = async () => {
    if (!abortController?.signal) return

    try {
      const response = await getUnreadCount(abortController.signal)
      if (!isSuccess(response)) return
      const data = getData(response)
      unreadCount.value = Number(data?.count || 0)
    } catch (error) {
      if (!isAbortError(error)) {
        console.error('load unread count failed:', error)
      }
    }
  }

  const applyNotificationListData = data => {
    notifications.value = data.items || []
    total.value = Number(data.total || 0)
    unreadCount.value = Number(data.unread_count || 0)
  }

  const appendNotificationListData = data => {
    notifications.value = [...notifications.value, ...(data.items || [])]
  }

  const loadNotifications = async () => {
    if (!abortController?.signal) return

    loading.value = true
    currentPage.value = 1

    try {
      const params = getNotificationParams(
        activeTab.value,
        currentPage.value,
        pageSize.value,
        searchKeyword.value,
      )
      const response = await getNotifications(params, abortController.signal)
      if (!isSuccess(response)) {
        ElMessage.error(getErrorMessage(response))
        return
      }
      applyNotificationListData(getData(response))
    } catch (error) {
      if (!isAbortError(error)) {
        console.error('load notifications failed:', error)
        ElMessage.error('加载通知失败')
      }
    } finally {
      loading.value = false
    }
  }

  const loadMore = async () => {
    if (loadingMore.value || !hasMore.value || !abortController?.signal) return

    loadingMore.value = true
    currentPage.value += 1

    try {
      const params = getNotificationParams(
        activeTab.value,
        currentPage.value,
        pageSize.value,
        searchKeyword.value,
      )
      const response = await getNotifications(params, abortController.signal)
      if (!isSuccess(response)) {
        currentPage.value -= 1
        return
      }
      appendNotificationListData(getData(response))
    } catch (error) {
      currentPage.value -= 1
      if (!isAbortError(error)) {
        console.error('load more notifications failed:', error)
      }
    } finally {
      loadingMore.value = false
    }
  }

  const handleVirtualScrollEnd = () => {
    if (!loadingMore.value && hasMore.value) {
      loadMore()
    }
  }

  const handleCountUpdate = payload => {
    unreadCount.value = Number(payload?.count || 0)
  }

  const handleNewNotification = data => {
    if (drawerVisible.value) {
      notifications.value.unshift(data)
    }
    unreadCount.value += 1
    playNotificationSound()
    showDesktopNotification(data)
    showInAppNotification(data)
  }

  const startPolling = () => {
    if (pollingTimer) return
    pollingTimer = setInterval(loadUnreadCount, POLLING_INTERVAL)
  }

  const stopPolling = () => {
    if (!pollingTimer) return
    clearInterval(pollingTimer)
    pollingTimer = null
  }

  const initNotificationSystem = () => {
    if (!authStore.token) {
      startPolling()
      return
    }

    try {
      websocket.connect(authStore.token, NOTIFICATION_ENDPOINT)
      websocket.on(
        'connection.success',
        () => {
          stopPolling()
        },
        NOTIFICATION_ENDPOINT,
      )
      websocket.on('notification.new', handleNewNotification, NOTIFICATION_ENDPOINT)
      websocket.on('notification.count', handleCountUpdate, NOTIFICATION_ENDPOINT)
      websocket.on(
        'error',
        error => {
          console.warn('notification websocket error:', error)
          startPolling()
        },
        NOTIFICATION_ENDPOINT,
      )
    } catch (error) {
      console.warn('notification websocket init failed:', error)
      startPolling()
    }
  }

  const cleanupWebsocket = () => {
    websocket.off('connection.success', null, NOTIFICATION_ENDPOINT)
    websocket.off('notification.new', null, NOTIFICATION_ENDPOINT)
    websocket.off('notification.count', null, NOTIFICATION_ENDPOINT)
    websocket.off('error', null, NOTIFICATION_ENDPOINT)
    websocket.disconnect(NOTIFICATION_ENDPOINT)
  }

  const toggleNotifications = () => {
    drawerVisible.value = !drawerVisible.value
  }

  const handleDrawerOpen = () => {
    loadNotifications()
    focusedIndex.value = -1
    nextTick(() => {
      notificationListRef.value?.focus()
    })
  }

  const handleDrawerClose = () => {
    selectedIds.value = []
    focusedIndex.value = -1
  }

  const handleTabChange = () => {
    currentPage.value = 1
    selectedIds.value = []
    loadNotifications()
  }

  const handleSearchDebounced = () => {
    if (searchDebounceTimer) {
      clearTimeout(searchDebounceTimer)
    }
    searchDebounceTimer = setTimeout(loadNotifications, SEARCH_DEBOUNCE_DELAY)
  }

  const loadSettings = () => {
    const storage = typeof window !== 'undefined' ? window.localStorage : null
    const saved = storage?.getItem('notification_settings')
    if (saved) {
      notificationSettings.value = {
        ...DEFAULT_SETTINGS,
        ...safeParseJSON(saved, DEFAULT_SETTINGS),
      }
    }

    if (
      typeof Notification !== 'undefined'
      && notificationSettings.value.desktop
      && Notification.permission === 'default'
    ) {
      Notification.requestPermission()
    }
  }

  const saveSettings = () => {
    const storage = typeof window !== 'undefined' ? window.localStorage : null
    storage?.setItem('notification_settings', JSON.stringify(notificationSettings.value))
    showSettings.value = false
    ElMessage.success('设置已保存')
  }

  const cleanup = () => {
    stopPolling()
    cleanupWebsocket()
    actions.dispose()

    if (searchDebounceTimer) {
      clearTimeout(searchDebounceTimer)
      searchDebounceTimer = null
    }

    if (abortController) {
      abortController.abort()
      abortController = null
    }
  }

  const actions = createNotificationBellActions({
    router,
    notifications,
    unreadCount,
    total,
    selectedIds,
    focusedIndex,
    drawerVisible,
    isAllSelected,
  })

  onMounted(() => {
    abortController = new AbortController()
    loadSettings()
    loadUnreadCount()
    initNotificationSystem()
  })

  onUnmounted(() => {
    cleanup()
  })

  return {
    drawerVisible,
    notifications,
    unreadCount,
    loading,
    loadingMore,
    activeTab,
    currentPage,
    pageSize,
    total,
    hasMore,
    useVirtualScroll,
    virtualScrollRef,
    selectedIds,
    focusedIndex,
    notificationListRef,
    loadMoreRef,
    drawerContent,
    searchKeyword,
    showSettings,
    notificationSettings,
    isAllSelected,
    isIndeterminate,
    loadUnreadCount,
    loadNotifications,
    loadMore,
    handleVirtualScrollEnd,
    toggleNotifications,
    handleDrawerOpen,
    handleDrawerClose,
    handleTabChange,
    handleSearchDebounced,
    handleSelectAll: actions.handleSelectAll,
    isSelected: actions.isSelected,
    toggleSelection: actions.toggleSelection,
    handleNotificationClick: actions.handleNotificationClick,
    handleMarkRead: handleMarkReadProxy,
    handleMarkAllRead: actions.handleMarkAllRead,
    handleBatchMarkRead: actions.handleBatchMarkRead,
    handleDelete: actions.handleDelete,
    handleBatchDelete: actions.handleBatchDelete,
    handleClearAll: actions.handleClearAll,
    handleKeydown: actions.handleKeydown,
    goToNotificationCenter: actions.goToNotificationCenter,
    getNotificationIcon: getNotificationIconFn,
    getNotificationColor: getNotificationColorFn,
    getTypeTagType: getTypeTagTypeFn,
    getTypeLabel: getTypeLabelFn,
    formatTime,
    saveSettings,
  }
}
