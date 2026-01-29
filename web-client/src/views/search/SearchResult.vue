<template>
  <div class="search-result-page">
    <!-- 搜索框 -->
    <div class="search-header">
      <div class="container">
        <SearchBar />
      </div>
    </div>
    
    <!-- 搜索结果 -->
    <div class="container">
      <!-- 类型切换 -->
      <el-tabs v-model="activeType" @tab-change="handleTypeChange" class="search-tabs">
        <el-tab-pane label="全部" name="all" />
        <el-tab-pane name="blog">
          <template #label>
            博客 <span class="count">({{ totalCounts.blogs }})</span>
          </template>
        </el-tab-pane>
        <el-tab-pane name="question">
          <template #label>
            问答 <span class="count">({{ totalCounts.questions }})</span>
          </template>
        </el-tab-pane>
        <el-tab-pane name="column">
          <template #label>
            专栏 <span class="count">({{ totalCounts.columns }})</span>
          </template>
        </el-tab-pane>
        <el-tab-pane name="user">
          <template #label>
            用户 <span class="count">({{ totalCounts.users }})</span>
          </template>
        </el-tab-pane>
      </el-tabs>
      
      <!-- 全部结果 -->
      <div v-if="activeType === 'all'" class="all-results">
        <!-- 博客结果 -->
        <div v-if="allResults.blogs.length > 0" class="result-section">
          <div class="section-header">
            <h3 class="title">博客</h3>
            <el-button text @click="viewMore('blog')">
              查看更多 <el-icon><ArrowRight /></el-icon>
            </el-button>
          </div>
          <div class="result-list">
            <BlogCard
              v-for="blog in allResults.blogs"
              :key="blog.id"
              :blog="blog"
            />
          </div>
        </div>
        
        <!-- 问答结果 -->
        <div v-if="allResults.questions.length > 0" class="result-section">
          <div class="section-header">
            <h3 class="title">问答</h3>
            <el-button text @click="viewMore('question')">
              查看更多 <el-icon><ArrowRight /></el-icon>
            </el-button>
          </div>
          <div class="result-list">
            <QuestionCard
              v-for="question in allResults.questions"
              :key="question.id"
              :question="question"
            />
          </div>
        </div>
        
        <!-- 专栏结果 -->
        <div v-if="allResults.columns.length > 0" class="result-section">
          <div class="section-header">
            <h3 class="title">专栏</h3>
            <el-button text @click="viewMore('column')">
              查看更多 <el-icon><ArrowRight /></el-icon>
            </el-button>
          </div>
          <div class="result-list">
            <ColumnCard
              v-for="column in allResults.columns"
              :key="column.id"
              :column="column"
            />
          </div>
        </div>
        
        <!-- 用户结果 -->
        <div v-if="allResults.users.length > 0" class="result-section">
          <div class="section-header">
            <h3 class="title">用户</h3>
            <el-button text @click="viewMore('user')">
              查看更多 <el-icon><ArrowRight /></el-icon>
            </el-button>
          </div>
          <div class="result-list user-list">
            <UserCard
              v-for="user in allResults.users"
              :key="user.id"
              :user="user"
            />
          </div>
        </div>
        
        <!-- 空状态 -->
        <el-empty
          v-if="!loading && isAllEmpty"
          description="没有找到相关内容"
          :image-size="200"
        />
      </div>
      
      <!-- 单类型结果 -->
      <div v-else class="type-results">
        <!-- 排序选项 -->
        <div class="sort-bar">
          <el-radio-group v-model="sortType" @change="handleSortChange">
            <el-radio-button label="relevance">相关度</el-radio-button>
            <el-radio-button v-if="activeType === 'blog'" label="time">最新</el-radio-button>
            <el-radio-button v-if="activeType === 'blog'" label="views">浏览量</el-radio-button>
            <el-radio-button v-if="activeType === 'blog'" label="likes">点赞数</el-radio-button>
            <el-radio-button v-if="activeType === 'question'" label="time">最新</el-radio-button>
            <el-radio-button v-if="activeType === 'question'" label="answers">回答数</el-radio-button>
            <el-radio-button v-if="activeType === 'column'" label="time">最新</el-radio-button>
            <el-radio-button v-if="activeType === 'column'" label="subscribers">订阅数</el-radio-button>
            <el-radio-button v-if="activeType === 'user'" label="followers">粉丝数</el-radio-button>
          </el-radio-group>
        </div>
        
        <!-- 结果列表 -->
        <div v-loading="loading" class="result-list">
          <template v-if="activeType === 'blog'">
            <BlogCard
              v-for="blog in items"
              :key="blog.id"
              :blog="blog"
            />
          </template>
          
          <template v-else-if="activeType === 'question'">
            <QuestionCard
              v-for="question in items"
              :key="question.id"
              :question="question"
            />
          </template>
          
          <template v-else-if="activeType === 'column'">
            <ColumnCard
              v-for="column in items"
              :key="column.id"
              :column="column"
            />
          </template>
          
          <template v-else-if="activeType === 'user'">
            <UserCard
              v-for="user in items"
              :key="user.id"
              :user="user"
            />
          </template>
          
          <!-- 空状态 -->
          <el-empty
            v-if="!loading && items.length === 0"
            description="没有找到相关内容"
            :image-size="200"
          />
        </div>
        
        <!-- 分页 -->
        <el-pagination
          v-if="total > 0"
          v-model:current-page="currentPage"
          :total="total"
          :page-size="pageSize"
          layout="prev, pager, next, total"
          @current-change="handlePageChange"
          class="pagination"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight } from '@element-plus/icons-vue'
