<template>
  <div class="notification-center min-h-screen bg-background pt-16">
    <div class="container-responsive py-8 md:py-10">
      <!-- 页面标题 -->
      <div class="flex justify-between items-center mb-8">
        <div>
          <h1 class="text-4xl font-bold font-serif text-foreground mb-2">通知中心</h1>
          <p class="text-lg text-muted-foreground">及时了解最新动态</p>
        </div>
        <div class="flex gap-3">
          <el-button v-if="notifications.length > 0" @click="handleMarkAllRead">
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

      <!-- 筛选标签 -->
      <div
        class="bg-card rounded-xl shadow-sm border border-border p-6 mb-6 transition-shadow duration-300 ease-in-out hover:shadow-lg"
      >
        <el-tabs v-model="activeTab" @tab-change="handleTabChange">
          <el-tab-pane label="全部" name="all" />
          <el-tab-pane label="未读" name="unread" />
          <el-tab-pane label="点赞" name="like" />
          <el-tab-pane label="评论" name="comment" />
          <el-tab-pane label="关注" name="follow" />
          <el-tab-pane label="系统" name="system" />
        </el-tabs>
      </div>

      <!-- 通知列表 -->
      <div class="notification-list space-y-3">
        <div
          v-for="notification in notifications"
          :key="notification.id"
          class="notification-card bg-card rounded-xl shadow-sm border transition-all duration-300 ease-in-out cursor-pointer hover:shadow-lg"
          :class="{
            'border-primary bg-primary/5': notification.status === 'unread',
            'border-border hover:border-primary/30': notification.status === 'read',
          }"
          @click="handleNotificationClick(notification)"
        >
          <div class="flex items-start gap-4 p-5">
            <!-- 头像 -->
            <div class="flex-shrink-0">
              <el-avatar
                v-if="notification.sender"
                :src="notification.sender.avatar"
                :size="48"
                class="ring-2 ring-border"
              >
                {{ notification.sender.username[0] }}
              </el-avatar>
              <el-avatar v-else
:size="48"
:icon="Bell"
class="ring-2 ring-border" />
            </div>

            <!-- 内容 -->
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
                    <span
                      v-if="notification.status === 'unread'"
                      class="inline-flex items-center px-2 py-0.5 bg-primary text-primary-foreground rounded-full font-medium"
                    >
                      未读
                    </span>
                  </div>
                </div>

                <!-- 操作按钮 -->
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
                    :icon="Delete"
                    @click.stop="handleDelete(notification.id)"
                  >
                    删除
                  </el-button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 空状态 -->
        <div
          v-if="notifications.length === 0 && !loading"
          class="bg-card rounded-xl shadow-sm border border-border p-12"
        >
          <el-empty description="暂无通知" />
        </div>

        <!-- 加载中 -->
        <div v-if="loading" class="bg-card rounded-xl shadow-sm border border-border p-8">
          <el-skeleton :rows="5" animated />
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="total > pageSize" class="flex justify-center mt-8">
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next, jumper"
          @current-change="handlePageChange"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Bell, Delete } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearAllNotifications,
} from '@/api/notification'
import { isSuccess, getErrorMessage, getPaginatedData } from '@/utils/response'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'

const router = useRouter()
const authStore = useAuthStore()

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
      page_size: pageSize.value,
    }

    // 添加筛选条件
    if (activeTab.value === 'unread') {
      params.status = 'unread'
    } else if (activeTab.value !== 'all') {
      params.type = activeTab.value
    }

    const response = await getNotifications(params)
    if (isSuccess(response)) {
      const data = getPaginatedData(response)
      notifications.value = data.items
      total.value = data.total
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    // 请求被中止时不输出错误日志（如页面跳转时）
    if (!error.message?.includes('ERR_ABORTED')) {
      console.error('加载通知失败:', error)
    }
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
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// 点击通知
const handleNotificationClick = async notification => {
  // 标记为已读
  if (notification.status === 'unread') {
    await handleMarkRead(notification)
  }

  // 跳转到对应页面
  if (notification.link) {
    console.log('跳转到:', notification.link)
    router.push(notification.link)
  } else {
    console.warn('通知没有链接:', notification)
  }
}

// 标记为已读
const handleMarkRead = async notification => {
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
    console.error('操作失败:', error)
  }
}

// 删除通知
const handleDelete = async notificationId => {
  try {
    await ElMessageBox.confirm('确定要删除这条通知吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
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
      console.error('删除失败:', error)
    }
  }
}

// 清空所有通知
const handleClearAll = async () => {
  try {
    await ElMessageBox.confirm('确定要清空所有通知吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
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
      console.error('操作失败:', error)
    }
  }
}

// 格式化时间
const formatTime = time => {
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
  loadNotifications()
})
</script>

<style scoped>
  /* 响应式调整 */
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
