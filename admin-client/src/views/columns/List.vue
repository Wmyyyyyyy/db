<template>
  <PageContainer title="专栏管理">
    <!-- 专栏列表表格 -->
    <DataTable
      v-model:page="pagination.page"
      v-model:limit="pagination.page_size"
      :data="columnList"
      :loading="loading"
      :total="pagination.total"
      @change="loadColumnList"
    >
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="name" label="专栏名称" min-width="150">
        <template #default="{ row }">
          <el-link :href="getColumnUrl(row)" target="_blank" type="primary" :underline="false">
            {{ row.name }}
          </el-link>
        </template>
      </el-table-column>
      <el-table-column prop="author" label="作者" width="120">
        <template #default="{ row }">
          {{ row.author?.username || '-' }}
        </template>
      </el-table-column>
      <el-table-column prop="post_count" label="文章数" width="100" align="right" />
      <el-table-column prop="subscriber_count" label="订阅数" width="100" align="right" />
      <el-table-column prop="is_recommended" label="推荐" width="100">
        <template #default="{ row }">
          <el-tag v-if="row.is_recommended" type="success" size="small">已推荐</el-tag>
          <el-tag v-else type="info" size="small">未推荐</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button
            v-if="!row.is_recommended"
            type="success"
            size="small"
            link
            @click="handleRecommend(row)"
          >
            推荐
          </el-button>
          <el-button v-else type="warning" size="small" link @click="handleUnrecommend(row)">
            取消推荐
          </el-button>
        </template>
      </el-table-column>
    </DataTable>
  </PageContainer>
</template>

<script setup>
  import { ref, reactive, onMounted } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import columnAPI from '@/api/admin/column'
  import { getWebClientURL } from '@/utils/envConfig'
  // 导入通用组件
  import PageContainer from '@/components/common/PageContainer.vue'
  import DataTable from '@/components/common/DataTable.vue'

  // 专栏列表数据
  const columnList = ref([])
  const loading = ref(false)

  // 分页配置
  const pagination = reactive({
    page: 1,
    page_size: 20,
    total: 0,
  })

  /**
   * 加载专栏列表
   */
  const loadColumnList = async () => {
    loading.value = true
    try {
      const params = {
        page: pagination.page,
        page_size: pagination.page_size,
      }

      const response = await columnAPI.getColumnList(params)
      columnList.value = response.items
      pagination.total = response.total
    } catch (error) {
      console.error('Failed to load column list:', error)
      ElMessage.error('加载专栏列表失败')
    } finally {
      loading.value = false
    }
  }

  /**
   * 推荐专栏
   */
  const handleRecommend = async column => {
    try {
      await ElMessageBox.confirm(`确定要推荐专栏 "${column.name}" 吗？`, '确认推荐', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'success',
      })

      await columnAPI.recommendColumn(column.id)
      ElMessage.success('推荐成功')
      loadColumnList()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('Failed to recommend column:', error)
        ElMessage.error('推荐失败')
      }
    }
  }

  /**
   * 取消推荐专栏
   */
  const handleUnrecommend = async column => {
    try {
      await ElMessageBox.confirm(`确定要取消推荐专栏 "${column.name}" 吗？`, '确认取消推荐', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      await columnAPI.unrecommendColumn(column.id)
      ElMessage.success('取消推荐成功')
      loadColumnList()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('Failed to unrecommend column:', error)
        ElMessage.error('取消推荐失败')
      }
    }
  }

  const getColumnUrl = column => {
    return `${getWebClientURL()}/columns/${column.id}`
  }

  onMounted(() => {
    loadColumnList()
  })
</script>

<style scoped>
  /* 样式已由通用组件处理 */
</style>
