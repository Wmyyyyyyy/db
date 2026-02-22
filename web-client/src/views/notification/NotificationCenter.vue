<template>
  <div class="notification-center min-h-screen bg-background pt-16">
    <div class="container-responsive py-8 md:py-10">
      <div class="flex justify-between items-center mb-8">
        <div>
          <h1 class="text-4xl font-bold font-serif text-foreground mb-2">通知中心</h1>
          <p class="text-lg text-muted-foreground">及时了解最新动态</p>
        </div>
        <div class="flex gap-3">
          <el-button v-if="selectedIds.length > 0" type="primary" @click="handleBatchMarkRead">
            标记已读 ({{ selectedIds.length }})
          </el-button>
          <el-button v-if="selectedIds.length > 0"
type="danger"
plain
@click="handleBatchDelete">
            删除 ({{ selectedIds.length }})
          </el-button>
          <el-button v-if="notifications.length > 0 && unreadCount > 0" @click="handleMarkAllRead">
            全部已读
          </el-button>
          <el-button v-if="notifications.length > 0"
type="danger"
plain
@click="handleClearAll">
            清空通知
          </el-button>
        </div>
      </div>

      <div
        class="bg-card rounded-xl shadow-sm border border-border p-6 mb-6 transition-shadow duration-300 ease-in-out hover:shadow-lg"
      >
        <div class="flex justify-between items-center mb-4">
          <el-tabs v-model="activeTab" @tab-change="handleTabChange">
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

          <el-checkbox
            v-if="notifications.length > 0"
            v-model="isAllSelected"
            :indeterminate="isIndeterminate"
            @change="handleSelectAll"
          >
            全选
          </el-checkbox>
        </div>
      </div>

      <div
        class="notification-list space-y-3"
        ref="notificationListRef"
        role="list"
        aria-label="通知列表"
        tabindex="0"
        @keydown="handleKeydown"
      >
        <div
          v-if="loading && notifications.length === 0"
          class="bg-card rounded-xl shadow-sm border border-border p-8"
        >
          <el-skeleton :rows="5" animated />
        </div>

        <div
          v-else-if="notifications.length === 0"
          class="bg-card rounded-xl shadow-sm border border-border p-12"
        >
          <el-empty description="暂无通知" />
        </div>

        <template v-else>
          <div
            v-for="(notification, index) in notifications"
            :key="notification.id"
            class="notification-card bg-card rounded-xl shadow-sm border transition-all duration-300 ease-in-out cursor-pointer hover:shadow-lg"
            :class="{
              'border-primary bg-primary/5': notification.status === 'unread',
              'border-border hover:border-primary/30': notification.status === 'read',
              'ring-2 ring-primary': selectedIds.includes(notification.id),
            }"
            role="listitem"
            :tabindex="index === focusedIndex ? 0 : -1"
            :aria-selected="selectedIds.includes(notification.id)"
            :aria-label="`${notification.status === 'unread' ? '未读：' : ''}${notification.title}`"
            @click="handleNotificationClick(notification)"
          >
            <div class="flex items-start gap-4 p-5">
              <div class="notification-checkbox flex-shrink-0" @click.stop>
                <el-checkbox
                  v-model="selectedIds"
                  :label="notification.id"
                  :aria-label="`选择通知：${notification.title}`"
                />
              </div>

              <div class="flex-shrink-0">
                <el-avatar
                  v-if="notification.sender"
                  :src="notification.sender.avatar"
                  :size="48"
                  class="ring-2 ring-border"
                >
                  {{ notification.sender.username[0] }}
                </el-avatar>
                <el-avatar v-else :size="48" class="ring-2 ring-border">
                  <el-icon><Bell /></el-icon>
                </el-avatar>
              </div>

              <div class="flex-1 min-w-0">
                <div class="flex items-start justify-between gap-4">
                  <div class="flex-1">
                    <h3 class="text-base font-medium text-foreground mb-1">
                      {{ notification.title }}
                    </h3>
                    <p
                      v-if="notification.content"
                      class="text-sm text-muted-foreground mb-2 line-clamp-2"
                    >
                      {{ notification.content }}
                    </p>
                    <div class="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{{ formatTime(notification.created_at) }}</span>
                      <el-tag
                        :type="getTypeTagType(notification.notification_type)"
                        size="small"
                        effect="plain"
                      >
                        {{ getTypeLabel(notification.notification_type) }}
                      </el-tag>
                      <span
                        v-if="notification.status === 'unread'"
                        class="inline-flex items-center px-2 py-0.5 bg-primary text-primary-foreground rounded-full font-medium"
                      >
                        未读
                      </span>
                    </div>
                  </div>

                  <div class="flex gap-2 flex-shrink-0">
                    <el-button
                      v-if="notification.status === 'unread'"
                      type="primary"
                      size="small"
                      plain
                      @click.stop="handleMarkRead(notification)"
                    >
                      标记已读
                    </el-button>
                    <el-button
                      type="danger"
                      size="small"
                      plain
                      @click.stop="handleDelete(notification.id)"
                    >
                      <el-icon><Delete /></el-icon>
                      删除
                    </el-button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-if="hasMore" class="load-more-container" ref="loadMoreRef">
            <el-button v-if="!loadingMore"
