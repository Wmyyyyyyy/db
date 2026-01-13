<template>
  <div class="my-collections-page max-w-5xl mx-auto px-4 py-8">
    <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
      <!-- 页面标题 -->
      <h1 class="text-3xl font-semibold font-serif text-slate-800 mb-8">我的收藏</h1>

      <!-- 标签页 -->
      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane label="博客文章" name="blog">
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
        </el-tab-pane>

        <el-tab-pane label="问答" name="question">
          <CollectionList
            :items="questionCollections"
            :loading="loading"
            :total="questionTotal"
            :current-page="questionPage"
            :page-size="pageSize"
            content-type="question"
            @page-change="handleQuestionPageChange"
            @uncollect="handleUncollect"
            @click="handleQuestionClick"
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
import { interactionApi } from '@/api/interaction'
import { useAuthStore } from '@/stores/auth'
import CollectionList from '@/components/collection/CollectionList.vue'

const router = useRouter()
const authStore = useAuthStore()

// 状态
const activeTab = ref('blog')
const loading = ref(false)
const pageSize = ref(20)

// 博客收藏
const blogCollections = ref([])
const blogPage = ref(1)
const blogTotal = ref(0)

// 问答收藏
const questionCollections = ref([])
const questionPage = ref(1)
const questionTotal = ref(0)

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

// 加载问答收藏
const loadQuestionCollections = async () => {
  try {
    loading.value = true
    const response = await interactionApi.getCollections({
      content_type: 'question',
      page: questionPage.value,
      page_size: pageSize.value,
    })
    questionCollections.value = response.data.items
    questionTotal.value = response.data.total
  } catch (error) {
    console.error('加载问答收藏失败:', error)
    ElMessage.error('加载问答收藏失败')
  } finally {
    loading.value = false
  }
}

// 标签页切换
const handleTabChange = (tab) => {
  if (tab === 'blog' && blogCollections.value.length === 0) {
    loadBlogCollections()
  } else if (tab === 'question' && questionCollections.value.length === 0) {
    loadQuestionCollections()
  }
}

// 博客收藏分页
const handleBlogPageChange = (page) => {
  blogPage.value = page
  loadBlogCollections()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// 问答收藏分页
const handleQuestionPageChange = (page) => {
  questionPage.value = page
  loadQuestionCollections()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// 取消收藏
const handleUncollect = async (collection) => {
  try {
    await ElMessageBox.confirm(
      '确定要取消收藏吗？',
      '确认取消',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )

    await interactionApi.deleteCollection(collection.id)
    ElMessage.success('取消收藏成功')

    // 重新加载列表
    if (activeTab.value === 'blog') {
      loadBlogCollections()
    } else {
      loadQuestionCollections()
    }
  } catch (error) {
    if (error === 'cancel') {
      return
    }
    console.error('取消收藏失败:', error)
    ElMessage.error(error.response?.data?.message || '取消收藏失败')
  }
}

// 点击博客
const handleBlogClick = (collection) => {
  router.push({ name: 'BlogDetail', params: { id: collection.content_id } })
}

// 点击问答
const handleQuestionClick = (collection) => {
  router.push({ name: 'QuestionDetail', params: { id: collection.content_id } })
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
