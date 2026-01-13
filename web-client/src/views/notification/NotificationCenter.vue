<template>
  <div class="notification-center">
    <div class="container">
      <div class="page-header">
        <h1 class="page-title">通知中心</h1>
        <div class="header-actions">
          <el-button
            v-if="notifications.length > 0"
            @click="handleMarkAllRead"
          >
            全部已读
          </el-button>
          <el-button
            v-if="notifications.length > 0"
            @click="handleClearAll"
          >
            清空通知
          </el-button>
        </div>
      </div>

      <!-- 筛选标签 -->
      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane label="全部" name="all" />
        <el-tab-pane label="未读" name="unread" />
        <el-tab-pane label="点赞" name="like" />
        <el-tab-pane label="评论" name="comment" />
        <el-tab-pane label="关注" name="follow" />
        <el-tab-pane label="系统" name="system" />
      </el-tabs>

      <!-- 通知列表 -->
      <div class="notification-list">
        <div
          v-for="notification in notifications"
          :key="notification.id"
          class="notification-card"
          :class="{ unread: notification.status === 'unread' }"
          @click="handleNotificationClick(notification)"
        >
          <div class="notification-avatar">
            <el-avatar
              v-if="notification.sender"
              :src="notification.sender.avatar"
              :size="48"
            >
              {{ notification.sender.username[0] }}
            </el-avatar>
            <el-avatar v-else :size="48" :icon="Bell" />
          </div>

          <div class="notification-content">
            <div class="notification-title">{{ notification.title }}</div>
            <div class="notification-text">{{ notification.content }}</div>
            <div class="notification-time">
              {{ formatTime(notification.created_at) }}
            </div>
          </div>

          <div class="notification-actions">
            <el-button
              v-if="notification.status === 'unread'"
              type="primary"
              size="small"
              @click.stop="handleMarkRead(notification)"
            >
              标记已读
            </el-button>
            <el-button
              type="danger"
              size="small"
              :icon="Delete"
              @click.stop="handleDelete(notification.id)"
            >
              删除
            </el-button>
          </div>
        </div>

        <!-- 空状态 -->
        <el-empty
          v-if="notifications.length === 0 && !loading"
          description="暂无通知"
        />

        <!-- 加载中 -->
        <div v-if="loading" class="loading-state">
          <el-skeleton :rows="5" animated />
        </div>
      </div>

      <!-- 分页 -->
      <el-pagination
        v-if="total > 0"
        v-model:current-page="currentPage"
        :page-size="pageSize"
        :total="total"
        layout="prev, pager, next"
        @current-change="handlePageChange"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Bell, Delete } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearAllNotifications
} from '@/api/notification'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'

const router = useRouter()

const activeTab = ref('all')
const notifications = ref([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)

// 加载通知列表
const loadNotifications = async () => {
  loading.value = true
  
  try {
    const params = {
      page: currentPage.value,
      page_size: pageSize.value
    }
    
    // 添加筛选条件
    if (activeTab.value === 'unread') {
      params.status = 'unread'
    } else if (activeTab.value !== 'all') {
      params.type = activeTab.value
    }
    
    const response = await getNotifications(params)
    if (isSuccess(response)) {
      const data = getData(response)
      notifications.value = data.items
      total.value = data.total
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

// 切换标签
const handleTabChange = () => {
  currentPage.value = 1
  loadNotifications()
}

// 翻页
const handlePageChange = () => {
  loadNotifications()
}

// 点击通知
const handleNotificationClick = async (notification) => {
  // 标记为已读
  if (notification.status === 'unread') {
    await handleMarkRead(notification)
  }

  // 跳转到对应页面
  if (notification.link) {
    router.push(notification.link)
  }
}

// 标记为已读
const handleMarkRead = async (notification) => {
  try {
    const response = await markAsRead(notification.id)
    if (isSuccess(response)) {
      notification.status = 'read'
    }
  } catch (error) {
    console.error('标记失败:', error)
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
      ElMessage.success('已全部标记为已读')
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

// 删除通知
const handleDelete = async (notificationId) => {
  try {
    await ElMessageBox.confirm('确定要删除这条通知吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const response = await deleteNotification(notificationId)
    if (isSuccess(response)) {
      notifications.value = notifications.value.filter(n => n.id !== notificationId)
      total.value--
      ElMessage.success('删除成功')
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

// 清空所有通知
const handleClearAll = async () => {
  try {
    await ElMessageBox.confirm('确定要清空所有通知吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const response = await clearAllNotifications()
    if (isSuccess(response)) {
      notifications.value = []
      total.value = 0
      ElMessage.success('已清空所有通知')
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('操作失败')
    }
  }
}

// 格式化时间
const formatTime = (time) => {
  return formatDistanceToNow(new Date(time), { addSuffix: true, locale: zhCN })
}

onMounted(() => {
  loadNotifications()
})
</script>

<style scoped>
.notification-center {
  min-height: 100vh;
  background-color: #f8fafc;
  padding: 24px 0;
}

.container {
  max-width: 1024px;
  margin: 0 auto;
  padding: 0 16px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.page-title {
  font-size: 28px;
  font-weight: 700;
  color: #1e293b;
  margin: 0;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.notification-list {
  margin-top: 24px;
}

.notification-card {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 20px;
  background-color: white;
  border-radius: 12px;
  margin-bottom: 12px;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid #e2e8f0;
}

.notification-card:hover {
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.notification-card.unread {
  background-color: #eff6ff;
  border-color: #3b82f6;
}

.notification-avatar {
  flex-shrink: 0;
}

.notification-content {
  flex: 1;
  min-width: 0;
}

.notification-title {
  font-size: 16px;
  font-weight: 500;
  color: #1e293b;
  margin-bottom: 8px;
}

.notification-text {
  font-size: 14px;
  color: #64748b;
  margin-bottom: 8px;
  line-height: 1.6;
}

.notification-time {
  font-size: 12px;
  color: #94a3b8;
}

.notification-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.loading-state {
  padding: 20px;
  background-color: white;
  border-radius: 12px;
}

.el-pagination {
  margin-top: 24px;
  display: flex;
  justify-content: center;
}
</style>
