<template>
  <div class="blog-list">
    <h1 class="page-title">博客管理</h1>
    
    <!-- Search and Filter -->
    <el-card class="filter-card" shadow="never">
      <el-form :inline="true" :model="filterForm" class="filter-form">
        <el-form-item label="搜索">
          <el-input
            v-model="filterForm.search"
            placeholder="标题或作者"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
          >
            <template #append>
              <el-button :icon="Search" @click="handleSearch" />
            </template>
          </el-input>
        </el-form-item>
        
        <el-form-item label="状态">
          <el-select
            v-model="filterForm.status"
            placeholder="全部状态"
            clearable
            @change="handleSearch"
            style="width: 150px"
          >
            <el-option label="已发布" value="published" />
            <el-option label="草稿" value="draft" />
            <el-option label="已删除" value="deleted" />
          </el-select>
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
    
    <!-- Blog Table -->
    <el-card class="table-card" shadow="never">
      <el-table
        :data="blogList"
        v-loading="loading"
        style="width: 100%"
        stripe
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
        <el-table-column prop="author" label="作者" width="120">
          <template #default="{ row }">
            {{ row.author?.username || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="view_count" label="浏览量" width="100" align="right" />
        <el-table-column prop="comment_count" label="评论数" width="100" align="right" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.status === 'published'" type="success" size="small">已发布</el-tag>
            <el-tag v-else-if="row.status === 'draft'" type="info" size="small">草稿</el-tag>
            <el-tag v-else type="warning" size="small">已删除</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="published_at" label="发布时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.published_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.status !== 'deleted'"
              type="danger"
              size="small"
              link
              @click="handleDelete(row)"
            >
              删除
            </el-button>
            <el-button
              v-if="row.status === 'deleted'"
              type="success"
              size="small"
              link
              @click="handleRestore(row)"
            >
              恢复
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
import { Search } from '@element-plus/icons-vue'
import contentAPI from '@/api/admin/content'

// Data
const blogList = ref([])
const loading = ref(false)

// Filter form
const filterForm = reactive({
  search: '',
  status: '',
})

// Pagination
const pagination = reactive({
  page: 1,
  page_size: 20,
  total: 0,
})

/**
 * Load blog list
 */
const loadBlogList = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      page_size: pagination.page_size,
      search: filterForm.search || undefined,
      status: filterForm.status || undefined,
    }
    
    const response = await contentAPI.getBlogList(params)
    if (response.code === 200) {
      blogList.value = response.data.items
      pagination.total = response.data.total
    }
  } catch (error) {
    console.error('Failed to load blog list:', error)
    ElMessage.error('加载博客列表失败')
  } finally {
    loading.value = false
  }
}

/**
 * Handle search
 */
const handleSearch = () => {
  pagination.page = 1
  loadBlogList()
}

/**
 * Handle reset
 */
const handleReset = () => {
  filterForm.search = ''
  filterForm.status = ''
  pagination.page = 1
  loadBlogList()
}

/**
 * Handle page change
 */
const handlePageChange = (page) => {
  pagination.page = page
  loadBlogList()
}

/**
 * Handle page size change
 */
const handleSizeChange = (size) => {
  pagination.page_size = size
  pagination.page = 1
  loadBlogList()
}

/**
 * Handle delete blog
 */
const handleDelete = async (blog) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除博客 "${blog.title}" 吗？`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
    
    const response = await contentAPI.deleteBlog(blog.id)
    if (response.code === 200) {
      ElMessage.success('删除成功')
      loadBlogList()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Failed to delete blog:', error)
      ElMessage.error('删除失败')
    }
  }
}

/**
 * Handle restore blog
 */
const handleRestore = async (blog) => {
  try {
    await ElMessageBox.confirm(
      `确定要恢复博客 "${blog.title}" 吗？`,
      '确认恢复',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'success',
      }
    )
    
    const response = await contentAPI.restoreBlog(blog.id)
    if (response.code === 200) {
      ElMessage.success('恢复成功')
      loadBlogList()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Failed to restore blog:', error)
      ElMessage.error('恢复失败')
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
  loadBlogList()
})
</script>

<style scoped>
.blog-list {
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

/* Responsive */
@media (max-width: 768px) {
  .blog-list {
    padding: 16px;
  }
  
  .page-title {
    font-size: 20px;
    margin-bottom: 16px;
  }
  
  .filter-form {
    display: block;
  }
  
  .filter-form :deep(.el-form-item) {
    display: block;
    margin-right: 0;
  }
  
  .pagination-container {
    justify-content: center;
  }
}
</style>
