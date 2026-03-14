<template>
  <PageContainer title="评论管理" description="查看和管理用户对博客发表的评论">
    <!-- 筛选区域 -->
    <SearchFilter v-model="filterForm" @search="handleSearch" @reset="handleReset">
      <el-form-item label="内容类型">
        <el-select
          v-model="filterForm.content_type"
          placeholder="全部类型"
          clearable
          style="width: 150px"
          @change="handleSearch"
        >
          <el-option label="博客" value="blog" />
        </el-select>
      </el-form-item>
    </SearchFilter>

    <!-- 评论表格 -->
    <DataTable
      v-model:page="pagination.page"
      v-model:limit="pagination.page_size"
      :data="commentList"
      :loading="loading"
      :total="pagination.total"
      @change="loadCommentList"
    >
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="content" label="评论内容" min-width="200" show-overflow-tooltip />
      <el-table-column label="博客标题" min-width="200" show-overflow-tooltip>
        <template #default="{ row }">
          <el-link
            v-if="row.blog_title"
            :href="getBlogUrl(row)"
            target="_blank"
            type="primary"
            :underline="false"
          >
            {{ row.blog_title }}
          </el-link>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column prop="author" label="作者" width="120">
        <template #default="{ row }">
          {{ row.author?.username || '-' }}
        </template>
      </el-table-column>
      <el-table-column prop="content_type" label="类型" width="100">
        <template #default="{ row }">
          <el-tag v-if="row.content_type === 'blog'" type="primary" size="small">博客</el-tag>
          <el-tag v-else type="info" size="small">其他</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="created_at" label="创建时间" width="180">
        <template #default="{ row }">
          {{ formatDate(row.created_at) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="100" fixed="right">
        <template #default="{ row }">
          <el-button type="danger" size="small" link @click="handleDelete(row)"> 删除 </el-button>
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

  // 评论数据
  const commentList = ref([])
  const loading = ref(false)

  // 筛选表单
  const filterForm = reactive({
    content_type: '',
  })

  // 分页配置
  const pagination = reactive({
    page: 1,
    page_size: 20,
    total: 0,
  })

  /**
   * 加载评论列表
   */
  const loadCommentList = async () => {
    loading.value = true
    try {
      const params = {
        page: pagination.page,
        page_size: pagination.page_size,
        content_type: filterForm.content_type || undefined,
      }

      const response = await contentAPI.getCommentList(params)
      commentList.value = response.items
      pagination.total = response.total
    } catch (error) {
      console.error('Failed to load comment list:', error)
      ElMessage.error('加载评论列表失败')
    } finally {
      loading.value = false
    }
  }

  /**
   * 处理搜索
   */
  const handleSearch = () => {
    pagination.page = 1
    loadCommentList()
  }

  /**
   * 处理重置
   */
  const handleReset = () => {
    filterForm.content_type = ''
    pagination.page = 1
    loadCommentList()
  }

  /**
   * 处理删除评论
   */
  const handleDelete = async comment => {
    try {
      await ElMessageBox.confirm('确定要删除这条评论吗？', '确认删除', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      await contentAPI.deleteComment(comment.id)
      ElMessage.success('删除成功')
      loadCommentList()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('Failed to delete comment:', error)
        ElMessage.error(error.message || '删除失败')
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

  const getBlogUrl = comment => {
    return `${getWebClientURL()}/blog/${comment.content_id}`
  }

  onMounted(() => {
    loadCommentList()
  })
</script>

<style scoped>
  /* 页面样式已由通用组件处理 */
</style>
