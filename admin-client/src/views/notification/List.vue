<template>
  <PageContainer title="通知中心">
    <template #actions>
      <el-button v-if="selectedIds.length > 0" type="primary" @click="handleBatchMarkRead">
        标记已读 ({{ selectedIds.length }})
      </el-button>
      <el-button v-if="selectedIds.length > 0" type="danger" plain @click="handleBatchDelete">
        删除 ({{ selectedIds.length }})
      </el-button>
      <el-button
        type="primary"
        :disabled="unreadCount === 0"
        :loading="markingAll"
        @click="handleMarkAllAsRead"
      >
        全部已读
      </el-button>
      <el-button :loading="clearing" @click="handleClearRead"> 清空已读 </el-button>
    </template>

    <div class="flex justify-between items-center mb-4">
      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane label="全部" name="all" />
        <el-tab-pane name="unread">
          <template #label>
            未读
            <el-badge v-if="unreadCount > 0" :value="unreadCount" class="tab-badge" />
          </template>
        </el-tab-pane>
        <el-tab-pane label="已读" name="read" />
        <el-tab-pane label="系统" name="system" />
        <el-tab-pane label="审核" name="audit" />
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

    <div
      ref="notificationListRef"
      v-loading="loading"
      class="notification-list-container"
      tabindex="0"
      @keydown="handleKeydown"
    >
      <div v-if="notifications.length === 0 && !loading">
        <el-empty description="暂无通知" />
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
          @click="handleNotificationClick(notification)"
        >
          <div class="notification-checkbox" @click.stop>
            <el-checkbox v-model="selectedIds" :label="notification.id" />
          </div>

          <div class="notification-icon">
            <el-icon :size="24" :color="getNotificationColor(notification.notification_type)">
              <component :is="getNotificationIcon(notification.notification_type)" />
            </el-icon>
          </div>

          <div class="notification-content">
            <div class="notification-title">{{ notification.title }}</div>
            <div class="notification-message">{{ notification.content }}</div>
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
              @click.stop="handleMarkAsRead(notification.id)"
            >
              标记已读
            </el-button>
            <el-button type="danger" size="small" text @click.stop="handleDelete(notification.id)">
              删除
            </el-button>
          </div>

          <div v-if="notification.status === 'unread'" class="unread-dot"></div>
        </div>

        <div v-if="hasMore" class="load-more-container">
          <el-button v-if="!loadingMore" type="primary" text @click="loadMore">
            加载更多
          </el-button>
          <el-icon v-else class="is-loading"><Loading /></el-icon>
        </div>

        <div v-if="!hasMore && notifications.length > 0" class="text-center py-4 text-gray-500">
          已加载全部通知 (共 {{ total }} 条)
        </div>
      </template>
    </div>
  </PageContainer>
</template>

