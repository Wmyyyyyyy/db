<template>
  <div class="notification-bell" role="region" aria-label="通知中心">
    <el-badge :value="unreadCount" :hidden="unreadCount === 0" :max="99">
      <el-button
        :icon="Bell"
        circle
        :class="{ 'has-unread': unreadCount > 0 }"
        :aria-label="`通知${unreadCount > 0 ? `，${unreadCount}条未读` : ''}`"
        aria-haspopup="dialog"
        :aria-expanded="drawerVisible"
        @click="toggleNotifications"
      />
    </el-badge>

    <el-drawer
      v-model="drawerVisible"
      title="通知中心"
      direction="rtl"
      size="420px"
      :with-header="true"
      :modal="true"
      :lock-scroll="true"
      role="dialog"
      aria-modal="true"
      aria-label="通知列表"
      @open="handleDrawerOpen"
      @close="handleDrawerClose"
    >
      <template #header>
        <div class="drawer-header">
          <div class="header-left">
            <h3 class="drawer-title">通知中心</h3>
            <el-tag v-if="unreadCount > 0" type="danger" size="small" effect="dark">
              {{ unreadCount }} 条未读
            </el-tag>
          </div>
          <div class="header-actions">
            <el-tooltip content="通知设置" placement="bottom">
              <el-button :icon="Setting" circle size="small" @click="showSettings = true" />
            </el-tooltip>
            <el-tooltip content="刷新" placement="bottom">
              <el-button
                :icon="Refresh"
                circle
                size="small"
                :loading="loading"
                @click="loadNotifications"
              />
            </el-tooltip>
          </div>
        </div>
      </template>

      <div class="notification-drawer-content">
        <div class="notification-toolbar" role="toolbar" aria-label="通知操作工具栏">
          <div class="toolbar-left">
            <el-checkbox
              v-if="notifications.length > 0"
              v-model="isAllSelected"
              :indeterminate="isIndeterminate"
              aria-label="全选"
              @change="handleSelectAll"
            >
              全选
            </el-checkbox>
          </div>
          <div class="toolbar-right">
            <el-button
              v-if="selectedIds.length > 0"
              type="primary"
              size="small"
              plain
              @click="handleBatchMarkRead"
            >
              标记已读 ({{ selectedIds.length }})
            </el-button>
            <el-button
              v-if="selectedIds.length > 0"
              type="danger"
              size="small"
              plain
              @click="handleBatchDelete"
            >
              删除 ({{ selectedIds.length }})
            </el-button>
            <el-button
              v-if="unreadCount > 0"
              type="primary"
              size="small"
              text
              @click="handleMarkAllRead"
            >
              全部已读
            </el-button>
          </div>
        </div>

        <el-tabs v-model="activeTab" class="notification-tabs" @tab-change="handleTabChange">
          <el-tab-pane label="全部" name="all" />
          <el-tab-pane name="unread">
            <template #label>
              <span>未读 <el-badge v-if="unreadCount > 0" :value="unreadCount" :max="99" /></span>
            </template>
          </el-tab-pane>
          <el-tab-pane label="系统" name="system" />
          <el-tab-pane label="审核" name="audit" />
        </el-tabs>

        <div
          ref="notificationListRef"
          class="notification-list"
          role="list"
          aria-label="通知列表"
          tabindex="0"
          @keydown="handleKeydown"
        >
          <div v-if="loading && notifications.length === 0" class="loading-state">
            <el-skeleton :rows="5" animated />
          </div>

          <div v-else-if="notifications.length === 0" class="empty-state">
            <el-empty description="暂无通知" :image-size="120" />
          </div>

          <template v-else>
            <VirtualScroll
              ref="virtualScrollRef"
              :items="notifications"
              :item-height="88"
              :container-height="400"
              @scroll-end="handleVirtualScrollEnd"
            >
              <template #default="{ item: notification }">
                <div
                  class="notification-item"
                  :class="{
                    unread: notification.status === 'unread',
                    selected: selectedIds.includes(notification.id),
                  }"
                  role="listitem"
                  :aria-selected="selectedIds.includes(notification.id)"
                  :aria-label="`${notification.status === 'unread' ? '未读：' : ''}${notification.title}`"
                  @click="handleNotificationClick(notification)"
                >
                  <div class="notification-checkbox" @click.stop>
                    <el-checkbox
                      :checked="isSelected(notification.id)"
                      :label="notification.id"
                      :aria-label="`选择通知：${notification.title}`"
                      @change="toggleSelection(notification.id)"
                    />
                  </div>

                  <div class="notification-icon">
                    <el-icon
                      :size="24"
                      :color="getNotificationColor(notification.notification_type)"
                    >
                      <component :is="getNotificationIcon(notification.notification_type)" />
                    </el-icon>
                  </div>

                  <div class="notification-content">
                    <div class="notification-title">
                      {{ notification.title }}
                    </div>
                    <div class="notification-text">
                      {{ notification.content }}
                    </div>
                    <div class="notification-meta">
                      <span class="notification-time">{{
                        formatTime(notification.created_at)
                      }}</span>
                      <el-tag :type="getTypeTagType(notification.notification_type)" size="small">
                        {{ getTypeLabel(notification.notification_type) }}
                      </el-tag>
                    </div>
                  </div>

                  <div class="notification-actions">
                    <el-button
                      v-if="notification.status === 'unread'"
                      type="primary"
                      size="small"
                      text
                      aria-label="标记为已读"
                      @click.stop="handleMarkRead(notification)"
                    >
                      已读
                    </el-button>
                    <el-button
                      type="danger"
                      size="small"
                      text
                      :icon="Delete"
                      aria-label="删除通知"
                      @click.stop="handleDelete(notification.id)"
                    />
                  </div>

                  <div
                    v-if="notification.status === 'unread'"
                    class="unread-dot"
                    aria-hidden="true"
                  ></div>
                </div>
              </template>
            </VirtualScroll>

            <div v-if="hasMore" class="load-more">
              <el-button v-if="!loadingMore" text @click="loadMore">加载更多</el-button>
              <el-icon v-else class="is-loading"><Loading /></el-icon>
            </div>
          </template>
        </div>

        <div class="drawer-footer">
          <el-button text @click="goToNotificationCenter">
            <el-icon><List /></el-icon>
            查看全部通知
          </el-button>
          <el-button v-if="notifications.length > 0" type="danger" text @click="handleClearAll">
            <el-icon><Delete /></el-icon>
            清空通知
          </el-button>
        </div>
      </div>
    </el-drawer>

    <el-dialog v-model="showSettings" title="通知设置" width="400px" append-to-body>
      <el-form label-width="100px">
        <el-form-item label="通知类型">
          <el-checkbox-group v-model="notificationSettings.types">
            <el-checkbox label="audit">审核通知</el-checkbox>
            <el-checkbox label="system">系统通知</el-checkbox>
            <el-checkbox label="comment">评论通知</el-checkbox>
            <el-checkbox label="like">点赞通知</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item label="声音提示">
          <el-switch v-model="notificationSettings.sound" />
        </el-form-item>
        <el-form-item label="桌面通知">
          <el-switch v-model="notificationSettings.desktop" />
        </el-form-item>
        <el-form-item label="通知频率">
          <el-radio-group v-model="notificationSettings.frequency">
            <el-radio label="realtime">实时</el-radio>
            <el-radio label="hourly">每小时汇总</el-radio>
            <el-radio label="daily">每日汇总</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showSettings = false">取消</el-button>
        <el-button type="primary" @click="saveSettings">保存设置</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
  /* eslint-disable max-lines */
  import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
  import { useRouter } from 'vue-router'
  import { ElNotification, ElMessage, ElMessageBox } from 'element-plus'
  import {
    Bell,
    Delete,
    Setting,
    Refresh,
    List,
    Loading,
    ChatDotRound,
    Star,
    User,
    Document,
    Warning,
    InfoFilled,
  } from '@element-plus/icons-vue'
  import websocket from '@/utils/websocket'
  import { useAdminStore } from '@/stores/admin'
  import {
    getUnreadCount,
    getNotifications,
    markAsRead,
    markAllAsRead,
    batchMarkAsRead,
    deleteNotification,
    batchDeleteNotifications,
    clearAllNotifications,
  } from '@/api/notification'
  import VirtualScroll from '@/components/common/VirtualScroll.vue'
  import { resolveAdminNotificationTarget } from '@/utils/notification-routing'

  const router = useRouter()
  const adminStore = useAdminStore()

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

  const selectedIds = ref([])
  const focusedIndex = ref(-1)
  const notificationListRef = ref(null)
  const virtualScrollRef = ref(null)

  const undoQueue = ref([])
  const UNDO_TIMEOUT = 5000

  const showSettings = ref(false)
  const notificationSettings = ref({
    types: ['audit', 'system', 'comment', 'like'],
    sound: true,
    desktop: true,
    frequency: 'realtime',
  })

  const isAllSelected = computed({
    get: () => {
      return (
        notifications.value.length > 0 && selectedIds.value.length === notifications.value.length
      )
    },
    set: () => {},
  })

  const isIndeterminate = computed(() => {
    return selectedIds.value.length > 0 && selectedIds.value.length < notifications.value.length
  })

  const notificationIcons = {
    like: Star,
    comment: ChatDotRound,
    follow: User,
    system: InfoFilled,
    reply: ChatDotRound,
    subscribe: Bell,
    audit: Warning,
    moderation: Warning,
  }

  const notificationColors = {
    like: '#f56c6c',
    comment: '#409eff',
    follow: '#67c23a',
    system: '#909399',
    reply: '#409eff',
    subscribe: '#e6a23c',
    audit: '#f56c6c',
    moderation: '#e6a23c',
  }

  let pollingTimer = null
  // eslint-disable-next-line no-unused-vars
  let usePolling = false
  let abortController = null
  const WS_ENDPOINT = 'notifications'

  onMounted(() => {
    abortController = new AbortController()
    loadUnreadCount()
    initNotificationSystem()
    loadSettings()
  })

  onUnmounted(() => {
    if (abortController) {
      abortController.abort()
      abortController = null
    }
    cleanup()
  })

  function initNotificationSystem() {
    const token = adminStore.token
    if (token || adminStore.authMode === 'cookie') {
      try {
        const wsConnected = websocket.connect(token, WS_ENDPOINT)
        if (!wsConnected) {
          usePolling = true
          startPolling()
          return
        }

        websocket.on('connection.success', handleWsConnected, WS_ENDPOINT)
        websocket.on('notification.new', handleNewNotification, WS_ENDPOINT)
        websocket.on('notification.count', handleCountUpdate, WS_ENDPOINT)
        websocket.on('admin.moderation_alert', handleModerationAlert, WS_ENDPOINT)
        websocket.on('error', handleWsError, WS_ENDPOINT)
      } catch (error) {
        console.warn('WebSocket 连接失败，启用轮询模式', error)
        usePolling = true
        startPolling()
      }
    } else {
      usePolling = true
      startPolling()
    }
  }

  function handleWsConnected() {
    // eslint-disable-next-line no-console
    console.log('✅ 管理后台通知 WebSocket 连接成功')
    usePolling = false
    stopPolling()
  }

  function handleWsError(error) {
    console.warn('WebSocket 错误，切换到轮询模式', error)
    usePolling = true
    startPolling()
  }

  function startPolling() {
    if (pollingTimer) {
      return
    }
    pollingTimer = setInterval(loadUnreadCount, 30000)
  }

  function stopPolling() {
    if (pollingTimer) {
      clearInterval(pollingTimer)
      pollingTimer = null
    }
  }

  function handleModerationAlert(data) {
    // eslint-disable-next-line no-console
    console.log('🚨 收到审核提醒:', data)

    const moderationNotification = {
      id: Date.now(),
      type: 'moderation',
      notification_type: 'moderation',
      title: `审核提醒 - ${data.content_type}`,
      content: data.content_preview,
      ...data,
      status: 'unread',
      created_at: data.created_at || new Date().toISOString(),
    }

    handleNewNotification(moderationNotification)
  }

  function handleNewNotification(data) {
    // eslint-disable-next-line no-console
    console.log('📬 管理后台收到新通知:', data)

    const alreadyExists = notifications.value.some(n => n.id === data.id)
    if (drawerVisible.value && !alreadyExists) {
      notifications.value.unshift(data)
      total.value += 1
    }

    if (data.status !== 'read') {
      unreadCount.value += 1
    }

    if (data.type === 'moderation') {
      showModerationNotification(data)
    } else {
      showInAppNotification(data)
    }
  }

  function showModerationNotification(notification) {
    const riskLevelMap = {
      LOW: { type: 'info', label: '低风险' },
      MEDIUM: { type: 'warning', label: '中风险' },
      HIGH: { type: 'warning', label: '高风险' },
      CRITICAL: { type: 'error', label: '严重' },
    }
    const riskInfo = riskLevelMap[notification.risk_level] || {
      type: 'warning',
      label: '未知',
    }

    const contentTypeMap = {
      blog: '博客',
      comment: '评论',
      dynamic: '动态',
      text: '文本',
    }
    const contentTypeLabel = contentTypeMap[notification.content_type] || notification.content_type

    ElNotification({
      title: `🚨 审核提醒 - ${contentTypeLabel}`,
      message: `用户: ${notification.username}\n风险: ${riskInfo.label}\n敏感词: ${notification.detected_words?.join(', ') || '无'}`,
      type: riskInfo.type,
      duration: 0,
      position: 'top-right',
      customClass: 'moderation-notification',
      onClick: () => {
        handleNotificationClick(notification)
      },
    })
  }

  function handleCountUpdate(data) {
    // eslint-disable-next-line no-console
    console.log('🔢 未读数更新:', data.count)
    unreadCount.value = data.count
  }

  function showInAppNotification(notification) {
    ElNotification({
      title: notification.title,
      message: notification.content,
      type: getNotificationType(notification.notification_type),
      duration: 5000,
      position: 'bottom-right',
      onClick: () => {
        handleNotificationClick(notification)
      },
    })
  }

  async function loadUnreadCount() {
    if (!abortController?.signal) {
      return
    }

    try {
      const response = await getUnreadCount(abortController.signal)
      unreadCount.value = response.count || 0
    } catch (error) {
      if (error.name !== 'CanceledError' && !error.message?.includes('ERR_ABORTED')) {
        console.error('加载未读数量失败:', error)
      }
    }
  }

  async function loadNotifications() {
    if (!abortController?.signal) {
      return
    }

    loading.value = true
    currentPage.value = 1

    try {
      const params = {
        page: currentPage.value,
        page_size: pageSize.value,
      }

      if (activeTab.value === 'unread') {
        params.status = 'unread'
      } else if (activeTab.value !== 'all') {
        params.type = activeTab.value
      }

      const response = await getNotifications(params, abortController.signal)
      notifications.value = response.items || []
      total.value = response.total || 0
      unreadCount.value = response.unread_count || 0
    } catch (error) {
      if (error.name !== 'CanceledError' && !error.message?.includes('ERR_ABORTED')) {
        console.error('加载通知失败:', error)
        ElMessage.error('加载通知失败')
      }
    } finally {
      loading.value = false
    }
  }

  async function loadMore() {
    if (loadingMore.value || !hasMore.value || !abortController?.signal) {
      return
    }

    loadingMore.value = true
    currentPage.value++

    try {
      const params = {
        page: currentPage.value,
        page_size: pageSize.value,
      }

      if (activeTab.value === 'unread') {
        params.status = 'unread'
      } else if (activeTab.value !== 'all') {
        params.type = activeTab.value
      }

      const response = await getNotifications(params, abortController.signal)
      notifications.value = [...notifications.value, ...(response.items || [])]
    } catch (error) {
      if (error.name !== 'CanceledError') {
        console.error('加载更多失败:', error)
      }
      currentPage.value--
    } finally {
      loadingMore.value = false
    }
  }

  function handleVirtualScrollEnd() {
    if (hasMore.value && !loadingMore.value) {
      loadMore()
    }
  }

  function toggleNotifications() {
    /* eslint-disable no-console */
    console.log('🔔 [NotificationBell] 点击通知按钮')
    console.log('🔔 [NotificationBell] 当前 drawerVisible:', drawerVisible.value)
    console.log('🔔 [NotificationBell] notifications 数量:', notifications.value.length)
    console.log('🔔 [NotificationBell] unreadCount:', unreadCount.value)

    drawerVisible.value = !drawerVisible.value

    console.log('🔔 [NotificationBell] 切换后 drawerVisible:', drawerVisible.value)
    /* eslint-enable no-console */
  }

  function handleDrawerOpen() {
    /* eslint-disable no-console */
    console.log('🔔 [NotificationBell] Drawer 打开')
    /* eslint-enable no-console */
    loadNotifications()
    focusedIndex.value = -1
    nextTick(() => {
      notificationListRef.value?.focus()
    })
  }

  function handleDrawerClose() {
    // eslint-disable-next-line no-console
    console.log('🔔 [NotificationBell] Drawer 关闭')
    selectedIds.value = []
    focusedIndex.value = -1
  }

  function handleTabChange() {
    currentPage.value = 1
    selectedIds.value = []
    loadNotifications()
  }

  function handleSelectAll(val) {
    selectedIds.value = val ? notifications.value.map(n => n.id) : []
  }

  function isSelected(notificationId) {
    return selectedIds.value.includes(notificationId)
  }

  function toggleSelection(notificationId) {
    const index = selectedIds.value.indexOf(notificationId)
    if (index === -1) {
      selectedIds.value.push(notificationId)
    } else {
      selectedIds.value.splice(index, 1)
    }
  }

  async function handleNotificationClick(notification) {
    if (notification.status === 'unread') {
      await handleMarkRead(notification)
    }

    drawerVisible.value = false

    const target = resolveAdminNotificationTarget(notification)
    if (!target) {
      return
    }

    if (/^https?:\/\//i.test(target)) {
      window.open(target, '_blank', 'noopener')
      return
    }
    router.push(target)
  }

  async function handleMarkRead(notification) {
    try {
      await markAsRead(notification.id)
      notification.status = 'read'
      unreadCount.value = Math.max(0, unreadCount.value - 1)
    } catch (error) {
      console.error('标记已读失败:', error)
    }
  }

  async function handleMarkAllRead() {
    try {
      await markAllAsRead()
      notifications.value.forEach(n => {
        n.status = 'read'
      })
      unreadCount.value = 0
      ElMessage.success('已全部标记为已读')
    } catch (error) {
      console.error('操作失败:', error)
      ElMessage.error('操作失败')
    }
  }

  async function handleBatchMarkRead() {
    if (selectedIds.value.length === 0) {
      return
    }

    try {
      const response = await batchMarkAsRead(selectedIds.value)
      notifications.value.forEach(n => {
        if (selectedIds.value.includes(n.id)) {
          n.status = 'read'
        }
      })
      unreadCount.value = Math.max(0, unreadCount.value - response.updated_count)
      selectedIds.value = []
      ElMessage.success(`已标记 ${response.updated_count} 条通知为已读`)
    } catch (error) {
      console.error('批量标记失败:', error)
      ElMessage.error('批量标记失败')
    }
  }

  function handleDelete(notificationId) {
    const notification = notifications.value.find(n => n.id === notificationId)
    if (!notification) {
      return
    }

    const wasUnread = notification.status === 'unread'
    const notificationIndex = notifications.value.findIndex(n => n.id === notificationId)

    notifications.value = notifications.value.filter(n => n.id !== notificationId)
    total.value = Math.max(0, total.value - 1)
    if (wasUnread) {
      unreadCount.value = Math.max(0, unreadCount.value - 1)
    }
    selectedIds.value = selectedIds.value.filter(id => id !== notificationId)

    const undoItem = {
      id: Date.now(),
      type: 'delete',
      notificationId,
      notification,
      notificationIndex,
      wasUnread,
    }

    undoQueue.value.push(undoItem)

    ElMessage({
      message: '已删除通知',
      type: 'success',
      duration: UNDO_TIMEOUT,
      showClose: true,
      action: {
        text: '撤销',
        handler: () => handleUndo(undoItem.id),
      },
    })

    setTimeout(() => {
      const index = undoQueue.value.findIndex(item => item.id === undoItem.id)
      if (index !== -1) {
        undoQueue.value.splice(index, 1)
        deleteNotification(notificationId).catch(() => {})
      }
    }, UNDO_TIMEOUT)
  }

  function handleBatchDelete() {
    if (selectedIds.value.length === 0) {
      return
    }

    const deletedNotifications = notifications.value.filter(n => selectedIds.value.includes(n.id))
    if (deletedNotifications.length === 0) {
      return
    }

    const deletedUnread = deletedNotifications.filter(n => n.status === 'unread').length
    const deletedIds = [...selectedIds.value]

    notifications.value = notifications.value.filter(n => !deletedIds.includes(n.id))
    total.value = Math.max(0, total.value - deletedNotifications.length)
    unreadCount.value = Math.max(0, unreadCount.value - deletedUnread)
    selectedIds.value = []

    const undoItem = {
      id: Date.now(),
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

    setTimeout(async () => {
      const index = undoQueue.value.findIndex(item => item.id === undoItem.id)
      if (index !== -1) {
        undoQueue.value.splice(index, 1)
        try {
          await batchDeleteNotifications(deletedIds)
        } catch (error) {
          console.error('批量删除失败:', error)
        }
      }
    }, UNDO_TIMEOUT)
  }

  async function handleClearAll() {
    try {
      await ElMessageBox.confirm('确定要清空所有通知吗？此操作不可恢复！', '警告', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      await clearAllNotifications()
      notifications.value = []
      total.value = 0
      unreadCount.value = 0
      selectedIds.value = []
      ElMessage.success('已清空所有通知')
    } catch (error) {
      if (error !== 'cancel') {
        console.error('清空失败:', error)
      }
    }
  }

  function handleUndo(undoId) {
    const index = undoQueue.value.findIndex(item => item.id === undoId)
    if (index === -1) {
      return
    }

    const undoItem = undoQueue.value[index]
    undoQueue.value.splice(index, 1)

    if (undoItem.type === 'delete') {
      notifications.value.splice(undoItem.notificationIndex, 0, undoItem.notification)
      total.value++
      if (undoItem.wasUnread) {
        unreadCount.value++
      }
      ElMessage.success('已撤销删除')
    } else if (undoItem.type === 'batch_delete') {
      undoItem.notifications.forEach(notification => {
        notifications.value.unshift(notification)
      })
      total.value += undoItem.notifications.length
      unreadCount.value += undoItem.deletedUnread
      ElMessage.success(`已撤销删除 ${undoItem.notifications.length} 条通知`)
    }
  }

  function loadSettings() {
    const saved = localStorage.getItem('admin_notification_settings')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        notificationSettings.value = { ...notificationSettings.value, ...parsed }
      } catch (e) {
        console.warn('加载通知设置失败:', e)
      }
    }
  }

  function saveSettings() {
    localStorage.setItem('admin_notification_settings', JSON.stringify(notificationSettings.value))
    showSettings.value = false
    ElMessage.success('设置已保存')
  }

  function handleKeydown(event) {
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
        drawerVisible.value = false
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

  function goToNotificationCenter() {
    drawerVisible.value = false
    router.push('/notifications')
  }

  function getNotificationIcon(type) {
    return notificationIcons[type] || Document
  }

  function getNotificationColor(type) {
    return notificationColors[type] || '#909399'
  }

  function getNotificationType(type) {
    const typeMap = {
      like: 'success',
      comment: 'info',
      follow: 'success',
      system: 'info',
      audit: 'warning',
      moderation: 'warning',
    }
    return typeMap[type] || 'info'
  }

  function getTypeTagType(type) {
    const typeMap = {
      like: 'danger',
      comment: 'primary',
      follow: 'success',
      system: 'info',
      reply: 'primary',
      subscribe: 'warning',
      audit: 'danger',
      moderation: 'warning',
    }
    return typeMap[type] || 'info'
  }

  function getTypeLabel(type) {
    const labelMap = {
      like: '点赞',
      comment: '评论',
      follow: '关注',
      system: '系统',
      reply: '回复',
      subscribe: '订阅',
      audit: '审核',
      moderation: '审核',
    }
    return labelMap[type] || '通知'
  }

  function formatTime(timestamp) {
    if (!timestamp) {
      return ''
    }

    const date = new Date(timestamp)
    const now = new Date()
    const diff = now - date

    if (diff < 60000) {
      return '刚刚'
    }
    if (diff < 3600000) {
      return `${Math.floor(diff / 60000)}分钟前`
    }
    if (diff < 86400000) {
      return `${Math.floor(diff / 3600000)}小时前`
    }
    if (diff < 604800000) {
      return `${Math.floor(diff / 86400000)}天前`
    }

    return date.toLocaleDateString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  function cleanup() {
    stopPolling()
    websocket.off('connection.success', handleWsConnected, WS_ENDPOINT)
    websocket.off('notification.new', handleNewNotification, WS_ENDPOINT)
    websocket.off('notification.count', handleCountUpdate, WS_ENDPOINT)
    websocket.off('admin.moderation_alert', handleModerationAlert, WS_ENDPOINT)
    websocket.off('error', handleWsError, WS_ENDPOINT)
  }

  defineExpose({
    refresh: loadUnreadCount,
  })
</script>

<style scoped lang="scss">
  .notification-bell {
    position: relative;

    .el-button {
      transition: all 0.3s ease;

      &.has-unread {
        animation: bell-ring 2s ease-in-out infinite;
      }

      &:hover {
        transform: scale(1.1);
      }

      &:focus-visible {
        outline: 2px solid var(--el-color-primary);
        outline-offset: 2px;
      }
    }
  }

  @keyframes bell-ring {
    0%,
    100% {
      transform: rotate(0deg);
    }
    10%,
    30% {
      transform: rotate(-10deg);
    }
    20%,
    40% {
      transform: rotate(10deg);
    }
  }

  .drawer-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;

    .header-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .drawer-title {
      font-size: 18px;
      font-weight: 600;
      margin: 0;
    }

    .header-actions {
      display: flex;
      gap: 8px;
    }
  }

  .notification-drawer-content {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .notification-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 0;
    border-bottom: 1px solid var(--el-border-color-lighter);

    .toolbar-right {
      display: flex;
      gap: 8px;
    }
  }

  .notification-tabs {
    :deep(.el-tabs__header) {
      margin-bottom: 0;
    }

    :deep(.el-tabs__nav-wrap)::after {
      display: none;
    }
  }

  .notification-list {
    flex: 1;
    overflow-y: auto;
    padding: 12px 0;
    outline: none;

    &:focus-visible {
      outline: none;
    }
  }

  .notification-item {
    display: flex;
    align-items: flex-start;
    padding: 16px;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.3s ease;
    position: relative;
    margin-bottom: 8px;
    background: var(--el-fill-color-lighter);
    width: calc(100% - 16px);
    margin-left: 8px;

    &:hover {
      background: var(--el-fill-color);
      transform: translateX(4px);
    }

    &:focus-visible {
      outline: 2px solid var(--el-color-primary);
      outline-offset: -2px;
    }

    &.unread {
      background: var(--el-color-primary-light-9);
      border-left: 3px solid var(--el-color-primary);
    }

    &.selected {
      background: var(--el-color-primary-light-8);
    }
  }

  .notification-checkbox {
    margin-right: 12px;
    margin-top: 4px;
  }

  .notification-icon {
    flex-shrink: 0;
    margin-right: 12px;
    margin-top: 4px;
  }

  .notification-content {
    flex: 1;
    min-width: 0;

    .notification-title {
      font-weight: 500;
      font-size: 14px;
      color: var(--el-text-color-primary);
      margin-bottom: 4px;
      line-height: 1.4;
    }

    .notification-text {
      font-size: 13px;
      color: var(--el-text-color-regular);
      line-height: 1.5;
      margin-bottom: 8px;
      overflow: hidden;
      text-overflow: ellipsis;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }

    .notification-meta {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .notification-time {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  .notification-actions {
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-left: 12px;
  }

  .unread-dot {
    position: absolute;
    top: 20px;
    right: 16px;
    width: 8px;
    height: 8px;
    background-color: var(--el-color-primary);
    border-radius: 50%;
  }

  .load-more {
    display: flex;
    justify-content: center;
    padding: 16px 0;
  }

  .drawer-footer {
    display: flex;
    justify-content: space-between;
    padding: 16px 0;
    border-top: 1px solid var(--el-border-color-lighter);
  }

  .loading-state,
  .empty-state {
    padding: 40px 0;
  }

  @media (max-width: 480px) {
    .notification-item {
      flex-wrap: wrap;
    }

    .notification-actions {
      width: 100%;
      flex-direction: row;
      margin-left: 0;
      margin-top: 12px;
      justify-content: flex-end;
    }
  }
</style>
