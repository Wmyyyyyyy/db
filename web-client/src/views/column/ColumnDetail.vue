<template>
  <div class="min-h-screen bg-background pt-20">
    <!-- 加载状态 -->
    <div v-if="loading" class="flex justify-center items-center py-20">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
    </div>

    <!-- 专栏内容 -->
    <div v-else-if="column" class="max-w-7xl mx-auto px-4 py-8">
      <!-- 组合导航栏 -->
      <nav class="flex items-center justify-between mb-6 text-sm">
        <div class="flex items-center gap-2">
          <button
            @click="goBack"
            class="flex items-center gap-1 px-3 py-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-md transition-all duration-200"
          >
            <svg class="w-4 h-4"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
              <path stroke-linecap="round"
stroke-linejoin="round"
stroke-width="2"
d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>返回</span>
          </button>
          <span class="text-border">/</span>
        </div>
        <div class="flex items-center gap-1 text-muted-foreground">
          <router-link to="/" class="hover:text-primary transition-colors">首页</router-link>
          <span class="mx-1">/</span>
          <router-link to="/columns" class="hover:text-primary transition-colors">专栏</router-link>
          <span class="mx-1">/</span>
          <span class="text-foreground">{{ column.name }}</span>
        </div>
      </nav>

      <!-- 专栏头部 -->
      <div
        class="bg-card rounded-xl shadow-sm border border-border overflow-hidden mb-6 transition-shadow duration-300 ease-in-out hover:shadow-lg"
      >
        <!-- 封面图 -->
        <div
          class="w-full h-48 md:h-64 bg-gradient-to-br from-secondary to-muted overflow-hidden relative"
        >
          <OptimizedImage
            v-if="column.cover_image && !coverError"
            :src="getImageUrl(column.cover_image)"
            :alt="column.name"
            image-class="w-full h-full object-cover"
            :lazy-load="false"
            :fetch-priority="'high'"
            @error="coverError = true"
          />
          <div v-else class="w-full h-full flex items-center justify-center text-muted-foreground">
            <svg class="w-20 h-20"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
              />
            </svg>
          </div>
          <!-- 推荐标签 -->
          <span
            v-if="column.is_recommended"
            class="absolute top-4 right-4 px-3 py-1 bg-orange-500 text-white rounded-full text-xs font-medium shadow-lg"
          >
            推荐专栏
          </span>
        </div>

        <!-- 专栏信息 -->
        <div class="p-6 md:p-8">
          <!-- 标题和描述 -->
          <div class="mb-6">
            <h1 class="text-3xl md:text-4xl font-bold font-serif text-foreground mb-3">
              {{ column.name }}
            </h1>
            <p class="text-base md:text-lg text-muted-foreground leading-relaxed">
              {{ column.description || '暂无描述' }}
            </p>
          </div>

          <!-- 作者信息和统计 -->
          <div
            class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6 pb-6 border-b border-border"
          >
            <!-- 作者信息 -->
            <div class="flex items-center">
              <img
                :src="getUserAvatarUrl(column.author)"
                :alt="column.author?.username"
                class="w-12 h-12 rounded-full mr-3 border-2 border-border"
                @error="handleAvatarError"
              />
              <div>
                <div class="text-sm font-medium text-foreground">
                  {{ column.author?.username }}
                </div>
                <div class="text-xs text-muted-foreground">专栏作者</div>
              </div>
            </div>

            <!-- 统计信息 -->
            <div class="flex items-center gap-6 text-sm text-muted-foreground">
              <div class="flex items-center">
                <svg
                  class="w-5 h-5 mr-1.5 text-primary"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                <span class="font-medium">{{ blogCount }}</span>
                <span class="ml-1">篇文章</span>
              </div>
              <div class="flex items-center">
                <svg
                  class="w-5 h-5 mr-1.5 text-destructive"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
                <span class="font-medium">{{ column.subscriber_count || 0 }}</span>
                <span class="ml-1">订阅</span>
              </div>
            </div>
          </div>

          <!-- 订阅按钮和举报按钮 -->
          <div class="flex items-center gap-3">
            <!-- 编辑按钮（只有作者可见） -->
            <button
              v-if="isAuthor"
              @click="handleEdit"
              class="px-6 py-3 bg-muted text-foreground rounded-lg hover:bg-muted/80 active:bg-muted/60 transition-all duration-300 ease-in-out font-medium text-base"
            >
              <span class="flex items-center justify-center">
                <svg class="w-5 h-5 mr-2"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
                编辑专栏
              </span>
            </button>

            <button
              v-if="isAuthenticated && !isSubscribed && !isAuthor"
              @click="handleSubscribe"
              :disabled="subscribing"
              class="flex-1 md:flex-none px-8 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 active:bg-primary/80 transition-all duration-300 ease-in-out font-medium text-base disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              <span v-if="subscribing">订阅中...</span>
              <span v-else class="flex items-center justify-center">
                <svg class="w-5 h-5 mr-2"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                订阅专栏
              </span>
            </button>
            <button
              v-else-if="isAuthenticated && isSubscribed && !isAuthor"
              @click="handleUnsubscribe"
              :disabled="subscribing"
              class="flex-1 md:flex-none px-8 py-3 bg-muted text-foreground rounded-lg hover:bg-muted/80 active:bg-muted/60 transition-all duration-300 ease-in-out font-medium text-base disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span v-if="subscribing">取消中...</span>
              <span v-else class="flex items-center justify-center">
                <svg class="w-5 h-5 mr-2"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                已订阅
              </span>
            </button>
            <button
              v-else-if="!isAuthenticated"
              @click="handleLogin"
              class="flex-1 md:flex-none px-8 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 active:bg-primary/80 transition-all duration-300 ease-in-out font-medium text-base shadow-sm"
            >
              登录后订阅
            </button>

            <!-- 举报按钮 -->
            <ReportButton
              v-if="column && !isAuthor"
              content-type="column"
              :content-id="column.id"
              :author-id="column.author?.id"
            />
          </div>
        </div>
      </div>

      <!-- 文章列表 -->
      <div
        class="bg-card rounded-xl shadow-sm border border-border p-6 transition-shadow duration-300 ease-in-out hover:shadow-lg"
      >
        <h2 class="text-xl font-semibold font-serif text-foreground mb-4">专栏文章</h2>

        <!-- 加载状态 -->
        <div v-if="loadingBlogs" class="flex justify-center py-8">
          <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>

        <!-- 文章列表 -->
        <div v-else-if="blogs.length > 0" class="space-y-4">
          <div
            v-for="blog in blogs"
            :key="blog.id"
            @click="handleBlogClick(blog)"
            class="p-4 border border-border rounded-lg hover:border-primary hover:shadow-sm transition-all duration-300 ease-in-out cursor-pointer"
          >
            <h3
              class="text-lg font-semibold text-foreground mb-2 hover:text-primary transition-colors duration-300 ease-in-out"
            >
              {{ blog.title }}
            </h3>
            <p class="text-sm text-muted-foreground mb-3 line-clamp-2">
              {{ blog.summary }}
            </p>
            <div class="flex items-center justify-between text-xs text-muted-foreground">
              <div class="flex items-center space-x-4">
                <span class="flex items-center">
                  <svg class="w-4 h-4 mr-1"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                    />
                  </svg>
                  {{ blog.view_count || 0 }}
                </span>
                <span class="flex items-center">
                  <svg class="w-4 h-4 mr-1"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"
                    />
                  </svg>
                  {{ blog.comment_count || 0 }}
                </span>
              </div>
              <span>{{ formatDate(blog.published_at) }}</span>
            </div>
          </div>
        </div>

        <!-- 空状态 -->
        <div v-else class="text-center py-12">
          <svg
            class="w-16 h-16 mx-auto text-slate-400 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <p class="text-slate-600">该专栏暂无文章</p>
        </div>
      </div>
    </div>

    <!-- 错误状态 -->
    <div v-else class="max-w-3xl mx-auto px-4 py-20 text-center">
      <svg
        class="w-16 h-16 mx-auto text-slate-400 mb-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
      <p class="text-slate-600 text-lg">专栏不存在或已被删除</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useHead } from '@vueuse/head'
