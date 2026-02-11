<template>
  <PageContainer title="通知中心">
    <template #actions>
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
    
    <!-- 通知列表容器 -->
    <div v-loading="loading" class="notification-list-container">
      <notification-list
        :notifications="notifications"
        @mark-read="handleMarkAsRead"
        @delete="handleDelete"
      />
      
      <!-- 分页区域 -->
      <div class="pagination-container" v-if="total > 0">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
      
      <!-- 无数据状态 -->
      <el-empty v-else-if="!loading" description="暂无通知" />
    </div>
  </PageContainer>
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
// 导入通用组件
import PageContainer from '@/components/common/PageContainer.vue'

// 状态管理
const activeTab = ref('all')
const notifications = ref([])
const loading = ref(false)
const markingAll = ref(false)
const clearing = ref(false)
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)
const unreadCount = ref(0)

/**
 * 加载通知列表
 */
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
    notifications.value = response.items
    total.value = response.total
  } catch (error) {
    console.error('加载通知失败:', error)
    ElMessage.error('加载通知失败')
  } finally {
    loading.value = false
  }
}

/**
 * 加载未读数量
 */
async function loadUnreadCount() {
  try {
    const response = await getUnreadCount()
    unreadCount.value = response.count
  } catch (error) {
    console.error('加载未读数失败:', error)
  }
}

/**
 * 处理标签页切换
 */
function handleTabChange() {
  currentPage.value = 1
  loadNotifications()
}

/**
 * 分页大小改变
 */
function handleSizeChange(size) {
  pageSize.value = size
  currentPage.value = 1
  loadNotifications()
}

/**
 * 页码改变
 */
function handlePageChange(page) {
  currentPage.value = page
  loadNotifications()
}

/**
 * 标记单条通知为已读
 */
async function handleMarkAsRead(notificationId) {
  try {
    await markAsRead(notificationId)
    ElMessage.success('已标记为已读')
    loadNotifications()
    loadUnreadCount()
  } catch (error) {
    console.error('标记已读失败:', error)
    ElMessage.error('操作失败')
  }
}

/**
 * 全部标记为已读
 */
async function handleMarkAllAsRead() {
  if (unreadCount.value === 0) return
  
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
    await markAllAsRead()
    ElMessage.success('已全部标记为已读')
    loadNotifications()
    loadUnreadCount()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('全部标记已读失败:', error)
      ElMessage.error(error.message || '操作失败')
    }
  } finally {
    markingAll.value = false
  }
}

/**
 * 处理通知删除
 */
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
    
    await deleteNotification(notificationId)
    ElMessage.success('删除成功')
    loadNotifications()
    loadUnreadCount()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除通知失败:', error)
      ElMessage.error(error.message || '删除失败')
    }
  }
}

/**
 * 清空已读通知
 */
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
    await clearReadNotifications()
    ElMessage.success('已清空已读通知')
    loadNotifications()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('清空已读失败:', error)
      ElMessage.error(error.message || '操作失败')
    }
  } finally {
    clearing.value = false
  }
}

onMounted(() => {
  loadNotifications()
  loadUnreadCount()
})
</script>

<style scoped>
.notification-list-container {
  margin-top: 16px;
  min-height: 400px;
}

.tab-badge {
  margin-left: 4px;
}

.pagination-container {
  margin-top: 24px;
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 768px) {
  .pagination-container {
    justify-content: center;
  }
}
</style>
