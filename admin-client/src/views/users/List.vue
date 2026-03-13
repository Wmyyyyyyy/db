<template>
  <PageContainer title="用户管理">
    <!-- 搜索筛选 -->
    <SearchFilter v-model="filterForm" @search="handleSearch" @reset="handleReset">
      <el-form-item label="搜索">
        <el-input
          v-model="filterForm.search"
          placeholder="用户名或邮箱"
          clearable
          @clear="handleSearch"
          @keyup.enter="handleSearch"
        />
      </el-form-item>

      <el-form-item label="状态">
        <el-select
          v-model="filterForm.status"
          placeholder="全部状态"
          clearable
          style="width: 150px"
          @change="handleSearch"
        >
          <el-option label="正常" value="active" />
          <el-option label="禁用" value="disabled" />
          <el-option label="已删除" value="deleted" />
        </el-select>
      </el-form-item>
    </SearchFilter>

    <!-- 用户列表表格 -->
    <DataTable
      v-model:page="pagination.page"
      v-model:limit="pagination.page_size"
      :data="userList"
      :loading="loading"
      :total="pagination.total"
      @change="loadUserList"
    >
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="username" label="用户名" min-width="120" />
      <el-table-column prop="real_name" label="真实姓名" min-width="120" />
      <el-table-column prop="email" label="邮箱" min-width="180" />
      <el-table-column prop="role" label="角色" width="100">
        <template #default="{ row }">
          <el-tag v-if="row.role === 'admin'" type="danger" size="small">管理员</el-tag>
          <el-tag v-else type="info" size="small">普通用户</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100">
        <template #default="{ row }">
          <el-tag v-if="row.status === 'active'" type="success" size="small">正常</el-tag>
          <el-tag v-else-if="row.status === 'disabled'" type="warning" size="small">禁用</el-tag>
          <el-tag v-else type="info" size="small">已删除</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="created_at" label="注册时间" width="180">
        <template #default="{ row }">
          {{ formatDate(row.created_at) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="260" fixed="right">
        <template #default="{ row }">
          <div class="action-group">
            <el-button type="primary" size="small" link @click="handleViewDetail(row.id)">
              详情
            </el-button>
            <el-button
              v-if="row.status === 'active'"
              type="warning"
              size="small"
              link
              :loading="actionLoading.get(row.id)"
              @click="handleDisable(row)"
            >
              禁用
            </el-button>
            <el-button
              v-else
              type="success"
              size="small"
              link
              :loading="actionLoading.get(row.id)"
              @click="handleEnable(row)"
            >
              启用
            </el-button>

            <el-dropdown trigger="click" @command="command => handleRowCommand(command, row)">
              <el-button size="small" link type="info">
                更多
                <el-icon class="el-icon--right">
                  <ArrowDown />
                </el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="reset-password"> 重置密码 </el-dropdown-item>
                  <el-dropdown-item
                    v-if="row.status !== 'deleted'"
                    command="delete"
                    divided
                    class="danger-action"
                  >
                    删除
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </template>
      </el-table-column>
    </DataTable>
  </PageContainer>
</template>

<script setup>
  import userAPI from '@/api/admin/user'
  import { ArrowDown } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { onMounted, reactive, ref } from 'vue'
  import { useRouter } from 'vue-router'
  // 导入通用组件
  import DataTable from '@/components/common/DataTable.vue'
  import PageContainer from '@/components/common/PageContainer.vue'
  import SearchFilter from '@/components/common/SearchFilter.vue'

  const router = useRouter()

  // 数据定义
  const userList = ref([])
  const loading = ref(false)
  const actionLoading = ref(new Map())

  // 搜索表单
  const filterForm = reactive({
    search: '',
    status: '',
  })

  // 分页配置
  const pagination = reactive({
    page: 1,
    page_size: 20,
    total: 0,
  })

  /**
   * 加载用户列表数据
   */
  const loadUserList = async () => {
    loading.value = true
    try {
      const params = {
        page: pagination.page,
        page_size: pagination.page_size,
        search: filterForm.search || undefined,
        status: filterForm.status || undefined,
      }

      const response = await userAPI.getUserList(params)
      userList.value = response.items
      pagination.total = response.total
    } catch (error) {
      console.error('Failed to load user list:', error)
      ElMessage.error('加载用户列表失败')
    } finally {
      loading.value = false
    }
  }

  /**
   * 处理搜索查询
   */
  const handleSearch = () => {
    pagination.page = 1
    loadUserList()
  }

  /**
   * 处理搜索重置
   */
  const handleReset = () => {
    filterForm.search = ''
    filterForm.status = ''
    pagination.page = 1
    loadUserList()
  }

  /**
   * 查看用户详情
   */
  const handleViewDetail = userId => {
    router.push(`/users/detail/${userId}`)
  }

  /**
   * 禁用用户
   */
  const handleDisable = async user => {
    try {
      await ElMessageBox.confirm(`确定要禁用用户 "${user.username}" 吗？`, '确认禁用', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      actionLoading.value.set(user.id, true)
      await userAPI.disableUser(user.id)
      ElMessage.success('禁用成功')
      loadUserList()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('Failed to disable user:', error)
        ElMessage.error(error.message || '禁用失败')
      }
    } finally {
      actionLoading.value.delete(user.id)
    }
  }

  /**
   * 启用用户
   */
  const handleEnable = async user => {
    try {
      await ElMessageBox.confirm(`确定要启用用户 "${user.username}" 吗？`, '确认启用', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'success',
      })

      actionLoading.value.set(user.id, true)
      await userAPI.enableUser(user.id)
      ElMessage.success('启用成功')
      loadUserList()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('Failed to enable user:', error)
        ElMessage.error(error.message || '启用失败')
      }
    } finally {
      actionLoading.value.delete(user.id)
    }
  }

  /**
   * 重置用户密码
   */
  const handleResetPassword = async user => {
    try {
      await ElMessageBox.confirm(
        `确定要重置用户 "${user.username}" 的密码吗？新密码将通过邮件发送给用户。`,
        '确认重置密码',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )

      await userAPI.resetPassword(user.id)
      ElMessage.success('密码重置成功，新密码已发送至用户邮箱')
    } catch (error) {
      if (error !== 'cancel') {
        console.error('Failed to reset password:', error)
        ElMessage.error(error.message || '密码重置失败')
      }
    }
  }

  /**
   * 删除用户
   */
  const handleDelete = async user => {
    try {
      await ElMessageBox.confirm(
        `确定要删除用户 "${user.username}" 吗？此操作不可恢复！`,
        '确认删除',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'error',
        }
      )

      await userAPI.deleteUser(user.id)
      ElMessage.success('删除成功')
      loadUserList()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('Failed to delete user:', error)
        ElMessage.error(error.message || '删除失败')
      }
    }
  }

  const handleRowCommand = (command, row) => {
    switch (command) {
      case 'reset-password':
        handleResetPassword(row)
        break
      case 'delete':
        handleDelete(row)
        break
      default:
        break
    }
  }

  /**
   * 格式化日期显示
   */
  const formatDate = dateString => {
    if (!dateString) {
      return '-'
    }
    const date = new Date(dateString)
    return date.toLocaleString('zh-CN')
  }

  // 生命周期钩子
  onMounted(() => {
    loadUserList()
  })
</script>

<style scoped>
  .action-group {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  :deep(.danger-action) {
    color: var(--color-danger);
  }
</style>
