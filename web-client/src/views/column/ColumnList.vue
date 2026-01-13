<template>
  <div class="min-h-screen bg-slate-50 pt-16">
    <!-- 页面头部 -->
    <div class="bg-white border-b border-slate-200 shadow-sm">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div class="mb-8">
            <h1 class="text-3xl md:text-4xl font-bold font-serif text-slate-800 mb-2">
              专栏广场
            </h1>
<!--            <p class="text-slate-600">发现优质内容专栏，订阅你感兴趣的主题</p>-->
            <p class="text-slate-600">高高山顶立,深深海底行</p>
          </div>
          <button
            v-if="isAuthenticated"
            @click="handleCreateColumn"
            class="w-full md:w-auto px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 active:bg-blue-700 transition-colors duration-200 font-medium text-base shadow-sm flex items-center justify-center"
          >
            <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
            </svg>
            创建专栏
          </button>
        </div>
      </div>
    </div>

    <!-- 筛选和排序 -->
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-3">
          <button
            v-for="sortOption in sortOptions"
            :key="sortOption.value"
            @click="handleSortChange(sortOption.value)"
            :class="[
              'px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
              currentSort === sortOption.value
                ? 'bg-blue-500 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200',
            ]"
          >
            {{ sortOption.label }}
          </button>
        </div>
        <div class="text-sm text-slate-500">
          共 {{ total }} 个专栏
        </div>
      </div>

      <!-- 加载状态 -->
      <div v-if="loading" class="flex justify-center py-12">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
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
      <div
        v-else
        class="bg-white rounded-xl shadow-sm border border-slate-200 p-16 text-center"
      >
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
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 shadow-sm',
            ]"
          >
            <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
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
                ? 'bg-blue-500 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200',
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
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 shadow-sm',
            ]"
          >
            下一页
            <svg class="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </nav>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { columnApi } from '@/api/column'
import { useAuthStore } from '@/stores/auth'
import ColumnCard from '@/components/column/ColumnCard.vue'
import { getPaginatedData, isSuccess } from '@/utils/response'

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
const handleSortChange = (sort) => {
  if (currentSort.value !== sort) {
    currentSort.value = sort
    currentPage.value = 1
    fetchColumns()
  }
}

// 处理页码变化
const handlePageChange = (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    fetchColumns()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

// 处理专栏点击
const handleColumnClick = (column) => {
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
