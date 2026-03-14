<template>
  <PageContainer title="博客管理" description="查看和管理用户发布的博客文章">
    <!-- 筛选区域 -->
    <SearchFilter v-model="filterForm" @search="handleSearch" @reset="handleReset">
      <el-form-item label="搜索">
        <el-input
          v-model="filterForm.search"
          placeholder="标题或作者"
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
          <el-option label="已发布" value="published" />
          <el-option label="草稿" value="draft" />
          <el-option label="已删除" value="deleted" />
        </el-select>
      </el-form-item>
    </SearchFilter>

    <!-- 博客表格 -->
    <DataTable
      v-model:page="pagination.page"
      v-model:limit="pagination.page_size"
      :data="blogList"
      :loading="loading"
      :total="pagination.total"
      @change="loadBlogList"
    >
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip>
        <template #default="{ row }">
          <el-link :href="getBlogUrl(row)" target="_blank" type="primary" :underline="false">
            {{ row.title }}
          </el-link>
        </template>
      </el-table-column>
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
    </DataTable>
  </PageContainer>
</template>

<script setup>
  import { ref, reactive, onMounted } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import contentAPI from '@/api/admin/content'
  import { getWebClientURL } from '@/utils/envConfig'
  import PageContainer from '@/components/common/PageContainer.vue'
  import SearchFilter from '@/components/common/SearchFilter.vue'
  import DataTable from '@/components/common/DataTable.vue'

  // 博客数据
  const blogList = ref([])
  const loading = ref(false)

  // 筛选表单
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
   * 加载博客列表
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
      blogList.value = response.items
      pagination.total = response.total
    } catch (error) {
      console.error('Failed to load blog list:', error)
      ElMessage.error(error.message || '加载博客列表失败')
    } finally {
      loading.value = false
    }
  }

  /**
   * 处理搜索
   */
  const handleSearch = () => {
    pagination.page = 1
    loadBlogList()
  }

  /**
   * 处理重置
   */
  const handleReset = () => {
    filterForm.search = ''
    filterForm.status = ''
    pagination.page = 1
    loadBlogList()
  }

  /**
   * 处理删除博客
   */
  const handleDelete = async blog => {
    try {
      await ElMessageBox.confirm(
        `<div class="delete-confirmation">
        <p class="warning-text">⚠️ 删除操作不可恢复！</p>
        <p>确定要删除博客 <strong>"${blog.title}"</strong> 吗？</p>
      </div>`,
        '确认删除',
        {
          confirmButtonText: '确定删除',
          cancelButtonText: '取消',
          type: 'error',
          dangerouslyUseHTMLString: true,
          customClass: 'delete-confirm-box',
          confirmButtonClass: 'delete-confirm-btn',
          cancelButtonClass: 'delete-cancel-btn',
        }
      )

      await contentAPI.deleteBlog(blog.id)
      ElMessage.success('删除成功')
      loadBlogList()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('Failed to delete blog:', error)
        ElMessage.error(error.message || '删除失败')
      }
    }
  }

  /**
   * 处理恢复博客
   */
  const handleRestore = async blog => {
    try {
      await ElMessageBox.confirm(`确定要恢复博客 "${blog.title}" 吗？`, '确认恢复', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'success',
      })

      await contentAPI.restoreBlog(blog.id)
      ElMessage.success('恢复成功')
      loadBlogList()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('Failed to restore blog:', error)
        ElMessage.error(error.message || '恢复失败')
      }
    }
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

  const getBlogUrl = blog => {
    return `${getWebClientURL()}/blog/${blog.id}`
  }

  onMounted(() => {
    loadBlogList()
  })
</script>

<style scoped>
  /* 删除确认弹窗样式 */
  :deep(.delete-confirm-box) {
    .el-message-box__header {
      padding: 20px 20px 0;

      .el-message-box__title {
        font-size: 18px;
        font-weight: 600;
        color: #303133;
      }
    }

    .el-message-box__content {
      padding: 20px;

      .delete-confirmation {
        .warning-text {
          color: #f56c6c;
          font-weight: 600;
          margin-bottom: 12px;
          font-size: 15px;
        }

        p {
          margin: 0;
          color: #606266;
          line-height: 1.6;
        }

        strong {
          color: #303133;
          font-weight: 600;
        }
      }
    }

    .el-message-box__footer {
      padding: 10px 20px 20px;
      gap: 12px;

      .delete-confirm-btn {
        background-color: #f56c6c;
        border-color: #f56c6c;
        color: #fff;

        &:hover {
          background-color: #f78989;
          border-color: #f78989;
        }

        &:active {
          background-color: #dd6161;
          border-color: #dd6161;
        }
      }

      .delete-cancel-btn {
        background-color: #fff;
        border-color: #dcdfe6;
        color: #606266;

        &:hover {
          background-color: #f5f7fa;
          border-color: #c0c4cc;
        }
      }
    }
  }
</style>
