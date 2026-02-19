<template>
  <div class="min-h-screen bg-background pt-16">
    <div class="container-responsive py-8 md:py-10">
      <!-- 页面标题 -->
      <div class="mb-8">
        <h1 class="text-4xl font-bold font-serif text-foreground mb-2">专栏广场</h1>
        <p class="text-lg text-muted-foreground">高高山顶立，深深海底行</p>
      </div>

      <!-- 筛选和排序 -->
      <div class="bg-card rounded-xl shadow-sm border border-border p-6 mb-6">
        <div class="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <!-- 排序选项 -->
          <div class="flex gap-2">
            <el-radio-group v-model="currentSort" @change="handleSortChange">
              <el-radio-button
                v-for="sortOption in sortOptions"
                :key="sortOption.value"
                :value="sortOption.value"
              >
                {{ sortOption.label }}
              </el-radio-button>
            </el-radio-group>
          </div>

          <!-- 创建专栏按钮 -->
          <el-button v-if="isAuthenticated"
type="primary"
:icon="Plus"
@click="handleCreateColumn">
            创建专栏
          </el-button>
        </div>
      </div>

      <!-- 加载状态 -->
      <div v-if="loading" class="flex justify-center py-20">
        <el-icon class="is-loading text-4xl text-blue-500">
          <Loading />
        </el-icon>
      </div>

      <!-- 专栏列表 -->
      <div
        v-else-if="columns.length > 0"
        class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        <ColumnCard
          v-for="column in columns"
          :key="column.id"
          :column="column"
          @click="handleColumnClick"
        />
      </div>

      <!-- 空状态 -->
      <div v-else class="bg-card rounded-xl shadow-sm border border-border p-16 text-center">
        <svg
          class="w-20 h-20 mx-auto text-slate-300 mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
          />
        </svg>
        <p class="text-slate-600 text-lg font-medium mb-2">暂无专栏</p>
        <p class="text-slate-500 text-sm">
          {{ isAuthenticated ? '成为第一个创建专栏的人吧' : '登录后可以创建专栏' }}
        </p>
        <button
          v-if="isAuthenticated"
          @click="handleCreateColumn"
          class="mt-6 px-6 py-2.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors duration-200 font-medium"
        >
          创建专栏
        </button>
      </div>

      <!-- 分页 -->
      <div v-if="totalPages > 1" class="mt-10 flex justify-center">
        <nav class="flex items-center gap-2">
          <button
            @click="handlePageChange(currentPage - 1)"
            :disabled="currentPage === 1"
            :class="[
              'px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center',
              currentPage === 1
                ? 'bg-muted text-muted-foreground cursor-not-allowed'
                : 'bg-card text-card-foreground hover:bg-muted border border-border shadow-sm',
            ]"
          >
            <svg class="w-4 h-4 mr-1"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M15 19l-7-7 7-7"
              />
            </svg>
            上一页
          </button>

          <button
            v-for="page in displayPages"
            :key="page"
            @click="handlePageChange(page)"
            :class="[
              'px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 min-w-[40px]',
              currentPage === page
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-card text-card-foreground hover:bg-muted border border-border',
            ]"
          >
            {{ page }}
          </button>

          <button
            @click="handlePageChange(currentPage + 1)"
            :disabled="currentPage === totalPages"
            :class="[
              'px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center',
              currentPage === totalPages
                ? 'bg-muted text-muted-foreground cursor-not-allowed'
                : 'bg-card text-card-foreground hover:bg-muted border border-border shadow-sm',
            ]"
          >
            下一页
            <svg class="w-4 h-4 ml-1"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        </nav>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, markRaw } from 'vue'
import { useRouter } from 'vue-router'
import { useHead } from '@vueuse/head'
import { ElMessage } from 'element-plus'
import { Plus, Loading } from '@element-plus/icons-vue'
import { columnApi } from '@/api/column'
import { useAuthStore } from '@/stores/auth'
import ColumnCard from '@/components/column/ColumnCard.vue'
import { getPaginatedData, isSuccess } from '@/utils/response'
import { useSEO } from '@/utils/seo'

// SEO 配置 - 使用 markRaw 避免循环引用
useHead(markRaw(
  useSEO({
    title: '专栏广场',
    description: '浏览静心启慧的精选专栏，深入学习传统文化。高高山顶立，深深海底行。',
    keywords: '专栏,系列文章,传统文化,深度学习',
    url: '/columns',
  }),
))

const router = useRouter()
const authStore = useAuthStore()

// 状态
const columns = ref([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(12)
const total = ref(0)
const currentSort = ref('latest')

// 排序选项
const sortOptions = [
  { label: '最新', value: 'latest' },
  { label: '热门', value: 'popular' },
]

// 计算属性
const isAuthenticated = computed(() => authStore.isAuthenticated)
const totalPages = computed(() => Math.ceil(total.value / pageSize.value))

// 显示的页码
const displayPages = computed(() => {
  const pages = []
  const maxDisplay = 5
  let start = Math.max(1, currentPage.value - Math.floor(maxDisplay / 2))
  let end = Math.min(totalPages.value, start + maxDisplay - 1)

  if (end - start < maxDisplay - 1) {
    start = Math.max(1, end - maxDisplay + 1)
  }

  for (let i = start; i <= end; i++) {
    pages.push(i)
  }

  return pages
})

// 获取专栏列表
const fetchColumns = async () => {
  loading.value = true
  try {
    const response = await columnApi.getColumns({
      page: currentPage.value,
      page_size: pageSize.value,
      sort: currentSort.value,
    })

    if (isSuccess(response)) {
      const { items, total: totalCount } = getPaginatedData(response)
      columns.value = items
      total.value = totalCount
    }
  } catch (error) {
    console.error('获取专栏列表失败:', error)
    ElMessage.error('获取专栏列表失败')
  } finally {
    loading.value = false
  }
}

// 处理排序变化
const handleSortChange = sort => {
  if (currentSort.value !== sort) {
    currentSort.value = sort
    currentPage.value = 1
    fetchColumns()
  }
}

// 处理页码变化
const handlePageChange = page => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    fetchColumns()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

// 处理专栏点击
const handleColumnClick = column => {
  router.push(`/columns/${column.id}`)
}

// 处理创建专栏
const handleCreateColumn = () => {
  router.push('/columns/create')
}

// 初始化
onMounted(() => {
  fetchColumns()
})
</script>
