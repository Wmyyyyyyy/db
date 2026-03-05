<template>
  <div class="min-h-screen bg-background pt-16">
    <div class="container-responsive py-8 md:py-10">
      <PageHeading title="专栏广场" subtitle="高高山顶立，深深海底行" />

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
        <el-icon class="is-loading text-4xl text-primary">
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
          @update="handleColumnUpdate"
        />
      </div>

      <!-- 空状态 -->
      <div v-else class="bg-card rounded-xl shadow-sm border border-border p-16 text-center">
        <svg
          class="w-20 h-20 mx-auto text-muted-foreground/50 mb-4"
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
        <p class="text-muted-foreground text-lg font-medium mb-2">暂无专栏</p>
        <p class="text-muted-foreground text-sm">
          {{ isAuthenticated ? '成为第一个创建专栏的人吧' : '登录后可以创建专栏' }}
        </p>
        <button
          v-if="isAuthenticated"
          @click="handleCreateColumn"
          class="mt-6 px-6 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors duration-200 font-medium"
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
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Plus, Loading } from '@element-plus/icons-vue'
import { columnApi } from '@/api/column'
import { useAuthStore } from '@/stores/auth'
import ColumnCard from '@/components/column/ColumnCard.vue'
import PageHeading from '@/components/common/PageHeading.vue'
import { getPaginatedData, isSuccess } from '@/utils/response'
import { toColumnDetailLocation } from '@/utils/semantic-url'

const router = useRouter()
const authStore = useAuthStore()

const columns = ref([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(12)
const total = ref(0)
const currentSort = ref('latest')
const isPageActive = ref(true)
const requestVersion = ref(0)

const sortOptions = [
  { label: '最新', value: 'latest' },
  { label: '热门', value: 'popular' },
]

const isAuthenticated = computed(() => authStore.isAuthenticated)
const totalPages = computed(() => Math.ceil(total.value / pageSize.value))

const displayPages = computed(() => {
  const pages = []
  const maxDisplay = 5
  let start = Math.max(1, currentPage.value - Math.floor(maxDisplay / 2))
  let end = Math.min(totalPages.value, start + maxDisplay - 1)

  if (end - start < maxDisplay - 1) {
    start = Math.max(1, end - maxDisplay + 1)
  }

  for (let i = start; i <= end; i += 1) {
    pages.push(i)
  }

  return pages
})

const isRequestActive = version => {
  return isPageActive.value && requestVersion.value === version
}

const safePush = async target => {
  try {
    await router.push(target)
  } catch (error) {
    const message = String(error?.message || '')
    if (
      error?.name === 'NavigationDuplicated'
      || message.includes('Avoided redundant navigation')
    ) {
      return
    }
    console.error('route navigation failed:', error)
  }
}

const fetchColumns = async () => {
  const version = ++requestVersion.value
  loading.value = true

  const targetPage = currentPage.value
  const targetSort = currentSort.value

  try {
    const response = await columnApi.getColumns({
      page: targetPage,
      page_size: pageSize.value,
      sort: targetSort,
    })

    if (!isRequestActive(version)) return

    if (isSuccess(response)) {
      const { items, total: totalCount } = getPaginatedData(response)
      columns.value = Array.isArray(items) ? items : []
      total.value = Number.isFinite(Number(totalCount)) ? Number(totalCount) : 0
    }
  } catch (error) {
    if (!isRequestActive(version)) return
    console.error('fetch columns failed:', error)
    ElMessage.error('获取专栏列表失败')
  } finally {
    if (isRequestActive(version)) {
      loading.value = false
    }
  }
}

const handleSortChange = sort => {
  if (currentSort.value === sort) return
  currentSort.value = sort
  currentPage.value = 1
  fetchColumns()
}

const handlePageChange = page => {
  if (page === currentPage.value) return
  if (page < 1 || page > totalPages.value) return

  currentPage.value = page
  fetchColumns()

  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

const handleColumnClick = column => {
  const target = toColumnDetailLocation(column)
  if (!target) return
  safePush(target)
}

// 处理专栏更新（订阅等）
const handleColumnUpdate = (columnId, action) => {
  // 由于使用了 Pinia Store 和乐观更新，这里不需要额外处理
  // Store 会自动更新全局状态
  console.log(`专栏 ${columnId} 发生 ${action} 操作`)
}

const handleCreateColumn = () => {
  safePush('/columns/create')
}

onMounted(() => {
  document.title = '专栏广场 - 静心启慧'
  fetchColumns()
})

onUnmounted(() => {
  isPageActive.value = false
  requestVersion.value += 1
})
</script>