type="primary"
text
@click="loadMore">
              <el-icon><ArrowDown /></el-icon>
              加载更多
            </el-button>
            <div v-else class="flex items-center justify-center py-4">
              <el-icon class="is-loading text-2xl"><Loading /></el-icon>
              <span class="ml-2 text-muted-foreground">加载中...</span>
            </div>
          </div>

          <div
            v-if="!hasMore && notifications.length > 0"
            class="text-center py-8 text-muted-foreground"
          >
            已加载全部通知 (共 {{ total }} 条)
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { Bell, Delete, ArrowDown, Loading } from '@element-plus/icons-vue'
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

const undoQueue = ref([])
const UNDO_TIMEOUT = 5000

const hasMore = computed(() => notifications.value.length < total.value)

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

let scrollObserver = null

async function loadNotifications() {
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

async function loadMore() {
  if (loadingMore.value || !hasMore.value) return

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

    const response = await getNotifications(params)
    if (isSuccess(response)) {
      const data = getData(response)
      notifications.value = [...notifications.value, ...(data.items || [])]
    }
  } catch (error) {
    console.error('加载更多失败:', error)
    currentPage.value--
  } finally {
    loadingMore.value = false
  }
}

function setupScrollObserver() {
  if (!loadMoreRef.value) return

  scrollObserver = new IntersectionObserver(
    entries => {
      if (entries[0].isIntersecting && hasMore.value && !loadingMore.value) {
        loadMore()
      }
    },
    {
      rootMargin: '100px',
    },
  )

  scrollObserver.observe(loadMoreRef.value)
}

function handleTabChange() {
  currentPage.value = 1
  selectedIds.value = []
  loadNotifications()
}

function handleSelectAll(val) {
  selectedIds.value = val ? notifications.value.map(n => n.id) : []
}

async function handleNotificationClick(notification) {
  if (notification.status === 'unread') {
    await handleMarkRead(notification)
  }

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
    console.error('标记失败:', error)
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
  try {
    await ElMessageBox.confirm('确定要删除这条通知吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })

    const response = await deleteNotification(notificationId)
    if (isSuccess(response)) {
      const notification = notifications.value.find(n => n.id === notificationId)
      if (notification && notification.status === 'unread') {
        unreadCount.value = Math.max(0, unreadCount.value - 1)
      }
      notifications.value = notifications.value.filter(n => n.id !== notificationId)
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
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('操作失败:', error)
    }
  }
}

function handleUndo(undoId) {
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
  }
  return labelMap[type] || '通知'
}

function formatTime(time) {
  try {
    return formatDistanceToNow(new Date(time), { addSuffix: true, locale: zhCN })
  } catch (error) {
    return time
  }
}

onMounted(() => {
  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    router.push('/login')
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
})
</script>

<style scoped>
  .notification-card {
    transition: all 0.3s ease;
  }

  .notification-card:hover {
    transform: translateY(-2px);
  }

  .notification-checkbox {
    padding-top: 12px;
  }

  .load-more-container {
    display: flex;
    justify-content: center;
    padding: 24px 0;
  }

  @media (max-width: 768px) {
    .notification-card .flex {
      flex-direction: column;
    }

    .notification-card .notification-actions {
      width: 100%;
      justify-content: flex-end;
    }
  }
</style>