import SearchBar from '@/components/common/SearchBar.vue'
import BlogCard from '@/components/blog/BlogCard.vue'
import QuestionCard from '@/components/qa/QuestionCard.vue'
import ColumnCard from '@/components/column/ColumnCard.vue'
import UserCard from '@/components/user/UserCard.vue'
import { commonApi } from '@/api/common'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()

const keyword = ref('')
const activeType = ref('all')
const sortType = ref('relevance')
const loading = ref(false)

// 全部结果
const allResults = ref({
  blogs: [],
  questions: [],
  columns: [],
  users: []
})
const totalCounts = ref({
  blogs: 0,
  questions: 0,
  columns: 0,
  users: 0
})

// 单类型结果
const items = ref([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(20)

// 是否全部为空
const isAllEmpty = computed(() => {
  return allResults.value.blogs.length === 0 &&
         allResults.value.questions.length === 0 &&
         allResults.value.columns.length === 0 &&
         allResults.value.users.length === 0
})

// 加载搜索结果
const loadResults = async () => {
  if (!keyword.value) return
  
  if (activeType.value === 'all') {
    await loadAllResults()
  } else {
    await loadTypeResults()
  }
}

// 加载全部结果
const loadAllResults = async () => {
  loading.value = true
  
  try {
    const response = await commonApi.search({ q: keyword.value })
    
    if (isSuccess(response)) {
      const data = getData(response)
      allResults.value = {
        blogs: data.blogs || [],
        questions: data.questions || [],
        columns: data.columns || [],
        users: data.users || []
      }
      totalCounts.value = data.total || {
        blogs: 0,
        questions: 0,
        columns: 0,
        users: 0
      }
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    ElMessage.error('搜索失败')
  } finally {
    loading.value = false
  }
}

// 加载单类型结果
const loadTypeResults = async () => {
  loading.value = true
  
  try {
    const response = await commonApi.search({
      q: keyword.value,
      type: activeType.value,
      page: currentPage.value,
      page_size: pageSize.value,
      sort: sortType.value
    })
    
    if (isSuccess(response)) {
      const data = getData(response)
      items.value = data.items || []
      total.value = data.total || 0
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    ElMessage.error('搜索失败')
  } finally {
    loading.value = false
  }
}

// 切换类型
const handleTypeChange = (type) => {
  activeType.value = type
  currentPage.value = 1
  sortType.value = 'relevance'
  
  router.push({
    name: 'SearchResult',
    query: { q: keyword.value, type }
  })
}

// 查看更多
const viewMore = (type) => {
  activeType.value = type
  currentPage.value = 1
  sortType.value = 'relevance'
  
  router.push({
    name: 'SearchResult',
    query: { q: keyword.value, type }
  })
}

// 切换排序
const handleSortChange = () => {
  currentPage.value = 1
  loadTypeResults()
}

// 翻页
const handlePageChange = (page) => {
  currentPage.value = page
  loadTypeResults()
  
  // 滚动到顶部
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// 监听路由变化
watch(() => route.query, () => {
  keyword.value = route.query.q || ''
  activeType.value = route.query.type || 'all'
  currentPage.value = 1
  loadResults()
}, { immediate: true })

onMounted(() => {
  keyword.value = route.query.q || ''
  activeType.value = route.query.type || 'all'
  loadResults()
})
</script>

<style scoped>
.search-result-page {
  min-height: 100vh;
  background: var(--el-bg-color-page);
}

.search-header {
  background: var(--el-bg-color);
  border-bottom: 1px solid var(--el-border-color-lighter);
  padding: 24px 0;
  position: sticky;
  top: 64px;
  z-index: 100;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
}

.search-tabs {
  margin-top: 24px;
}

.search-tabs :deep(.el-tabs__item) {
  font-size: 16px;
  font-weight: 500;
}

.search-tabs .count {
  color: var(--el-text-color-secondary);
  font-size: 14px;
  margin-left: 4px;
}

.all-results {
  padding: 24px 0;
}

.result-section {
  margin-bottom: 48px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.section-header .title {
  font-size: 20px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  margin: 0;
}

.result-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.user-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

.type-results {
  padding: 24px 0;
}

.sort-bar {
  margin-bottom: 24px;
  padding: 16px;
  background: var(--el-bg-color);
  border-radius: 8px;
}

.pagination {
  margin-top: 32px;
  display: flex;
  justify-content: center;
}

/* 响应式 */
@media (max-width: 768px) {
  .search-header {
    top: 56px;
    padding: 16px 0;
  }
  
  .container {
    padding: 0 16px;
  }
  
  .user-list {
    grid-template-columns: 1fr;
  }
  
  .sort-bar {
    overflow-x: auto;
  }
  
  .sort-bar :deep(.el-radio-group) {
    white-space: nowrap;
  }
}
</style>