<script setup>
  import { ref, computed, onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import {
    Bell,
    ChatDotRound,
    Star,
    User,
    Document,
    Warning,
    InfoFilled,
    Loading,
  } from '@element-plus/icons-vue'
  import {
    getNotifications,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    batchMarkAsRead,
    deleteNotification,
    batchDeleteNotifications,
    clearReadNotifications,
  } from '@/api/notification'
  import { resolveAdminNotificationTarget } from '@/utils/notification-routing'
  import PageContainer from '@/components/common/PageContainer.vue'

  const router = useRouter()

  const activeTab = ref('all')
  const notifications = ref([])
  const loading = ref(false)
  const loadingMore = ref(false)
  const markingAll = ref(false)
  const clearing = ref(false)
  const currentPage = ref(1)
  const pageSize = ref(20)
  const total = ref(0)
  const unreadCount = ref(0)

  const selectedIds = ref([])
  const focusedIndex = ref(-1)
  const notificationListRef = ref(null)
  let latestListRequestSeq = 0

  function chunkArray(items, chunkSize = 100) {
    if (!Array.isArray(items) || items.length === 0) {
      return []
    }
    const chunks = []
    for (let i = 0; i < items.length; i += chunkSize) {
      chunks.push(items.slice(i, i + chunkSize))
    }
    return chunks
  }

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

  const notificationIcons = {
    like: Star,
    comment: ChatDotRound,
    follow: User,
    system: InfoFilled,
    reply: ChatDotRound,
    subscribe: Bell,
    audit: Warning,
  }

  const notificationColors = {
    like: '#f56c6c',
    comment: '#409eff',
    follow: '#67c23a',
    system: '#909399',
    reply: '#409eff',
    subscribe: '#e6a23c',
    audit: '#f56c6c',
  }

  async function loadNotifications() {
    const requestSeq = ++latestListRequestSeq
    loading.value = true
    currentPage.value = 1

    try {
      const params = {
        page: currentPage.value,
        page_size: pageSize.value,
      }

      if (activeTab.value === 'unread') {
        params.status = 'unread'
      } else if (activeTab.value === 'read') {
        params.status = 'read'
      } else if (activeTab.value !== 'all') {
        params.type = activeTab.value
      }

      const response = await getNotifications(params)
      if (requestSeq !== latestListRequestSeq) {
        return
      }
      notifications.value = response.items || []
      total.value = response.total || 0
      unreadCount.value = response.unread_count || 0
    } catch (error) {
      console.error('加载通知失败:', error)
      ElMessage.error('加载通知失败')
    } finally {
      loading.value = false
    }
  }

  async function loadMore() {
    if (loadingMore.value || !hasMore.value) {
      return
    }

    loadingMore.value = true
    currentPage.value++
    const requestSeq = latestListRequestSeq

    try {
      const params = {
        page: currentPage.value,
        page_size: pageSize.value,
      }

      if (activeTab.value === 'unread') {
        params.status = 'unread'
      } else if (activeTab.value === 'read') {
        params.status = 'read'
      } else if (activeTab.value !== 'all') {
        params.type = activeTab.value
      }

      const response = await getNotifications(params)
      if (requestSeq !== latestListRequestSeq) {
        return
      }
      notifications.value = [...notifications.value, ...(response.items || [])]
    } catch (error) {
      console.error('加载更多失败:', error)
      currentPage.value--
    } finally {
      loadingMore.value = false
    }
  }

  async function loadUnreadCount() {
    try {
      const response = await getUnreadCount()
      unreadCount.value = response.count || 0
    } catch (error) {
      console.error('加载未读数失败:', error)
    }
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
      await handleMarkAsRead(notification.id)
    }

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

  async function handleMarkAsRead(notificationId) {
    try {
      await markAsRead(notificationId)
      const notification = notifications.value.find(n => n.id === notificationId)
      if (notification) {
        if (activeTab.value === 'unread') {
          notifications.value = notifications.value.filter(n => n.id !== notificationId)
          total.value = Math.max(0, total.value - 1)
        } else {
          notification.status = 'read'
        }
        unreadCount.value = Math.max(0, unreadCount.value - 1)
      }
      ElMessage.success('已标记为已读')
    } catch (error) {
      console.error('标记已读失败:', error)
      ElMessage.error('操作失败')
    }
  }

  async function handleMarkAllAsRead() {
    if (unreadCount.value === 0) {
      return
    }

    try {
      await ElMessageBox.confirm(
        `确定要将所有 ${unreadCount.value} 条未读通知标记为已读吗？`,
        '确认操作',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )

      markingAll.value = true
      const response = await markAllAsRead()
      const updatedCount = Number(response?.updated_count || 0)
      if (activeTab.value === 'unread') {
        notifications.value = []
        total.value = 0
      } else {
        notifications.value.forEach(n => {
          n.status = 'read'
        })
      }
      selectedIds.value = []
      unreadCount.value = 0
      ElMessage.success(`已标记 ${updatedCount} 条通知为已读`)
    } catch (error) {
      if (error !== 'cancel') {
        console.error('全部标记已读失败:', error)
        ElMessage.error(error.message || '操作失败')
      }
    } finally {
      markingAll.value = false
    }
  }

  async function handleBatchMarkRead() {
    if (selectedIds.value.length === 0) {
      return
    }

    try {
      const idsToMark = [...selectedIds.value]
      let updatedCount = 0
      const chunks = chunkArray(idsToMark, 100)
      for (const chunk of chunks) {
        const response = await batchMarkAsRead(chunk)
        updatedCount += Number(response?.updated_count || 0)
      }

      if (activeTab.value === 'unread') {
        notifications.value = notifications.value.filter(n => !idsToMark.includes(n.id))
        total.value = Math.max(0, total.value - updatedCount)
      } else {
        notifications.value.forEach(n => {
          if (idsToMark.includes(n.id)) {
            n.status = 'read'
          }
        })
      }

      unreadCount.value = Math.max(0, unreadCount.value - updatedCount)
      selectedIds.value = []
      ElMessage.success(`批量标记成功（${updatedCount} 条）`)
    } catch (error) {
      console.error('批量标记失败:', error)
      ElMessage.error('批量标记失败')
    }
  }

  async function handleDelete(notificationId) {
    try {
      await ElMessageBox.confirm('确定要删除这条通知吗？', '确认删除', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      await deleteNotification(notificationId)
      const notification = notifications.value.find(n => n.id === notificationId)
      if (notification && notification.status === 'unread') {
        unreadCount.value = Math.max(0, unreadCount.value - 1)
      }
      notifications.value = notifications.value.filter(n => n.id !== notificationId)
      total.value = Math.max(0, total.value - 1)
      selectedIds.value = selectedIds.value.filter(id => id !== notificationId)
      ElMessage.success('删除成功')
    } catch (error) {
      if (error !== 'cancel') {
        console.error('删除通知失败:', error)
        ElMessage.error(error.message || '删除失败')
      }
    }
  }

  async function handleBatchDelete() {
    if (selectedIds.value.length === 0) {
      return
    }

    try {
      await ElMessageBox.confirm(
        `确定要删除选中的 ${selectedIds.value.length} 条通知吗？`,
        '确认删除',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )

      const idsToDelete = [...selectedIds.value]
      let deletedCount = 0
      const chunks = chunkArray(idsToDelete, 100)
      for (const chunk of chunks) {
        const response = await batchDeleteNotifications(chunk)
        deletedCount += Number(response?.deleted_count || 0)
      }

      const deletedUnread = notifications.value.filter(
        n => idsToDelete.includes(n.id) && n.status === 'unread'
      ).length

      notifications.value = notifications.value.filter(n => !idsToDelete.includes(n.id))
      total.value = Math.max(0, total.value - deletedCount)
      unreadCount.value = Math.max(0, unreadCount.value - deletedUnread)
      selectedIds.value = []
      ElMessage.success(`批量删除成功（${deletedCount} 条）`)
    } catch (error) {
      if (error !== 'cancel') {
        console.error('批量删除失败:', error)
        ElMessage.error(error.message || '批量删除失败')
      }
    }
  }

  async function handleClearRead() {
    try {
      await ElMessageBox.confirm('确定要清空所有已读通知吗？此操作不可恢复。', '确认清空', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      clearing.value = true
      await clearReadNotifications()
      const beforeCount = notifications.value.length
      notifications.value = notifications.value.filter(n => n.status === 'unread')
      const removedCount = beforeCount - notifications.value.length
      total.value = Math.max(0, total.value - removedCount)
      selectedIds.value = selectedIds.value.filter(id => notifications.value.some(n => n.id === id))
      if (activeTab.value === 'read') {
        total.value = 0
      }
      ElMessage.success('已清空已读通知')
    } catch (error) {
      if (error !== 'cancel') {
        console.error('清空已读失败:', error)
        ElMessage.error(error.message || '操作失败')
      }
    } finally {
      clearing.value = false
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

  function getNotificationIcon(type) {
    return notificationIcons[type] || Document
  }

  function getNotificationColor(type) {
    return notificationColors[type] || '#909399'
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
    }
    return labelMap[type] || '通知'
  }

  function formatTime(time) {
    if (!time) {
      return ''
    }

    const date = new Date(time)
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

  onMounted(() => {
    loadNotifications()
    loadUnreadCount()
  })
</script>

<style scoped>
  .notification-list-container {
    min-height: 400px;
    outline: none;
  }

  .tab-badge {
    margin-left: 4px;
  }

  .notification-item {
    display: flex;
    align-items: flex-start;
    padding: 16px;
    background: #f5f7fa;
    border-radius: 8px;
    transition: all 0.3s ease;
    position: relative;
    margin-bottom: 12px;
    cursor: pointer;
  }

  .notification-item:hover {
    background: #e8edf3;
    transform: translateY(-2px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  .notification-item.unread {
    background: #ecf5ff;
    border-left: 3px solid #409eff;
  }

  .notification-item.unread:hover {
    background: #d9ecff;
  }

  .notification-item.selected {
    background: #d9ecff;
    box-shadow: 0 0 0 2px #409eff;
  }

  .notification-checkbox {
    margin-right: 12px;
    margin-top: 4px;
  }

  .notification-icon {
    flex-shrink: 0;
    margin-right: 16px;
    margin-top: 4px;
  }

  .notification-content {
    flex: 1;
    min-width: 0;
  }

  .notification-title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 8px;
  }

  .notification-message {
    font-size: 14px;
    color: #606266;
    margin-bottom: 8px;
    line-height: 1.6;
  }

  .notification-meta {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .notification-time {
    font-size: 12px;
    color: #909399;
  }

  .notification-actions {
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-left: 16px;
  }

  .unread-dot {
    position: absolute;
    top: 20px;
    right: 16px;
    width: 8px;
    height: 8px;
    background-color: #409eff;
    border-radius: 50%;
  }

  .load-more-container {
    display: flex;
    justify-content: center;
    padding: 24px 0;
  }

  @media (max-width: 768px) {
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
