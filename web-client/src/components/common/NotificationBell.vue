<template>
  <div class="notification-bell" role="region" aria-label="通知中心">
    <el-badge :value="unreadCount" :hidden="unreadCount === 0" :max="99">
      <el-button
        circle
        @click="toggleNotifications"
        :class="{ 'has-unread': unreadCount > 0 }"
        :aria-label="`通知${unreadCount > 0 ? `，${unreadCount}条未读` : ''}`"
        aria-haspopup="dialog"
        :aria-expanded="drawerVisible"
      >
        <el-icon>
          <Bell />
        </el-icon>
      </el-button>
    </el-badge>

    <el-drawer
      v-model="drawerVisible"
      title="通知中心"
      direction="rtl"
      size="420px"
      :with-header="true"
      :modal="true"
      :lock-scroll="true"
      append-to-body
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
            <el-tag v-if="unreadCount > 0"
type="danger"
size="small"
effect="dark">
              {{ unreadCount }} 条未读
            </el-tag>
          </div>
          <div class="header-actions">
            <el-tooltip content="通知设置" placement="bottom">
              <el-button circle size="small" @click="showSettings = true">
                <el-icon><Setting /></el-icon>
              </el-button>
            </el-tooltip>
            <el-tooltip content="刷新" placement="bottom">
              <el-button circle
size="small"
:loading="loading"
@click="loadNotifications">
                <el-icon><Refresh /></el-icon>
              </el-button>
            </el-tooltip>
          </div>
        </div>
      </template>

      <div class="notification-drawer-content" ref="drawerContent">
        <div class="notification-toolbar" role="toolbar" aria-label="通知操作工具栏">
          <div class="toolbar-left">
            <el-checkbox
              v-if="notifications.length > 0"
              v-model="isAllSelected"
              :indeterminate="isIndeterminate"
              @change="handleSelectAll"
              aria-label="全选"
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
          <el-tab-pane label="点赞" name="like" />
          <el-tab-pane label="评论" name="comment" />
          <el-tab-pane label="关注" name="follow" />
          <el-tab-pane label="系统" name="system" />
        </el-tabs>

        <div class="notification-search">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索通知..."
            :prefix-icon="Search"
            clearable
            size="small"
            @input="handleSearchDebounced"
          />
        </div>

        <div
          v-if="!useVirtualScroll"
          class="notification-list"
          ref="notificationListRef"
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
            <div
              v-for="(notification, index) in notifications"
              :key="notification.id"
              class="notification-item"
              :class="{
                unread: notification.status === 'unread',
                selected: selectedIds.includes(notification.id),
              }"
              role="listitem"
              :tabindex="index === focusedIndex ? 0 : -1"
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
                <el-icon :size="24" :color="getNotificationColor(notification.notification_type)">
                  <component :is="getNotificationIcon(notification.notification_type)" />
                </el-icon>
              </div>

              <div class="notification-content">
                <div class="notification-title">{{ notification.title }}</div>
                <div class="notification-text">{{ notification.content }}</div>
                <div class="notification-meta">
                  <span class="notification-time">{{ formatTime(notification.created_at) }}</span>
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
                  @click.stop="handleMarkRead(notification)"
                  aria-label="标记为已读"
                >
                  已读
                </el-button>
                <el-button
                  type="danger"
                  size="small"
                  text
                  @click.stop="handleDelete(notification.id)"
                  aria-label="删除通知"
                >
                  <el-icon><Delete /></el-icon>
                </el-button>
              </div>

              <div
                v-if="notification.status === 'unread'"
                class="unread-dot"
                aria-hidden="true"
              ></div>
            </div>

            <div v-if="hasMore" class="load-more" ref="loadMoreRef">
              <el-button v-if="!loadingMore" text @click="loadMore">加载更多</el-button>
              <el-icon v-else class="is-loading"><Loading /></el-icon>
            </div>
          </template>
        </div>

        <VirtualScroll
          v-else
          ref="virtualScrollRef"
          :items="notifications"
          :item-height="80"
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
                <el-icon :size="24" :color="getNotificationColor(notification.notification_type)">
                  <component :is="getNotificationIcon(notification.notification_type)" />
                </el-icon>
              </div>

              <div class="notification-content">
                <div class="notification-title">{{ notification.title }}</div>
                <div class="notification-text">{{ notification.content }}</div>
                <div class="notification-meta">
                  <span class="notification-time">{{ formatTime(notification.created_at) }}</span>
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
                  @click.stop="handleMarkRead(notification)"
                  aria-label="标记为已读"
                >
                  已读
                </el-button>
                <el-button
                  type="danger"
                  size="small"
                  text
                  :icon="Delete"
                  @click.stop="handleDelete(notification.id)"
                  aria-label="删除通知"
                />
              </div>

              <div
                v-if="notification.status === 'unread'"
                class="unread-dot"
                aria-hidden="true"
              ></div>
            </div>
          </template>
          <template #empty>
            <el-empty description="暂无通知" :image-size="120" />
          </template>
        </VirtualScroll>

        <div class="drawer-footer">
          <el-button text @click="goToNotificationCenter">
            <el-icon><List /></el-icon>
            查看全部通知
          </el-button>
          <el-button v-if="notifications.length > 0"
