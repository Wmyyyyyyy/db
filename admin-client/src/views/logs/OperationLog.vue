<template>
  <PageContainer title="操作日志" description="查看系统管理员的操作记录">
    <!-- 筛选区域 -->
    <SearchFilter v-model="filterForm" @search="handleSearch" @reset="handleReset">
      <el-form-item label="操作者">
        <el-input
          v-model="filterForm.operator"
          placeholder="用户名"
          clearable
          @clear="handleSearch"
        />
      </el-form-item>

      <el-form-item label="操作类型">
        <el-select
          v-model="filterForm.action_type"
          placeholder="全部类型"
          clearable
          @change="handleSearch"
        >
          <el-option label="用户管理" value="user_management" />
          <el-option label="内容管理" value="content_management" />
          <el-option label="系统配置" value="system_config" />
        </el-select>
      </el-form-item>

      <el-form-item label="时间范围">
        <el-date-picker
          v-model="filterForm.dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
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
      @change="loadLogList"
    >
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="operator" label="操作者" width="120">
        <template #default="{ row }">
          {{ row.operator?.username || '-' }}
        </template>
      </el-table-column>
      <el-table-column prop="action_type" label="操作类型" width="150" />
      <el-table-column prop="description" label="操作描述" min-width="200" show-overflow-tooltip />
      <el-table-column prop="ip_address" label="IP地址" width="150" />
      <el-table-column prop="created_at" label="操作时间" width="180">
        <template #default="{ row }">
          {{ formatDate(row.created_at) }}
        </template>
      </el-table-column>
    </DataTable>
  </PageContainer>
</template>

<script setup>
  import { ref, reactive, onMounted } from 'vue'
  import { ElMessage } from 'element-plus'
  import logAPI from '@/api/admin/log'
  import PageContainer from '@/components/common/PageContainer.vue'
  import SearchFilter from '@/components/common/SearchFilter.vue'
  import DataTable from '@/components/common/DataTable.vue'

  // 日志数据
  const logList = ref([])
  const loading = ref(false)

  // 筛选表单
  const filterForm = reactive({
    operator: '',
    action_type: '',
    dateRange: null,
  })

  // 分页配置
  const pagination = reactive({
    page: 1,
    page_size: 20,
    total: 0,
  })

  /**
   * 加载操作日志列表
   */
  const loadLogList = async () => {
    loading.value = true
    try {
      const params = {
        page: pagination.page,
        page_size: pagination.page_size,
        operator: filterForm.operator || undefined,
        action_type: filterForm.action_type || undefined,
        date_from: filterForm.dateRange?.[0] || undefined,
        date_to: filterForm.dateRange?.[1] || undefined,
      }

      const response = await logAPI.getOperationLogs(params)
      logList.value = response.items
      pagination.total = response.total
    } catch (error) {
      console.error('Failed to load log list:', error)
      ElMessage.error('加载日志列表失败')
    } finally {
      loading.value = false
    }
  }

  /**
   * 处理搜索
   */
  const handleSearch = () => {
    pagination.page = 1
    loadLogList()
  }

  /**
   * 处理重置
   */
  const handleReset = () => {
    filterForm.operator = ''
    filterForm.action_type = ''
    filterForm.dateRange = null
    pagination.page = 1
    loadLogList()
  }

  /**
   * 格式化日期
   */
  const formatDate = dateString => {
    if (!dateString) {
      return '-'
    }
    const date = new Date(dateString)
    return date.toLocaleString('zh-CN')
  }

  onMounted(() => {
    loadLogList()
  })
</script>

<style scoped>
  /* 页面样式已由通用组件处理 */
</style>
