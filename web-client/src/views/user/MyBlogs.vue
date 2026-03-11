<template>
  <div class="my-blogs-page min-h-screen bg-background pt-16">
    <div class="container-responsive py-6 md:py-8">
      <!-- 页面标题和操作 -->
      <div class="flex items-center justify-between mb-6">
        <h1 class="text-3xl font-semibold font-serif text-slate-800">我的博客</h1>
        <el-button type="primary" @click="goToCreate">
          <el-icon class="mr-1"><Plus /></el-icon>
          写文章
        </el-button>
      </div>

      <!-- 标签页 -->
      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane label="已发布" name="published">
          <BlogList
            :blogs="publishedBlogs"
            :loading="loading"
            :total="publishedTotal"
            :current-page="publishedPage"
            :page-size="pageSize"
            @page-change="handlePublishedPageChange"
            @edit="handleEdit"
            @delete="handleDelete"
            show-actions
          />
        </el-tab-pane>

        <el-tab-pane label="待审核" name="pending_review">
          <BlogList
            :blogs="pendingBlogs"
            :loading="loading"
            :total="pendingTotal"
            :current-page="pendingPage"
            :page-size="pageSize"
            @page-change="handlePendingPageChange"
            @edit="handleEdit"
            @delete="handleDelete"
            show-actions
            is-pending
          />
        </el-tab-pane>

        <el-tab-pane label="草稿" name="draft">
          <BlogList
            :blogs="draftBlogs"
            :loading="loading"
            :total="draftTotal"
            :current-page="draftPage"
            :page-size="pageSize"
            @page-change="handleDraftPageChange"
            @edit="handleEdit"
            @delete="handleDelete"
            @publish="handlePublish"
            show-actions
            is-draft
          />
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script setup>
  import { ref, onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { Plus } from '@element-plus/icons-vue'
  import { userApi } from '@/api/user'
  import { blogApi } from '@/api/blog'
  import { useAuthStore } from '@/stores/auth'
  import { getErrorMessage } from '@/utils/response'
  import BlogList from '@/components/blog/BlogList.vue'

  const router = useRouter()
  const authStore = useAuthStore()

  // 状态
  const activeTab = ref('published')
  const loading = ref(false)
  const pageSize = ref(20)

  // 已发布文章
  const publishedBlogs = ref([])
  const publishedPage = ref(1)
  const publishedTotal = ref(0)

  // 草稿文章
  const draftBlogs = ref([])
  const draftPage = ref(1)
  const draftTotal = ref(0)

  // 待审核文章
  const pendingBlogs = ref([])
  const pendingPage = ref(1)
  const pendingTotal = ref(0)

  // 加载已发布文章
  const loadPublishedBlogs = async () => {
    try {
      loading.value = true
      const response = await userApi.getUserBlogs(authStore.user.id, {
        page: publishedPage.value,
        page_size: pageSize.value,
        status: 'published',
      })
      publishedBlogs.value = response.data.items
      publishedTotal.value = response.data.total
    } catch (error) {
      console.error('加载已发布文章失败:', error)
      ElMessage.error('加载已发布文章失败')
    } finally {
      loading.value = false
    }
  }

  // 加载草稿文章
  const loadDraftBlogs = async () => {
    try {
      loading.value = true
      const response = await userApi.getUserBlogs(authStore.user.id, {
        page: draftPage.value,
        page_size: pageSize.value,
        status: 'draft',
      })
      draftBlogs.value = response.data.items
      draftTotal.value = response.data.total
    } catch (error) {
      console.error('加载草稿文章失败:', error)
      ElMessage.error('加载草稿文章失败')
    } finally {
      loading.value = false
    }
  }

  // 加载待审核文章
  const loadPendingBlogs = async () => {
    try {
      loading.value = true
      const response = await userApi.getUserBlogs(authStore.user.id, {
        page: pendingPage.value,
        page_size: pageSize.value,
        status: 'pending_review',
      })
      pendingBlogs.value = response.data.items
      pendingTotal.value = response.data.total
    } catch (error) {
      console.error('加载待审核文章失败:', error)
      ElMessage.error('加载待审核文章失败')
    } finally {
      loading.value = false
    }
  }

  // 标签页切换
  const handleTabChange = tab => {
    if (tab === 'published' && publishedBlogs.value.length === 0) {
      loadPublishedBlogs()
    } else if (tab === 'pending_review' && pendingBlogs.value.length === 0) {
      loadPendingBlogs()
    } else if (tab === 'draft' && draftBlogs.value.length === 0) {
      loadDraftBlogs()
    }
  }

  // 已发布文章分页
  const handlePublishedPageChange = page => {
    publishedPage.value = page
    loadPublishedBlogs()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // 待审核文章分页
  const handlePendingPageChange = page => {
    pendingPage.value = page
    loadPendingBlogs()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // 草稿文章分页
  const handleDraftPageChange = page => {
    draftPage.value = page
    loadDraftBlogs()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // 跳转到创建页面
  const goToCreate = () => {
    router.push({ name: 'BlogCreate' })
  }

  // 编辑文章
  const handleEdit = blog => {
    router.push({ name: 'BlogEdit', params: { id: blog.id } })
  }

  // 删除文章
  const handleDelete = async blog => {
    try {
      await ElMessageBox.confirm('确定要删除这篇文章吗？删除后无法恢复。', '确认删除', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      await blogApi.deleteBlog(blog.id)
      ElMessage.success('删除成功')

      // 重新加载列表
      if (activeTab.value === 'published') {
        loadPublishedBlogs()
      } else {
        loadDraftBlogs()
      }
    } catch (error) {
      if (error === 'cancel') {
        return
      }
      console.error('删除文章失败:', error)
      ElMessage.error(error.response?.data?.message || '删除文章失败')
    }
  }

  // 发布文章
  const handlePublish = async blog => {
    try {
      await ElMessageBox.confirm('确定要发布这篇文章吗？', '确认发布', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'info',
      })

      await blogApi.publishBlog(blog.id)
      ElMessage.success('发布成功')

      // 重新加载列表
      loadDraftBlogs()
      loadPublishedBlogs()
    } catch (error) {
      if (error === 'cancel') {
        return
      }
      console.error('发布文章失败:', error)
      ElMessage.error(getErrorMessage(error) || '发布文章失败')
    }
  }

  // 组件挂载
  onMounted(async () => {
    if (!authStore.isAuthenticated) {
      ElMessage.warning('请先登录')
      router.push({ name: 'Login' })
      return
    }

    // 确保用户信息已加载
    if (!authStore.user) {
      await authStore.fetchCurrentUser()
    }

    if (!authStore.user) {
      ElMessage.error('获取用户信息失败')
      router.push({ name: 'Login' })
      return
    }

    loadPublishedBlogs()
  })
</script>

<style scoped>
  /* 标签页样式 */
  :deep(.el-tabs__nav-wrap::after) {
    display: none;
  }

  :deep(.el-tabs__item) {
    font-size: 16px;
    font-weight: 500;
    color: #64748b;
  }

  :deep(.el-tabs__item.is-active) {
    color: #3b82f6;
  }

  :deep(.el-tabs__active-bar) {
    background-color: #3b82f6;
  }
</style>