type="danger"
text
@click="handleClearAll">
            <el-icon><Delete /></el-icon>
            清空通知
          </el-button>
        </div>
      </div>
    </el-drawer>

    <el-dialog v-model="showSettings"
title="通知设置"
width="400px"
append-to-body>
      <el-form label-width="100px">
        <el-form-item label="通知类型">
          <el-checkbox-group v-model="notificationSettings.types">
            <el-checkbox label="like">点赞通知</el-checkbox>
            <el-checkbox label="comment">评论通知</el-checkbox>
            <el-checkbox label="follow">关注通知</el-checkbox>
            <el-checkbox label="system">系统通知</el-checkbox>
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
  Search,
} from '@element-plus/icons-vue'
import websocket from '@/utils/websocket'
import { useAuthStore } from '@/stores/auth'
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  batchMarkAsRead,
  deleteNotification,
  batchDeleteNotifications,
  clearAllNotifications,
} from '@/api/notification'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'
import VirtualScroll from './VirtualScroll.vue'

const router = useRouter()
const authStore = useAuthStore()
const NOTIFICATION_ENDPOINT = 'notifications'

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
let searchDebounceTimer = null

const showSettings = ref(false)
const notificationSettings = ref({
  types: ['like', 'comment', 'follow', 'system'],
  sound: true,
  desktop: true,
  frequency: 'realtime',
})

const undoQueue = ref([])
const UNDO_TIMEOUT = 5000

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
  answer: ChatDotRound,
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
  answer: '#409eff',
  subscribe: '#e6a23c',
  audit: '#f56c6c',
  moderation: '#e6a23c',
}

let pollingTimer = null
let usePolling = false
let abortController = null
let notificationQueue = []
let queueProcessTimer = null
const QUEUE_PROCESS_DELAY = 500
const MAX_QUEUE_SIZE = 10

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
  if (queueProcessTimer) {
    clearTimeout(queueProcessTimer)
    queueProcessTimer = null
  }
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer)
    searchDebounceTimer = null
  }
  cleanup()
})

