<template>
  <div class="search-result-page min-h-screen bg-slate-50 pt-16">
    <div class="search-container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- 搜索信息栏 -->
      <div class="search-info-bar bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-6">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="text-sm text-slate-600">搜索：</span>
            <span class="text-lg font-semibold text-slate-800 font-serif">{{ searchQuery }}</span>
            <button
              @click="focusHeaderSearch"
              class="text-sm text-blue-500 hover:text-blue-600 transition-colors duration-200 flex items-center gap-1"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              修改搜索
            </button>
          </div>
          <div v-if="!loading && hasSearched" class="text-sm text-slate-600">
            找到 <span class="font-semibold text-blue-600">{{ total }}</span> 个结果
          </div>
        </div>
      </div>

      <!-- 筛选区域 -->
      <div class="filter-section bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
        <div class="flex flex-wrap items-center gap-4">
          <!-- 类型切换 -->
          <div class="flex items-center gap-3">
            <span class="text-sm font-medium text-slate-600">类型：</span>
            <el-radio-group v-model="searchType" size="small" @change="handleSearch">
              <el-radio-button value="">全部</el-radio-button>
              <el-radio-button value="blog">博客</el-radio-button>
              <el-radio-button value="question">问题</el-radio-button>
              <el-radio-button value="user">用户</el-radio-button>
            </el-radio-group>
          </div>

          <!-- 排序 -->
          <div class="flex items-center gap-3 ml-auto">
            <span class="text-sm font-medium text-slate-600">排序：</span>
            <el-radio-group v-model="sortType" size="small" @change="handleSearch">
              <el-radio-button value="relevance">相关度</el-radio-button>
              <el-radio-button value="latest">最新</el-radio-button>
              <el-radio-button value="popular">热门</el-radio-button>
            </el-radio-group>
          </div>
        </div>
      </div>

      <!-- 搜索结果 -->
      <div v-loading="loading" class="search-results">
        <!-- 博客结果 -->
        <div v-if="(searchType === '' || searchType === 'blog') && results.blogs.length > 0" class="result-section mb-8">
          <h3 v-if="searchType === ''" class="result-section-title">博客文章</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <BlogCard
              v-for="blog in results.blogs"
              :key="'blog-' + blog.id"
              :blog="blog"
              @click="goToBlogDetail(blog.id)"
            />
          </div>
        </div>

        <!-- 问题结果 -->
        <div v-if="(searchType === '' || searchType === 'question') && results.questions.length > 0" class="result-section mb-8">
          <h3 v-if="searchType === ''" class="result-section-title">问答</h3>
          <div class="space-y-4">
            <QuestionCard
              v-for="question in results.questions"
              :key="'question-' + question.id"
              :question="question"
              @click="goToQuestionDetail(question.id)"
            />
          </div>
        </div>

        <!-- 用户结果 -->
        <div v-if="(searchType === '' || searchType === 'user') && results.users.length > 0" class="result-section mb-8">
          <h3 v-if="searchType === ''" class="result-section-title">用户</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div
              v-for="user in results.users"
              :key="'user-' + user.id"
              class="user-result-item bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md hover:border-blue-300 transition-all duration-200 cursor-pointer"
              @click="goToUserProfile(user.id)"
            >
              <UserInfo 
                :user="user" 
                avatar-size="lg"
                avatar-bordered
                name-size="base"
                name-weight="semibold"
                name-display-type="both"
                gap="3"
                custom-class="mb-3"
              />
              <p class="text-sm text-slate-600 line-clamp-2 mb-3">
                {{ user.bio || '这个人很懒，什么都没写' }}
              </p>
              <div class="flex items-center gap-4 text-xs text-slate-500">
                <span class="flex items-center gap-1">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  {{ user.blog_count || 0 }} 文章
                </span>
                <span class="flex items-center gap-1">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  {{ user.follower_count || 0 }} 粉丝
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- 空状态 -->
        <div
          v-if="!loading && hasSearched && total === 0"
          class="bg-white rounded-xl shadow-sm border border-slate-200 p-16 text-center"
        >
          <svg class="w-20 h-20 mx-auto text-slate-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <p class="text-lg font-medium text-slate-600 mb-2">没有找到相关结果</p>
          <p class="text-sm text-slate-500 mb-6">试试其他关键词或调整筛选条件</p>
          <el-button type="primary" @click="clearSearch">清除筛选条件</el-button>
        </div>

        <!-- 未搜索状态 -->
        <div
          v-if="!loading && !hasSearched"
          class="bg-white rounded-xl shadow-sm border border-slate-200 p-16 text-center"
        >
          <svg class="w-20 h-20 mx-auto text-slate-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <p class="text-lg font-medium text-slate-600 mb-2">输入关键词开始搜索</p>
          <p class="text-sm text-slate-500">搜索博客、问题或用户</p>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="total > pageSize" class="pagination-container flex justify-center mt-8">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next, jumper"
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import BlogCard from '@/components/blog/BlogCard.vue'
import QuestionCard from '@/components/qa/QuestionCard.vue'
import UserInfo from '@/components/common/UserInfo.vue'
import { commonApi } from '@/api/common'
import { isSuccess, getData } from '@/utils/response'
import { highlightKeyword } from '@/utils/highlight'