import { ElMessage } from 'element-plus'
import { columnApi } from '@/api/column'
import { useAuthStore } from '@/stores/auth'
import { isSuccess, getData, getPaginatedData } from '@/utils/response'
import { getUserAvatarUrl, getImageUrl, getDefaultAvatar } from '@/utils/image'
import { generateColumnSEO } from '@/utils/seo'
import ReportButton from '@/components/common/ReportButton.vue'
import OptimizedImage from '@/components/common/OptimizedImage.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

// 状态
const column = ref(null)
const blogs = ref([])
const loading = ref(false)
const loadingBlogs = ref(false)
const isSubscribed = ref(false)
const subscribing = ref(false)
const blogCount = ref(0)
const coverError = ref(false)
let abortController = null

// 动态 SEO
const seoData = ref(generateColumnSEO(null))
useHead(seoData)

// 监听 column 变化更新 SEO
watch(column, (newColumn) => {
  seoData.value = generateColumnSEO(newColumn)
}, { immediate: true })

// 计算属性
const isAuthenticated = computed(() => authStore.isAuthenticated)
const columnId = computed(() => parseInt(route.params.id))
const isAuthor = computed(() => {
  return (
    authStore.isAuthenticated &&
      column.value &&
      authStore.user &&
      column.value.author?.id === authStore.user.id
  )
})

