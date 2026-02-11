<template>
  <div class="notification-bell">
    <el-badge :value="unreadCount" :hidden="unreadCount === 0" :max="99">
      <el-button
        :icon="Bell"
        circle
        @click="toggleNotifications"
        :class="{ 'has-unread': unreadCount > 0 }"
      />
    </el-badge>

    <!-- 通知列表弹窗 -->
    <el-drawer v-model="drawerVisible"
title="通知中心"
direction="rtl"
size="400px">
      <div class="notification-list">
        <!-- 操作栏 -->
        <div class="notification-actions">
          <el-button text
size="small"
@click="markAllAsRead"
:disabled="unreadCount === 0">
            全部标记为已读
          </el-button>
        </div>

        <!-- 通知列表 -->
        <div v-if="notifications.length > 0" class="notifications">
          <div
            v-for="notification in notifications"
            :key="notification.id"
            class="notification-item"
            :class="{ unread: !notification.is_read }"
            @click="handleNotificationClick(notification)"
          >
            <div class="notification-icon">
              <el-icon :size="24">
                <component :is="getNotificationIcon(notification.type)" />
              </el-icon>
            </div>

            <div class="notification-content">
              <div class="notification-title">{{ notification.title }}</div>
              <div class="notification-text">{{ notification.content }}</div>
              <div class="notification-time">
                {{ formatTime(notification.created_at) }}
              </div>
            </div>

            <div v-if="!notification.is_read" class="unread-dot"></div>
          </div>
        </div>

        <!-- 空状态 -->
        <el-empty v-else description="暂无通知" :image-size="100" />
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElNotification, ElMessage } from 'element-plus'
import { Bell, ChatDotRound, Star, User, Warning, InfoFilled } from '@element-plus/icons-vue'
import websocket from '@/utils/websocket'
import { useAuthStore } from '@/stores/auth'
import { notificationApi } from '@/api/notification'
import { isSuccess, getData } from '@/utils/response'

const router = useRouter()
const authStore = useAuthStore()

const unreadCount = ref(0)
const notifications = ref([])
const drawerVisible = ref(false)

// 通知图标映射
const notificationIcons = {
  like: Star,
  comment: ChatDotRound,
  follow: User,
  system: InfoFilled,
  warning: Warning,
}

onMounted(() => {
  // 加载初始通知列表
  loadNotifications()

  // 连接 WebSocket
  if (authStore.token) {
    websocket.connect(authStore.token, 'notifications')

    // 监听新通知
    websocket.on('notification.new', handleNewNotification)

    // 监听未读数更新
    websocket.on('notification.count', handleCountUpdate)

    // 监听连接成功
    websocket.on('connection.success', () => {
      console.log('✅ 通知 WebSocket 连接成功')
    })
  }
})

onUnmounted(() => {
  // 移除事件监听
  websocket.off('notification.new')
  websocket.off('notification.count')
  websocket.off('connection.success')
})

/**
   * 加载通知列表
   */
async function loadNotifications() {
  try {
    const response = await notificationApi.getNotifications({
      page: 1,
      page_size: 20,
    })

    if (isSuccess(response)) {
      const data = getData(response)
      notifications.value = data.items || []
      unreadCount.value = data.unread_count || 0
    }
  } catch (error) {
    // 请求被中止时不输出错误日志（如页面跳转时）
    if (!error.message?.includes('ERR_ABORTED')) {
      console.error('加载通知失败:', error)
    }
  }
}

/**
   * 处理新通知
   */
function handleNewNotification(data) {
  console.log('📬 收到新通知:', data)

  // 添加到通知列表顶部
  notifications.value.unshift(data)

  // 更新未读数
  unreadCount.value++

  // 显示桌面通知
  showDesktopNotification(data)
}

/**
   * 处理未读数更新
   */
function handleCountUpdate(data) {
  console.log('🔢 未读数更新:', data.count)
  unreadCount.value = data.count
}

/**
   * 显示桌面通知
   */
function showDesktopNotification(notification) {
  ElNotification({
    title: notification.title,
    message: notification.content,
    type: getNotificationType(notification.type),
    duration: 5000,
    onClick: () => {
      handleNotificationClick(notification)
    },
  })
}

/**
   * 切换通知列表显示
   */
function toggleNotifications() {
  drawerVisible.value = !drawerVisible.value
}

/**
   * 处理通知点击
   */