const router = useRouter()
const route = useRoute()

// 搜索参数
const searchQuery = ref('')
const searchType = ref('')
const sortType = ref('relevance')

// 分页参数
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)

// 数据状态
const results = ref({
  blogs: [],
  questions: [],
  users: [],
})
const loading = ref(false)
const hasSearched = ref(false)

/**
 * 执行搜索
 */
const performSearch = async () => {
  if (!searchQuery.value.trim()) {
    ElMessage.warning('请输入搜索关键词')
    return
  }

  loading.value = true
  hasSearched.value = true

  try {
    const params = {
      q: searchQuery.value.trim(),
      page: currentPage.value,
      page_size: pageSize.value,
      sort: sortType.value,
    }

    // 添加类型过滤
    if (searchType.value) {
      params.type = searchType.value
    }

    const response = await commonApi.search(params)
    
    if (isSuccess(response)) {
      const data = getData(response)
      
      // 检查数据结构
      if (!data) {
        console.error('搜索响应数据为空')
        ElMessage.error('搜索响应数据格式错误')
        return
      }
      
      // 根据搜索类型处理结果
      if (searchType.value === 'blog') {
        results.value = {
          blogs: data.items || [],
          questions: [],
          users: [],
        }
        total.value = data.total || 0
      } else if (searchType.value === 'question') {
        results.value = {
          blogs: [],
          questions: data.items || [],
          users: [],
        }
        total.value = data.total || 0
      } else if (searchType.value === 'user') {
        results.value = {
          blogs: [],
          questions: [],
          users: data.items || [],
        }
        total.value = data.total || 0
      } else {
        // 全部类型，后端返回分组数据
        results.value = {
          blogs: data.blogs || [],
          questions: data.questions || [],
          users: data.users || [],
        }
        
        // 计算总数
        if (data.total) {
          total.value = (data.total.blogs || 0) + (data.total.questions || 0) + (data.total.users || 0)
        } else {
          total.value = results.value.blogs.length + results.value.questions.length + results.value.users.length
        }
      }

      // 更新URL查询参数
      updateURLParams()
    } else {
      ElMessage.error('搜索失败，请稍后重试')
    }
  } catch (error) {
    console.error('搜索失败:', error)
    ElMessage.error('搜索失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

/**
 * 处理搜索
 */
const handleSearch = () => {
  currentPage.value = 1
  performSearch()
}

/**
 * 处理页码变化
 */
const handlePageChange = (page) => {
  currentPage.value = page
  performSearch()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

/**
 * 处理每页数量变化
 */
const handleSizeChange = (size) => {
  pageSize.value = size
  currentPage.value = 1
  performSearch()
}

/**
 * 清除搜索条件
 */
const clearSearch = () => {
  searchQuery.value = ''
  searchType.value = ''
  sortType.value = 'relevance'
  currentPage.value = 1
  hasSearched.value = false
  results.value = {
    blogs: [],
    questions: [],
    users: [],
  }
  total.value = 0
  router.push({ name: 'SearchResult' })
}

/**
 * 更新URL查询参数
 */
const updateURLParams = () => {
  const query = {}
  
  if (searchQuery.value) query.q = searchQuery.value
  if (searchType.value) query.type = searchType.value
  if (sortType.value !== 'relevance') query.sort = sortType.value
  if (currentPage.value > 1) query.page = currentPage.value
  if (pageSize.value !== 20) query.page_size = pageSize.value

  router.replace({ query })
}

/**
 * 从URL加载搜索参数
 */
const loadFromURL = () => {
  const query = route.query
  
  if (query.q) searchQuery.value = query.q
  if (query.type) searchType.value = query.type
  if (query.sort) sortType.value = query.sort
  if (query.page) currentPage.value = parseInt(query.page)
  if (query.page_size) pageSize.value = parseInt(query.page_size)

  // 如果有搜索关键词，自动执行搜索
  if (searchQuery.value) {
    performSearch()
  }
}

/**
 * 聚焦Header搜索框
 */
const focusHeaderSearch = () => {
  // 滚动到顶部
  window.scrollTo({ top: 0, behavior: 'smooth' })
  
  // 延迟聚焦，等待滚动完成
  setTimeout(() => {
    // 查找Header中的搜索输入框并聚焦
    const searchInput = document.querySelector('header input[type="text"]')
    if (searchInput) {
      searchInput.focus()
      searchInput.select()
    }
  }, 300)
}

/**
 * 跳转到博客详情
 */
const goToBlogDetail = (blogId) => {
  router.push(`/blog/${blogId}`)
}

/**
 * 跳转到问题详情
 */
const goToQuestionDetail = (questionId) => {
  router.push(`/qa/${questionId}`)
}

/**
 * 跳转到用户主页
 */
const goToUserProfile = (userId) => {
  router.push(`/user/${userId}`)
}

// 监听路由变化
watch(() => route.query, () => {
  if (route.name === 'SearchResult') {
    loadFromURL()
  }
})

// 页面加载时初始化
onMounted(() => {
  loadFromURL()
})
</script>

<style scoped>
.result-section-title {
  font-size: 20px;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 20px 0;
  padding-bottom: 12px;
  border-bottom: 2px solid #e2e8f0;
  font-family: 'Noto Serif TC', serif;
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
