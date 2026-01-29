<template>
  <div class="question-list-page min-h-screen bg-background pt-16">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10">
      <!-- 页面标题 -->
      <div class="mb-8">
        <h1 class="text-4xl font-bold font-serif text-foreground mb-2">问答社区</h1>
        <p class="text-lg text-muted-foreground">心静能通万事理,心平能愈三千疾</p>
      </div>

      <!-- 筛选和排序 -->
      <div class="bg-card rounded-xl shadow-sm border border-border p-6 mb-6 transition-shadow duration-300 ease-in-out hover:shadow-lg">
        <div class="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <!-- 标签筛选 -->
          <div class="flex-1 w-full md:w-auto">
            <el-select
              v-model="selectedTag"
              placeholder="选择标签筛选"
              clearable
              filterable
              class="w-full md:w-64"
              @change="handleTagChange"
            >
              <el-option
                v-for="tag in availableTags"
                :key="tag"
                :label="tag"
                :value="tag"
              />
            </el-select>
          </div>

          <!-- 排序选项 -->
          <div class="flex gap-2">
            <el-radio-group v-model="sortType" @change="handleSortChange">
              <el-radio-button value="latest">最新</el-radio-button>
              <el-radio-button value="hot">热门</el-radio-button>
<!--              <el-radio-button value="unanswered">未回答</el-radio-button>-->
            </el-radio-group>
          </div>

          <!-- 提问按钮 -->
          <el-button
            type="primary"
            :icon="Plus"
            @click="handleCreateQuestion"
          >
            提问
          </el-button>
        </div>
      </div>

      <!-- 问题列表 -->
      <div v-loading="loading" class="space-y-4">
        <template v-if="questions.length > 0">
          <QuestionCard
            v-for="question in questions"
            :key="question.id"
            :question="question"
            @click="handleQuestionClick"
          />
        </template>

        <!-- 空状态 -->
        <el-empty
          v-else-if="!loading"
          description="暂无问题"
          :image-size="200"
        >
          <el-button type="primary" @click="handleCreateQuestion">
            发布第一个问题
          </el-button>
        </el-empty>
      </div>

      <!-- 分页 -->
      <div v-if="total > 0" class="mt-8 flex justify-center">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 30, 50]"
          layout="total, sizes, prev, pager, next, jumper"
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useHead } from '@vueuse/head'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import QuestionCard from '@/components/qa/QuestionCard.vue'
import { qaApi } from '@/api/qa'
import { useAuthStore } from '@/stores/auth'
import { getPaginatedData, isSuccess } from '@/utils/response'
import { useSEO } from '@/utils/seo'

// SEO 配置
useHead(useSEO({
  title: '问答社区',
  description: '在静心启慧提问和回答关于传统文化的问题。心静能通万事理，心平能愈三千疾。',
  keywords: '问答,提问,回答,传统文化,社区',
  url: '/qa',
}))

const router = useRouter()
const authStore = useAuthStore()

// 数据
const loading = ref(false)
const questions = ref([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(20)
const sortType = ref('latest')
const selectedTag = ref('')
const availableTags = ref([])

// 加载问题列表
const loadQuestions = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      page_size: pageSize.value,
      sort: sortType.value,
    }

    if (selectedTag.value) {
      params.tag = selectedTag.value
    }

    const response = await qaApi.getQuestions(params)
    
    if (isSuccess(response)) {
      const { items, total: totalCount } = getPaginatedData(response)
      questions.value = items
      total.value = totalCount
      
      // 提取所有标签
      const tags = new Set()
      questions.value.forEach(question => {
        if (question.tags) {
          question.tags.forEach(tag => {
            const tagName = typeof tag === 'object' ? tag.name : tag
            tags.add(tagName)
          })
        }
      })
      availableTags.value = Array.from(tags)
    }
  } catch (error) {
    console.error('加载问题列表失败:', error)
    ElMessage.error('加载问题列表失败')
  } finally {
    loading.value = false
  }
}

// 处理问题点击
const handleQuestionClick = (question) => {
  router.push(`/qa/${question.id}`)
}

// 处理创建问题
const handleCreateQuestion = () => {
  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }
  router.push('/qa/create')
}

// 处理标签变化
const handleTagChange = () => {
  currentPage.value = 1
  loadQuestions()
}

// 处理排序变化
const handleSortChange = () => {
  currentPage.value = 1
  loadQuestions()
}

// 处理页码变化
const handlePageChange = () => {
  loadQuestions()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// 处理每页数量变化
const handleSizeChange = () => {
  currentPage.value = 1
  loadQuestions()
}

// 初始化
onMounted(() => {
  loadQuestions()
})
</script>

<style scoped>
/* 自定义样式 */
</style>