async function handleNotificationClick(notification) {
  // 标记为已读
  if (!notification.is_read) {
    await markAsRead(notification.id)
  }

  // 关闭抽屉
  drawerVisible.value = false

  // 根据通知类型跳转
  navigateToNotificationTarget(notification)
}

/**
   * 标记通知为已读
   */
async function markAsRead(notificationId) {
  try {
    // 发送 WebSocket 消息
    websocket.send({
      type: 'notification.mark_read',
      data: { notification_id: notificationId },
    })

    // 调用 API
    const response = await notificationApi.markAsRead(notificationId)

    if (isSuccess(response)) {
      // 更新本地状态
      const notification = notifications.value.find(n => n.id === notificationId)
      if (notification) {
        notification.is_read = true
        unreadCount.value = Math.max(0, unreadCount.value - 1)
      }
    }
  } catch (error) {
    console.error('标记已读失败:', error)
  }
}

/**
   * 全部标记为已读
   */
async function markAllAsRead() {
  try {
    const response = await notificationApi.markAllAsRead()

    if (isSuccess(response)) {
      // 更新本地状态
      notifications.value.forEach(n => {
        n.is_read = true
      })
      unreadCount.value = 0

      ElMessage.success('已全部标记为已读')
    }
  } catch (error) {
    console.error('标记全部已读失败:', error)
    ElMessage.error('操作失败')
  }
}

/**
   * 根据通知跳转到目标页面
   */
function navigateToNotificationTarget(notification) {
  const { type, related_object } = notification

  if (!related_object) return

  switch (type) {
  case 'like':
  case 'comment':
    // 跳转到博客详情
    if (related_object.content_type === 'blog') {
      router.push(`/blogs/${related_object.content_id}`)
    }
    break

  case 'follow':
    // 跳转到用户主页
    if (related_object.user_id) {
      router.push(`/users/${related_object.user_id}`)
    }
    break

  default:
    break
  }
}

/**
   * 获取通知图标
   */
function getNotificationIcon(type) {
  return notificationIcons[type] || InfoFilled
}

/**
   * 获取通知类型（用于 ElNotification）
   */
function getNotificationType(type) {
  const typeMap = {
    like: 'success',
    comment: 'info',
    follow: 'success',
    system: 'info',
    warning: 'warning',
  }
  return typeMap[type] || 'info'
}

/**
   * 格式化时间
   */
function formatTime(timestamp) {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now - date

  // 1分钟内
  if (diff < 60000) {
    return '刚刚'
  }

  // 1小时内
  if (diff < 3600000) {
    return `${Math.floor(diff / 60000)}分钟前`
  }

  // 24小时内
  if (diff < 86400000) {
    return `${Math.floor(diff / 3600000)}小时前`
  }

  // 7天内
  if (diff < 604800000) {
    return `${Math.floor(diff / 86400000)}天前`
  }

  // 超过7天，显示具体日期
  return date.toLocaleDateString('zh-CN')
}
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

  .notification-list {
    height: 100%;
    display: flex;
    flex-direction: column;

    .notification-actions {
      padding: 12px 16px;
      border-bottom: 1px solid var(--el-border-color);
      display: flex;
      justify-content: flex-end;
    }

    .notifications {
      flex: 1;
      overflow-y: auto;
    }

    .notification-item {
      display: flex;
      align-items: flex-start;
      padding: 16px;
      border-bottom: 1px solid var(--el-border-color-lighter);
      cursor: pointer;
      transition: background-color 0.3s ease;
      position: relative;

      &:hover {
        background-color: var(--el-fill-color-light);
      }

      &.unread {
        background-color: var(--el-color-primary-light-9);
      }

      .notification-icon {
        flex-shrink: 0;
        margin-right: 12px;
        color: var(--el-color-primary);
      }

      .notification-content {
        flex: 1;
        min-width: 0;

        .notification-title {
          font-weight: 500;
          font-size: 14px;
          color: var(--el-text-color-primary);
          margin-bottom: 4px;
        }

        .notification-text {
          font-size: 13px;
          color: var(--el-text-color-regular);
          line-height: 1.5;
          margin-bottom: 4px;
          overflow: hidden;
          text-overflow: ellipsis;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
        }

        .notification-time {
          font-size: 12px;
          color: var(--el-text-color-secondary);
        }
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
    }
  }
</style>
