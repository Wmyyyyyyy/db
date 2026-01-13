<template>
  <div class="comment-list">
    <h1 class="page-title">评论管理</h1>
    
    <!-- Search and Filter -->
    <el-card class="filter-card" shadow="never">
      <el-form :inline="true" :model="filterForm" class="filter-form">
        <el-form-item label="内容类型">
          <el-select
            v-model="filterForm.content_type"
            placeholder="全部类型"
            clearable
            @change="handleSearch"
            style="width: 150px"
          >
            <el-option label="博客" value="blog" />
            <el-option label="问题" value="question" />
            <el-option label="答案" value="answer" />
          </el-select>
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
    
    <!-- Comment Table -->
    <el-card class="table-card" shadow="never">
      <el-table
        :data="commentList"
        v-loading="loading"
        style="width: 100%"
        stripe
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="content" label="评论内容" min-width="200" show-overflow-tooltip />
        <el-table-column prop="author" label="作者" width="120">
          <template #default="{ row }">
            {{ row.author?.username || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="content_type" label="类型" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.content_type === 'blog'" type="primary" size="small">博客</el-tag>
            <el-tag v-else-if="row.content_type === 'question'" type="success" size="small">问题</el-tag>
            <el-tag v-else type="info" size="small">答案</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button
              type="danger"
              size="small"
              link
              @click="handleDelete(row)"
            >
              删除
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
import contentAPI from '@/api/admin/content'

const commentList = ref([])
const loading = ref(false)

const filterForm = reactive({
  content_type: '',
})

const pagination = reactive({
  page: 1,
  page_size: 20,
  total: 0,
})

const loadCommentList = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      page_size: pagination.page_size,
      content_type: filterForm.content_type || undefined,
    }
    
    const response = await contentAPI.getCommentList(params)
    if (response.code === 200) {
      commentList.value = response.data.items
      pagination.total = response.data.total
    }
  } catch (error) {
    console.error('Failed to load comment list:', error)
    ElMessage.error('加载评论列表失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadCommentList()
}

const handleReset = () => {
  filterForm.content_type = ''
  pagination.page = 1
  loadCommentList()
}

const handlePageChange = (page) => {
  pagination.page = page
  loadCommentList()
}

const handleSizeChange = (size) => {
  pagination.page_size = size
  pagination.page = 1
  loadCommentList()
}

const handleDelete = async (comment) => {
  try {
    await ElMessageBox.confirm(
      '确定要删除这条评论吗？',
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
    
    const response = await contentAPI.deleteComment(comment.id)
    if (response.code === 200) {
      ElMessage.success('删除成功')
      loadCommentList()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Failed to delete comment:', error)
      ElMessage.error('删除失败')
    }
  }
}

const formatDate = (dateString) => {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN')
}

onMounted(() => {
  loadCommentList()
})
</script>

<style scoped>
.comment-list {
  padding: 24px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 24px 0;
  font-family: 'Noto Serif TC', serif;
}

.filter-card {
  margin-bottom: 16px;
}

.filter-form {
  margin-bottom: 0;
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
  .comment-list {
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