function initNotificationSystem() {
  if (authStore.token) {
    try {
      websocket.connect(authStore.token, NOTIFICATION_ENDPOINT)
      websocket.on('connection.success', handleWsConnected, NOTIFICATION_ENDPOINT)
      websocket.on('notification.new', handleNewNotification, NOTIFICATION_ENDPOINT)
      websocket.on('notification.count', handleCountUpdate, NOTIFICATION_ENDPOINT)
      websocket.on('error', handleWsError, NOTIFICATION_ENDPOINT)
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
  console.log('✅ 通知 WebSocket 连接成功')
  usePolling = false
  stopPolling()
}

function handleWsError(error) {
  console.warn('WebSocket 错误，切换到轮询模式', error)
  usePolling = true
  startPolling()
}

function startPolling() {
  if (pollingTimer) return
  pollingTimer = setInterval(loadUnreadCount, 30000)
}

function stopPolling() {
  if (pollingTimer) {
    clearInterval(pollingTimer)
    pollingTimer = null
  }
}

function handleNewNotification(data) {
  console.log('📬 收到新通知:', data)

  notificationQueue.push(data)

  if (notificationQueue.length >= MAX_QUEUE_SIZE) {
    processNotificationQueue()
    return
  }

  if (queueProcessTimer) {
    clearTimeout(queueProcessTimer)
  }

  queueProcessTimer = setTimeout(() => {
    processNotificationQueue()
  }, QUEUE_PROCESS_DELAY)
}

function processNotificationQueue() {
  if (notificationQueue.length === 0) return

  const notificationsToProcess = [...notificationQueue]
  notificationQueue = []
  queueProcessTimer = null

  if (notificationsToProcess.length === 1) {
    const data = notificationsToProcess[0]
    if (drawerVisible.value) {
      notifications.value.unshift(data)
    }
    unreadCount.value++

    if (notificationSettings.value.sound) {
      playNotificationSound()
    }

    if (notificationSettings.value.desktop && Notification.permission === 'granted') {
      showDesktopNotification(data)
    }

    showInAppNotification(data)
  } else {
    if (drawerVisible.value) {
      notifications.value.unshift(...notificationsToProcess)
    }
    unreadCount.value += notificationsToProcess.length

    if (notificationSettings.value.sound) {
      playNotificationSound()
    }

    if (notificationSettings.value.desktop && Notification.permission === 'granted') {
      showDesktopNotification({
        title: `${notificationsToProcess.length} 条新通知`,
        content: `您收到了 ${notificationsToProcess.length} 条新通知`,
        id: 'batch',
      })
    }

    showInAppNotification({
      title: `${notificationsToProcess.length} 条新通知`,
      content: `您收到了 ${notificationsToProcess.length} 条新通知`,
      notification_type: 'system',
    })
  }
}

function handleCountUpdate(data) {
  console.log('🔢 未读数更新:', data.count)
  unreadCount.value = data.count
}

function playNotificationSound() {
  try {
    const audio = new Audio('/sounds/notification.mp3')
    audio.volume = 0.5
    audio.play().catch(() => {})
  } catch (error) {
    console.warn('播放通知声音失败:', error)
  }
}

function showDesktopNotification(notification) {
  if (Notification.permission !== 'granted') return

  new Notification(notification.title, {
    body: notification.content,
    icon: '/favicon.ico',
    tag: `notification-${notification.id}`,
  })
}

function showInAppNotification(notification) {
  ElNotification({
    title: notification.title,
    message: notification.content,
    type: getNotificationType(notification.notification_type),
    duration: 5000,
    onClick: () => {
      handleNotificationClick(notification)
    },
  })
}

async function loadUnreadCount() {
  if (!abortController?.signal) return

  try {
    const response = await getUnreadCount(abortController.signal)
    if (isSuccess(response)) {
      const data = getData(response)
      unreadCount.value = data.count
    }
  } catch (error) {
    if (error.name !== 'CanceledError' && !error.message?.includes('ERR_ABORTED')) {
      console.error('加载未读数量失败:', error)
    }
  }
}

async function loadNotifications() {
  console.log('🔔 [NotificationBell] 开始加载通知')
  console.log('🔔 [NotificationBell] 当前标签页:', activeTab.value)
  console.log('🔔 [NotificationBell] 当前页码:', currentPage.value)

  if (!abortController?.signal) {
    console.warn('🔔 [NotificationBell] 没有 abortController，取消加载')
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

    if (searchKeyword.value.trim()) {
      params.search = searchKeyword.value.trim()
    }

    console.log('🔔 [NotificationBell] 请求参数:', params)

    const response = await getNotifications(params, abortController.signal)
    console.log('🔔 [NotificationBell] API响应:', response)

    if (isSuccess(response)) {
      const data = getData(response)
      console.log('🔔 [NotificationBell] 通知数据:', data)
      notifications.value = data.items || []
      total.value = data.total || 0
      unreadCount.value = data.unread_count || 0
      console.log('🔔 [NotificationBell] 加载完成，通知数量:', notifications.value.length)
    } else {
      console.error('🔔 [NotificationBell] API请求失败:', response)
    }
  } catch (error) {
    if (error.name !== 'CanceledError' && !error.message?.includes('ERR_ABORTED')) {
      console.error('🔔 [NotificationBell] 加载通知失败:', error)
      ElMessage.error('加载通知失败')
    }
  } finally {
    loading.value = false
    console.log('🔔 [NotificationBell] 加载结束，loading状态:', loading.value)
  }
}

async function loadMore() {
  if (loadingMore.value || !hasMore.value || !abortController?.signal) return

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
    if (isSuccess(response)) {
      const data = getData(response)
      notifications.value = [...notifications.value, ...(data.items || [])]
    }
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
  console.log('🔔 [NotificationBell] 点击通知按钮')
  console.log('🔔 [NotificationBell] 当前 drawerVisible:', drawerVisible.value)
  console.log('🔔 [NotificationBell] 通知数量:', notifications.value.length)
  console.log('🔔 [NotificationBell] 未读数量:', unreadCount.value)

  drawerVisible.value = !drawerVisible.value

  console.log('🔔 [NotificationBell] 切换后 drawerVisible:', drawerVisible.value)
}

function handleDrawerOpen() {
  console.log('🔔 [NotificationBell] Drawer 打开事件触发')
  loadNotifications()
  focusedIndex.value = -1
  nextTick(() => {
    console.log('🔔 [NotificationBell] 尝试聚焦通知列表')
    notificationListRef.value?.focus()
  })
}

function handleDrawerClose() {
  selectedIds.value = []
  focusedIndex.value = -1
}

function handleTabChange() {
  currentPage.value = 1
  selectedIds.value = []
  loadNotifications()
}

function handleSearchDebounced() {
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer)
  }

  searchDebounceTimer = setTimeout(() => {
    loadNotifications()
  }, 300)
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

  if (notification.link) {
    router.push(notification.link)
  } else {
    ElMessage.warning('该通知暂无跳转链接')
  }
}