// 格式化日期
const formatDate = dateString => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

// 获取专栏详情
const fetchColumnDetail = async () => {
  loading.value = true
  coverError.value = false
  abortController = new AbortController()
  try {
    const response = await columnApi.getColumnDetail(columnId.value, {
      signal: abortController.signal,
    })
    if (isSuccess(response)) {
      column.value = getData(response)
      isSubscribed.value = column.value?.is_subscribed || false
      fetchColumnBlogs()
    }
  } catch (error) {
    if (error.name === 'AbortError' || error.name === 'CanceledError') {
      return
    }
    console.error('获取专栏详情失败:', error)
    ElMessage.error('获取专栏详情失败')
  } finally {
    loading.value = false
  }
}

// 获取专栏文章
const fetchColumnBlogs = async () => {
  loadingBlogs.value = true
  try {
    const response = await columnApi.getColumnBlogs(columnId.value, {
      page: 1,
      page_size: 20,
    })
    if (isSuccess(response)) {
      const { items, total } = getPaginatedData(response)
      blogs.value = items
      blogCount.value = total
    }
  } catch (error) {
    console.error('获取专栏文章失败:', error)
  } finally {
    loadingBlogs.value = false
  }
}

// 处理头像加载失败
const handleAvatarError = event => {
  const firstChar = column.value?.author?.username
    ? column.value.author.username.charAt(0).toUpperCase()
    : '用'
  event.target.src = getDefaultAvatar(firstChar)
  event.target.onerror = null
}

// 处理订阅
const handleSubscribe = async () => {
  subscribing.value = true
  try {
    const response = await columnApi.subscribeColumn(columnId.value)
    if (isSuccess(response)) {
      isSubscribed.value = true
      if (column.value) {
        column.value.subscriber_count = (column.value.subscriber_count || 0) + 1
      }
      ElMessage.success('订阅成功')
    }
  } catch (error) {
    console.error('订阅失败:', error)
    ElMessage.error('订阅失败')
  } finally {
    subscribing.value = false
  }
}

// 处理取消订阅
const handleUnsubscribe = async () => {
  subscribing.value = true
  try {
    const response = await columnApi.unsubscribeColumn(columnId.value)
    if (isSuccess(response)) {
      isSubscribed.value = false
      if (column.value) {
        column.value.subscriber_count = Math.max(0, (column.value.subscriber_count || 0) - 1)
      }
      ElMessage.success('已取消订阅')
    }
  } catch (error) {
    console.error('取消订阅失败:', error)
    ElMessage.error('取消订阅失败')
  } finally {
    subscribing.value = false
  }
}

// 处理文章点击
const handleBlogClick = blog => {
  router.push(`/blog/${blog.id}`)
}

// 返回上一页
const goBack = () => {
  router.back()
}

// 处理登录
const handleLogin = () => {
  router.push('/login')
}

// 处理编辑
const handleEdit = () => {
  router.push(`/columns/${columnId.value}/edit`)
}

// 初始化
onMounted(() => {
  fetchColumnDetail()
})

// 清理
onUnmounted(() => {
  if (abortController) {
    abortController.abort()
    abortController = null
  }
})
</script>

<style scoped>
  .line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
</style>
