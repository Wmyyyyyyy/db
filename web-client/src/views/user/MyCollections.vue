<template>
  <div class="my-collections-page min-h-screen bg-background pt-16">
    <div class="container-responsive py-6 md:py-8">
      <!-- 页面标题 -->
      <div class="mb-6">
        <h1 class="text-3xl font-semibold font-serif text-slate-800">我的收藏</h1>
      </div>

      <!-- 收藏列表 -->
      <CollectionList
        :items="blogCollections"
        :loading="loading"
        :total="blogTotal"
        :current-page="blogPage"
        :page-size="pageSize"
        content-type="blog"
        @page-change="handleBlogPageChange"
        @uncollect="handleUncollect"
        @click="handleBlogClick"
      />
    </div>
  </div>
</template>

<script setup>
  import { ref, onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { interactionApi } from '@/api/interaction'
  import { useAuthStore } from '@/stores/auth'
  import { getErrorMessage } from '@/utils/response'
  import CollectionList from '@/components/collection/CollectionList.vue'

  const router = useRouter()
  const authStore = useAuthStore()

  // 状态
  const loading = ref(false)
  const pageSize = ref(20)

  // 博客收藏
  const blogCollections = ref([])
  const blogPage = ref(1)
  const blogTotal = ref(0)

  // 加载博客收藏
  const loadBlogCollections = async () => {
    try {
      loading.value = true
      const response = await interactionApi.getCollections({
        content_type: 'blog',
        page: blogPage.value,
        page_size: pageSize.value,
      })
      blogCollections.value = response.data.items
      blogTotal.value = response.data.total
    } catch (error) {
      console.error('加载博客收藏失败:', error)
      ElMessage.error('加载博客收藏失败')
    } finally {
      loading.value = false
    }
  }

  // 博客收藏分页
  const handleBlogPageChange = page => {
    blogPage.value = page
    loadBlogCollections()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // 取消收藏
  const handleUncollect = async collection => {
    try {
      await ElMessageBox.confirm('确定要取消收藏吗？', '确认取消', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      await interactionApi.deleteCollection(collection.id)
      ElMessage.success('取消收藏成功')

      // 重新加载列表
      loadBlogCollections()
    } catch (error) {
      if (error === 'cancel') {
        return
      }
      console.error('取消收藏失败:', error)
      ElMessage.error(getErrorMessage(error) || '取消收藏失败')
    }
  }

  // 点击博客
  const handleBlogClick = collection => {
    router.push({ name: 'BlogDetail', params: { id: collection.content_id } })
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

    loadBlogCollections()
  })
</script>
