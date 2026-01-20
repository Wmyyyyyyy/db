<template>
  <div class="notification-center">
    <el-card>
      <template #header>
        <div class="header">
          <span class="title">通知中心</span>
          <div class="actions">
            <el-button 
              type="primary" 
              @click="handleMarkAllAsRead" 
              :disabled="unreadCount === 0"
              :loading="markingAll"
            >
              全部已读
            </el-button>
            <el-button @click="handleClearRead" :loading="clearing">
              清空已读
            </el-button>
          </div>
        </div>
      </template>
      
      <!-- 标签页 -->
      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane label="全部" name="all" />
        <el-tab-pane name="unread">
          <template #label>
            未读
            <el-badge v-if="unreadCount > 0" :value="unreadCount" class="tab-badge" />
          </template>
        </el-tab-pane>
        <el-tab-pane label="已读" name="read" />
      </el-tabs>
      
      <!-- 通知列表 -->
      <div v-loading="loading" class="notification-list-wrapper">
        <notification-list
          :notifications="notifications"
          @mark-read="handleMarkAsRead"
          @delete="handleDelete"
        />
      </div>
      
      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="currentPage"
          :total="total"
          :page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearReadNotifications
} from '@/api/notification'
import NotificationList from '@/components/notification/NotificationList.vue'

// 状态
const activeTab = ref('all')
const notifications = ref([])
const loading = ref(false)
const markingAll = ref(false)
const clearing = ref(false)
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)
const unreadCount = ref(0)

// 生命周期
onMounted(() => {
  loadNotifications()
  loadUnreadCount()
})

// 加载通知列表
async function loadNotifications() {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      page_size: pageSize.value
    }
    
    if (activeTab.value !== 'all') {
      params.status = activeTab.value
    }
    
    const response = await getNotifications(params)
    if (response.code === 200) {
      const data = response.data
      notifications.value = data.items
      total.value = data.total
    } else {
      ElMessage.error(response.message || '加载通知失败')
    }
  } catch (error) {
    console.error('加载通知失败:', error)
    ElMessage.error('加载通知失败')
  } finally {
    loading.value = false
  }
}

// 加载未读数量
async function loadUnreadCount() {
  try {
    const response = await getUnreadCount()
    if (response.code === 200) {
      unreadCount.value = response.data.count
    }
  } catch (error) {
    console.error('加载未读数失败:', error)
  }
}

// 标签页切换
function handleTabChange() {
  currentPage.value = 1
  loadNotifications()
}

// 分页大小改变
function handleSizeChange(size) {
  pageSize.value = size
  currentPage.value = 1
  loadNotifications()
}

// 页码改变
function handlePageChange(page) {
  currentPage.value = page
  loadNotifications()
}

// 标记单条为已读
async function handleMarkAsRead(notificationId) {
  try {
    const response = await markAsRead(notificationId)
    if (response.code === 200) {
      ElMessage.success('已标记为已读')
      loadNotifications()
      loadUnreadCount()
    } else {
      ElMessage.error(response.message || '操作失败')
    }
  } catch (error) {
    console.error('标记已读失败:', error)
    ElMessage.error('操作失败')
  }
}

// 全部标记为已读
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
        type: 'warning'
      }
    )
    
    markingAll.value = true
    const response = await markAllAsRead()
    if (response.code === 200) {
      ElMessage.success('已全部标记为已读')
      loadNotifications()
      loadUnreadCount()
    } else {
      ElMessage.error(response.message || '操作失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('全部标记已读失败:', error)
      ElMessage.error('操作失败')
    }
  } finally {
    markingAll.value = false
  }
}

// 删除通知
async function handleDelete(notificationId) {
  try {
    await ElMessageBox.confirm(
      '确定要删除这条通知吗？',
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    const response = await deleteNotification(notificationId)
    if (response.code === 200) {
      ElMessage.success('删除成功')
      loadNotifications()
      loadUnreadCount()
    } else {
      ElMessage.error(response.message || '删除失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除通知失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

// 清空已读通知
async function handleClearRead() {
  try {
    await ElMessageBox.confirm(
      '确定要清空所有已读通知吗？此操作不可恢复。',
      '确认清空',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    clearing.value = true
    const response = await clearReadNotifications()
    if (response.code === 200) {
      ElMessage.success('已清空已读通知')
      loadNotifications()
    } else {
      ElMessage.error(response.message || '操作失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('清空已读失败:', error)
      ElMessage.error('操作失败')
    }
  } finally {
    clearing.value = false
  }
}
</script>

<style scoped>
.notification-center {
  padding: 20px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.actions {
  display: flex;
  gap: 10px;
}

.tab-badge {
  margin-left: 8px;
}

.notification-list-wrapper {
  min-height: 400px;
}

.pagination-wrapper {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}
</style>
