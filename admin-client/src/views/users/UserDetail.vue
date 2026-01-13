<template>
  <div class="user-detail">
    <div class="page-header">
      <el-button :icon="ArrowLeft" @click="goBack">返回</el-button>
      <h1 class="page-title">用户详情</h1>
    </div>
    
    <el-card v-loading="loading" class="detail-card" shadow="never">
      <template v-if="!loading && userDetail">
        <!-- Basic Info -->
        <div class="section">
          <h3 class="section-title">基本信息</h3>
          <el-descriptions :column="2" border>
            <el-descriptions-item label="用户ID">
              {{ userDetail.id }}
            </el-descriptions-item>
            <el-descriptions-item label="用户名">
              {{ userDetail.username }}
            </el-descriptions-item>
            <el-descriptions-item label="邮箱">
              {{ userDetail.email }}
            </el-descriptions-item>
            <el-descriptions-item label="昵称">
              {{ userDetail.nickname || '-' }}
            </el-descriptions-item>
            <el-descriptions-item label="角色">
              <el-tag v-if="userDetail.role === 'admin'" type="danger">管理员</el-tag>
              <el-tag v-else type="info">普通用户</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="状态">
              <el-tag v-if="userDetail.status === 'active'" type="success">正常</el-tag>
              <el-tag v-else-if="userDetail.status === 'disabled'" type="warning">禁用</el-tag>
              <el-tag v-else type="info">已删除</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="注册时间" :span="2">
              {{ formatDate(userDetail.created_at) }}
            </el-descriptions-item>
            <el-descriptions-item label="个人简介" :span="2">
              {{ userDetail.bio || '-' }}
            </el-descriptions-item>
          </el-descriptions>
        </div>
        
        <!-- Statistics -->
        <div class="section">
          <h3 class="section-title">活动统计</h3>
          <el-row :gutter="20">
            <el-col :xs="12" :sm="6">
              <div class="stat-item">
                <div class="stat-value">{{ userDetail.stats?.post_count || 0 }}</div>
                <div class="stat-label">发帖数</div>
              </div>
            </el-col>
            <el-col :xs="12" :sm="6">
              <div class="stat-item">
                <div class="stat-value">{{ userDetail.stats?.comment_count || 0 }}</div>
                <div class="stat-label">评论数</div>
              </div>
            </el-col>
            <el-col :xs="12" :sm="6">
              <div class="stat-item">
                <div class="stat-value">{{ userDetail.stats?.follower_count || 0 }}</div>
                <div class="stat-label">粉丝数</div>
              </div>
            </el-col>
            <el-col :xs="12" :sm="6">
              <div class="stat-item">
                <div class="stat-value">{{ userDetail.stats?.following_count || 0 }}</div>
                <div class="stat-label">关注数</div>
              </div>
            </el-col>
          </el-row>
        </div>
        
        <!-- Actions -->
        <div class="section">
          <h3 class="section-title">操作</h3>
          <el-space wrap>
            <el-button
              v-if="userDetail.status === 'active'"
              type="warning"
              @click="handleDisable"
            >
              禁用用户
            </el-button>
            <el-button
              v-if="userDetail.status === 'disabled'"
              type="success"
              @click="handleEnable"
            >
              启用用户
            </el-button>
            <el-button
              type="info"
              @click="handleResetPassword"
            >
              重置密码
            </el-button>
            <el-button
              v-if="userDetail.status !== 'deleted'"
              type="danger"
              @click="handleDelete"
            >
              删除用户
            </el-button>
          </el-space>
        </div>
      </template>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft } from '@element-plus/icons-vue'
import userAPI from '@/api/admin/user'
import { formatUserStats } from '@/utils/statistics'

const router = useRouter()
const route = useRoute()

// Data
const userDetail = ref(null)
const loading = ref(false)

// Get user ID from route
const userId = route.params.id

/**
 * Load user detail
 */
const loadUserDetail = async () => {
  loading.value = true
  try {
    const response = await userAPI.getUserDetail(userId)
    if (response.code === 200) {
      // 格式化统计信息
      userDetail.value = formatUserStats(response.data)
    }
  } catch (error) {
    console.error('Failed to load user detail:', error)
    ElMessage.error('加载用户详情失败')
  } finally {
    loading.value = false
  }
}

/**
 * Go back
 */
const goBack = () => {
  router.back()
}

/**
 * Handle disable user
 */
const handleDisable = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要禁用用户 "${userDetail.value.username}" 吗？`,
      '确认禁用',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
    
    const response = await userAPI.disableUser(userId)
    if (response.code === 200) {
      ElMessage.success('禁用成功')
      loadUserDetail()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Failed to disable user:', error)
      ElMessage.error('禁用失败')
    }
  }
}

/**
 * Handle enable user
 */
const handleEnable = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要启用用户 "${userDetail.value.username}" 吗？`,
      '确认启用',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'success',
      }
    )
    
    const response = await userAPI.enableUser(userId)
    if (response.code === 200) {
      ElMessage.success('启用成功')
      loadUserDetail()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Failed to enable user:', error)
      ElMessage.error('启用失败')
    }
  }
}

/**
 * Handle reset password
 */
const handleResetPassword = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要重置用户 "${userDetail.value.username}" 的密码吗？新密码将通过邮件发送给用户。`,
      '确认重置密码',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
    
    const response = await userAPI.resetPassword(userId)
    if (response.code === 200) {
      ElMessage.success('密码重置成功，新密码已发送至用户邮箱')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Failed to reset password:', error)
      ElMessage.error('密码重置失败')
    }
  }
}

/**
 * Handle delete user
 */
const handleDelete = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要删除用户 "${userDetail.value.username}" 吗？此操作不可恢复！`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'error',
      }
    )
    
    const response = await userAPI.deleteUser(userId)
    if (response.code === 200) {
      ElMessage.success('删除成功')
      router.push('/users/list')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Failed to delete user:', error)
      ElMessage.error('删除失败')
    }
  }
}

/**
 * Format date
 */
const formatDate = (dateString) => {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN')
}

// Lifecycle
onMounted(() => {
  loadUserDetail()
})
</script>

<style scoped>
.user-detail {
  padding: 24px;
}

.page-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #1e293b;
  margin: 0;
  font-family: 'Noto Serif TC', serif;
}

.detail-card {
  margin-bottom: 16px;
}

.section {
  margin-bottom: 32px;
}

.section:last-child {
  margin-bottom: 0;
}

.section-title {
  font-size: 18px;
  font-weight: 500;
  color: #1e293b;
  margin: 0 0 16px 0;
  padding-bottom: 8px;
  border-bottom: 2px solid #e2e8f0;
}

.stat-item {
  text-align: center;
  padding: 16px;
  background: #f8fafc;
  border-radius: 8px;
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  color: #3b82f6;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  color: #64748b;
}

/* Responsive */
@media (max-width: 768px) {
  .user-detail {
    padding: 16px;
  }
  
  .page-title {
    font-size: 20px;
  }
  
  .section-title {
    font-size: 16px;
  }
  
  .stat-value {
    font-size: 24px;
  }
}
</style>
