<template>
  <el-popover placement="bottom"
:width="400"
trigger="click"
@show="handleShow">
    <template #reference>
      <el-badge :value="unreadCount" :hidden="unreadCount === 0" class="notification-badge">
        <el-button :icon="Bell" circle />
      </el-badge>
    </template>

    <div class="notification-popover">
      <!-- 头部 -->
      <div class="notification-header">
        <span class="title">通知</span>
        <el-button
          v-if="notifications.length > 0"
          type="text"
          size="small"
          @click="handleMarkAllRead"
        >
          全部已读
        </el-button>
      </div>

      <!-- 通知列表 -->
      <div class="notification-list">
        <div
          v-for="notification in notifications"
          :key="notification.id"
          class="notification-item"
          :class="{ unread: notification.status === 'unread' }"
          @click="handleNotificationClick(notification)"
        >
          <div class="notification-content">
            <div class="notification-title">{{ notification.title }}</div>
            <div class="notification-text">{{ notification.content }}</div>
            <div class="notification-time">{{ formatTime(notification.created_at) }}</div>
          </div>
          <el-button
            type="text"
            size="small"
            :icon="Delete"
            @click.stop="handleDelete(notification.id)"
          />
        </div>

        <div v-if="notifications.length === 0" class="empty-state">
          <el-empty description="暂无通知" />
        </div>
      </div>

      <!-- 底部 -->
      <div class="notification-footer">
        <el-button text @click="goToNotificationCenter"> 查看全部通知 </el-button>
      </div>
    </div>
  </el-popover>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { Bell, Delete } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} from '@/api/notification'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'

const router = useRouter()

const notifications = ref([])
const unreadCount = ref(0)

// 加载未读数量
const loadUnreadCount = async () => {
  try {
    const response = await getUnreadCount()
    if (isSuccess(response)) {
      const data = getData(response)
      unreadCount.value = data.count
    }
  } catch (error) {
    console.error('加载未读数量失败:', error)
  }
}

// 加载通知列表
const loadNotifications = async () => {
  try {
    const response = await getNotifications({ page: 1, page_size: 10 })
    if (isSuccess(response)) {
      const data = getData(response)
      notifications.value = data.items
      unreadCount.value = data.unread_count
    }
  } catch (error) {
    // 请求被中止时不输出错误日志（如页面跳转时）
    if (!error.message?.includes('ERR_ABORTED')) {
      console.error('加载通知失败:', error)
    }
  }
}

// 弹窗显示时加载
const handleShow = () => {
  loadNotifications()
}

// 点击通知
const handleNotificationClick = async notification => {
  // 标记为已读
  if (notification.status === 'unread') {
    await markAsRead(notification.id)
    notification.status = 'read'
    unreadCount.value = Math.max(0, unreadCount.value - 1)
  }

  // 跳转到对应页面
  if (notification.link) {
    console.log('跳转到:', notification.link)
    router.push(notification.link)
  } else {
    console.warn('通知没有链接:', notification)
    ElMessage.warning('该通知暂无跳转链接')
  }
}

// 全部标记为已读
const handleMarkAllRead = async () => {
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
    ElMessage.error('操作失败')
  }
}

// 删除通知
const handleDelete = async notificationId => {
  try {
    const response = await deleteNotification(notificationId)
    if (isSuccess(response)) {
      notifications.value = notifications.value.filter(n => n.id !== notificationId)
      ElMessage.success('删除成功')
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    ElMessage.error('删除失败')
  }
}

// 跳转到通知中心
const goToNotificationCenter = () => {
  router.push('/notifications')
}

// 格式化时间
const formatTime = time => {
  return formatDistanceToNow(new Date(time), { addSuffix: true, locale: zhCN })
}

// 初始化
let pollingTimer = null

// 开始轮询
const startPolling = () => {
  if (pollingTimer) return

  // 定期刷新未读数量（每60秒）
  pollingTimer = setInterval(loadUnreadCount, 60000)
}

// 停止轮询
const stopPolling = () => {
  if (pollingTimer) {
    clearInterval(pollingTimer)
    pollingTimer = null
  }
}

// 处理页面可见性变化
const handleVisibilityChange = () => {
  if (document.hidden) {
    // 页面隐藏时停止轮询
    stopPolling()
  } else {
    // 页面显示时立即加载一次，然后开始轮询
    loadUnreadCount()
    startPolling()
  }
}

onMounted(() => {
  loadUnreadCount()
  startPolling()

  // 监听页面可见性变化
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

// 组件卸载时清除定时器和事件监听
onUnmounted(() => {
  stopPolling()
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})

// 暴露方法供外部调用
defineExpose({
  refresh: loadUnreadCount,
})
</script>

<style scoped>
  .notification-badge {
    cursor: pointer;
  }

  .notification-popover {
    padding: 0;
  }

  .notification-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    border-bottom: 1px solid var(--color-border);
  }

  .notification-header .title {
    font-size: 16px;
    font-weight: 600;
    color: var(--color-foreground);
  }

  .notification-list {
    max-height: 400px;
    overflow-y: auto;
  }

  .notification-item {
    display: flex;
    align-items: flex-start;
    padding: 12px 16px;
    border-bottom: 1px solid var(--color-border);
    cursor: pointer;
    transition: background-color 0.3s;
  }

  .notification-item:hover {
    background-color: var(--color-muted);
  }

  .notification-item.unread {
    background-color: var(--color-accent);
  }

  .notification-content {
    flex: 1;
    min-width: 0;
  }

  .notification-title {
    font-size: 14px;
    font-weight: 500;
    color: var(--color-foreground);
    margin-bottom: 4px;
  }

  .notification-text {
    font-size: 13px;
    color: var(--color-muted-foreground);
    margin-bottom: 4px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .notification-time {
    font-size: 12px;
    color: var(--color-muted-foreground);
  }

  .empty-state {
    padding: 40px 0;
  }

  .notification-footer {
    padding: 12px 16px;
    border-top: 1px solid var(--color-border);
    text-align: center;
  }
</style>