async function handleMarkRead(notification) {
  try {
    const response = await markAsRead(notification.id)
    if (isSuccess(response)) {
      notification.status = 'read'
      unreadCount.value = Math.max(0, unreadCount.value - 1)
    }
  } catch (error) {
    console.error('标记已读失败:', error)
  }
}

async function handleMarkAllRead() {
  try {
    const response = await markAllAsRead()
    if (isSuccess(response)) {
      notifications.value.forEach(n => {
        n.status = 'read'
      })
      unreadCount.value = 0
      ElMessage.success('已全部标记为已读')
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    console.error('操作失败:', error)
    ElMessage.error('操作失败')
  }
}

async function handleBatchMarkRead() {
  if (selectedIds.value.length === 0) return

  try {
    const response = await batchMarkAsRead(selectedIds.value)
    if (isSuccess(response)) {
      const data = getData(response)
      notifications.value.forEach(n => {
        if (selectedIds.value.includes(n.id)) {
          n.status = 'read'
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

async function handleDelete(notificationId) {
  const notification = notifications.value.find(n => n.id === notificationId)
  if (!notification) return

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

async function handleBatchDelete() {
  if (selectedIds.value.length === 0) return

  const deletedNotifications = notifications.value.filter(n => selectedIds.value.includes(n.id))
  if (deletedNotifications.length === 0) return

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

    const response = await clearAllNotifications()
    if (isSuccess(response)) {
      notifications.value = []
      total.value = 0
      unreadCount.value = 0
      selectedIds.value = []
      ElMessage.success('已清空所有通知')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('清空失败:', error)
    }
  }
}

function handleUndo(undoId) {
  const index = undoQueue.value.findIndex(item => item.id === undoId)
  if (index === -1) return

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
    warning: 'warning',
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
    answer: 'primary',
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
    answer: '回答',
    subscribe: '订阅',
    audit: '审核',
    moderation: '审核',
  }
  return labelMap[type] || '通知'
}

function formatTime(timestamp) {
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

function loadSettings() {
  const saved = localStorage.getItem('notification_settings')
  if (saved) {
    try {
      notificationSettings.value = JSON.parse(saved)
    } catch (e) {
      console.warn('加载通知设置失败:', e)
    }
  }

  if (notificationSettings.value.desktop && Notification.permission === 'default') {
    Notification.requestPermission()
  }
}

function saveSettings() {
  localStorage.setItem('notification_settings', JSON.stringify(notificationSettings.value))
  showSettings.value = false
  ElMessage.success('设置已保存')
}

function cleanup() {
  stopPolling()
  websocket.off('connection.success', null, NOTIFICATION_ENDPOINT)
  websocket.off('notification.new', null, NOTIFICATION_ENDPOINT)
  websocket.off('notification.count', null, NOTIFICATION_ENDPOINT)
  websocket.off('error', null, NOTIFICATION_ENDPOINT)
  websocket.disconnect(NOTIFICATION_ENDPOINT)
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

    :deep(.el-drawer) {
      z-index: 9999 !important;
    }

    :deep(.el-drawer__body) {
      padding: 0;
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

  .notification-search {
    padding: 8px 16px;
    border-bottom: 1px solid var(--el-border-color-lighter);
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
