<template>
  <PageContainer title="登录日志" description="查看管理员及用户的登录记录">
    <!-- 筛选区域 -->
    <SearchFilter v-model="filterForm" @search="handleSearch" @reset="handleReset">
      <el-form-item label="用户名">
        <el-input
          v-model="filterForm.username"
          placeholder="搜索用户名"
          clearable
          @clear="handleSearch"
          @keyup.enter="handleSearch"
        />
      </el-form-item>

      <el-form-item label="IP地址">
        <el-input
          v-model="filterForm.ip_address"
          placeholder="IP地址"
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
          @change="handleSearch"
        >
          <el-option label="成功" value="success" />
          <el-option label="失败" value="failed" />
        </el-select>
      </el-form-item>

      <el-form-item label="时间范围">
        <el-date-picker
          v-model="filterForm.dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          format="YYYY-MM-DD"
          value-format="YYYY-MM-DD"
          @change="handleSearch"
        />
      </el-form-item>
    </SearchFilter>

    <!-- 日志表格 -->
    <DataTable
      v-model:page="pagination.page"
      v-model:limit="pagination.page_size"
      :data="logList"
      :loading="loading"
      :total="pagination.total"
      @change="loadLoginLogs"
    >
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="username" label="用户名" width="150" />
      <el-table-column prop="ip_address" label="IP地址" width="150" />
      <el-table-column prop="status" label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.status === 'success' ? 'success' : 'danger'">
            {{ row.status === 'success' ? '成功' : '失败' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="error_reason" label="失败原因" min-width="200">
        <template #default="{ row }">
          <span v-if="row.error_reason" class="error-reason">
            {{ row.error_reason }}
          </span>
          <span v-else class="text-muted">-</span>
        </template>
      </el-table-column>
      <el-table-column prop="login_time" label="登录时间" width="180" />
    </DataTable>
  </PageContainer>
</template>

<script setup>
  import { ref, reactive, onMounted } from 'vue'
  import { ElMessage } from 'element-plus'
  import request from '@/utils/request'
  import PageContainer from '@/components/common/PageContainer.vue'
  import SearchFilter from '@/components/common/SearchFilter.vue'
  import DataTable from '@/components/common/DataTable.vue'

  // 筛选表单
  const filterForm = reactive({
    username: '',
    ip_address: '',
    status: '',
    dateRange: null,
  })

  // 分页配置
  const pagination = reactive({
    page: 1,
    page_size: 20,
    total: 0,
  })

  // 数据
  const logList = ref([])
  const loading = ref(false)

  /**
   * 加载登录日志列表
   */
  const loadLoginLogs = async () => {
    loading.value = true

    try {
      const params = {
        page: pagination.page,
        page_size: pagination.page_size,
      }

      // 添加筛选参数
      if (filterForm.username) {
        params.username = filterForm.username
      }
      if (filterForm.ip_address) {
        params.ip_address = filterForm.ip_address
      }
      if (filterForm.status) {
        params.status = filterForm.status
      }
      if (filterForm.dateRange && filterForm.dateRange.length === 2) {
        params.date_from = filterForm.dateRange[0]
        params.date_to = filterForm.dateRange[1]
      }

      const response = await request({
        url: '/users/login-logs/',
        method: 'get',
        params,
      })

      logList.value = response.items
      pagination.total = response.total
    } catch (error) {
      console.error('Failed to load login logs:', error)
      ElMessage.error('加载登录日志失败')
    } finally {
      loading.value = false
    }
  }

  /**
   * 处理搜索
   */
  const handleSearch = () => {
    pagination.page = 1
    loadLoginLogs()
  }

  /**
   * 处理重置
   */
  const handleReset = () => {
    filterForm.username = ''
    filterForm.ip_address = ''
    filterForm.status = ''
    filterForm.dateRange = null
    pagination.page = 1
    loadLoginLogs()
  }

  // 挂载时加载数据
  onMounted(() => {
    loadLoginLogs()
  })
</script>

<style scoped>
  .error-reason {
    color: #f56c6c;
  }
  .text-muted {
    color: #909399;
  }
</style>
