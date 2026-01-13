<template>
  <div class="column-list">
    <h1 class="page-title">专栏管理</h1>
    
    <!-- Column Table -->
    <el-card class="table-card" shadow="never">
      <el-table
        :data="columnList"
        v-loading="loading"
        style="width: 100%"
        stripe
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="专栏名称" min-width="150" />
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
            <el-button
              v-else
              type="warning"
              size="small"
              link
              @click="handleUnrecommend(row)"
            >
              取消推荐
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- Pagination -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.page_size"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import columnAPI from '@/api/admin/column'

const columnList = ref([])
const loading = ref(false)

const pagination = reactive({
  page: 1,
  page_size: 20,
  total: 0,
})

const loadColumnList = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      page_size: pagination.page_size,
    }
    
    const response = await columnAPI.getColumnList(params)
    if (response.code === 200) {
      columnList.value = response.data.items
      pagination.total = response.data.total
    }
  } catch (error) {
    console.error('Failed to load column list:', error)
    ElMessage.error('加载专栏列表失败')
  } finally {
    loading.value = false
  }
}

const handlePageChange = (page) => {
  pagination.page = page
  loadColumnList()
}

const handleSizeChange = (size) => {
  pagination.page_size = size
  pagination.page = 1
  loadColumnList()
}

const handleRecommend = async (column) => {
  try {
    await ElMessageBox.confirm(
      `确定要推荐专栏 "${column.name}" 吗？`,
      '确认推荐',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'success',
      }
    )
    
    const response = await columnAPI.recommendColumn(column.id)
    if (response.code === 200) {
      ElMessage.success('推荐成功')
      loadColumnList()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Failed to recommend column:', error)
      ElMessage.error('推荐失败')
    }
  }
}

const handleUnrecommend = async (column) => {
  try {
    await ElMessageBox.confirm(
      `确定要取消推荐专栏 "${column.name}" 吗？`,
      '确认取消推荐',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
    
    const response = await columnAPI.unrecommendColumn(column.id)
    if (response.code === 200) {
      ElMessage.success('取消推荐成功')
      loadColumnList()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Failed to unrecommend column:', error)
      ElMessage.error('取消推荐失败')
    }
  }
}

onMounted(() => {
  loadColumnList()
})
</script>

<style scoped>
.column-list {
  padding: 24px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 24px 0;
  font-family: 'Noto Serif TC', serif;
}

.table-card {
  margin-bottom: 16px;
}

.pagination-container {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 768px) {
  .column-list {
    padding: 16px;
  }
  
  .page-title {
    font-size: 20px;
    margin-bottom: 16px;
  }
  
  .pagination-container {
    justify-content: center;
  }
}
</style>
