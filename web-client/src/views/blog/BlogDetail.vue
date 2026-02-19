<template>
  <div class="blog-detail-page min-h-screen bg-background pt-20">
    <!-- 加载状态：文章骨架屏 -->
    <SkeletonArticle v-if="loading" />

    <!-- 错误状态 -->
    <div v-else-if="loadError" class="flex flex-col items-center justify-center min-h-[60vh] px-4">
      <ErrorState
        title="加载失败"
        description="网络不太稳定，请检查网络后重试"
        retry-text="重新加载"
        :show-back-home="true"
        :show-back="true"
        @retry="handleRetry"
      />
    </div>

    <!-- 博客内容 -->
    <div v-else-if="blog" class="max-w-5xl mx-auto px-4 py-8" ref="mainContentRef">
      <!-- 组合导航栏 -->
      <nav class="flex items-center justify-between mb-6 text-sm">
        <div class="flex items-center gap-2">
          <button
            @click="goBack"
            class="flex items-center gap-1 px-3 py-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-md transition-all duration-200"
          >
            <el-icon><ArrowLeft /></el-icon>
            <span>返回</span>
          </button>
          <span class="text-border">/</span>
        </div>
        <div class="flex items-center gap-1 text-muted-foreground">
          <router-link to="/" class="hover:text-primary transition-colors">首页</router-link>
          <span class="mx-1">/</span>
          <span class="text-foreground">{{ blog.title }}</span>
        </div>
      </nav>

      <!-- 文章头部 -->
      <article
        class="bg-card rounded-xl shadow-sm border border-border overflow-hidden mb-6 transition-shadow duration-300 ease-in-out hover:shadow-lg"
      >
        <!-- 封面图 -->
        <div v-if="blog.cover_image" class="aspect-[21/9] overflow-hidden">
          <OptimizedImage
            :src="blog.cover_image"
            sizes="(max-width: 768px) 100vw, 1200px"
            :lazy-load="false"
            :alt="blog.title"
            class="w-full h-full object-cover"
          />
        </div>

        <!-- 文章信息 -->
        <div class="p-8 md:p-12">
          <!-- 标题 -->
          <h1
            class="text-3xl md:text-4xl lg:text-5xl font-bold font-serif text-foreground mb-8 leading-tight"
          >
            {{ blog.title }}
          </h1>

          <!-- 作者信息区域 -->
          <UserInfo
            :user="blog.author"
            avatar-size="lg"
            avatar-bordered
            border-color="border"
            name-size="lg"
            name-weight="semibold"
            gap="4"
            clickable
            custom-class="mb-8"
            @click="goToUserProfile(blog.author?.id)"
          >
            <template #extra>
              <div class="flex items-center gap-3 text-sm text-muted-foreground">
                <span>{{ formatDate(blog.published_at || blog.created_at) }}</span>
                <span class="text-border">·</span>
                <span class="flex items-center gap-1">
                  <el-icon><View /></el-icon>
                  {{ blog.view_count || 0 }} 阅读
                </span>
                <span class="text-border">·</span>
                <span class="flex items-center gap-1">
                  <el-icon><ChatDotRound /></el-icon>
                  {{ blog.comment_count || 0 }} 评论
                </span>
              </div>
            </template>
          </UserInfo>

          <!-- 标签 -->
          <div v-if="blog.tags && blog.tags.length > 0" class="flex flex-wrap gap-2 mb-8">
            <router-link
              v-for="tag in blog.tags"
              :key="tag.id || tag.name || tag"
              :to="{ name: 'SearchResult', query: { q: tag.name || tag } }"
              class="inline-flex items-center px-3 py-1.5 bg-secondary text-secondary-foreground rounded-full text-sm font-medium hover:bg-primary hover:text-primary-foreground transition-all duration-300 ease-in-out cursor-pointer transform hover:scale-105 no-underline"
            >
              {{ tag.name || tag }}
            </router-link>
          </div>

          <!-- 操作按钮区域 -->
          <div class="flex items-center justify-between pb-8 mb-8 border-b border-border">
            <div class="flex items-center gap-3 flex-wrap">
              <!-- 点赞按钮 -->
              <InteractionButton
                ref="likeButtonRef"
                type="like"
                :is-active="blog.is_liked"
                :count="blog.like_count"
                :loading="likeLoading"
                :is-animating="likeAnimating"
                show-text
                :aria-label="blog.is_liked ? '取消点赞' : '点赞'"
                :aria-pressed="blog.is_liked"
                role="button"
                :tabindex="0"
                @click="toggleLike"
                @keydown.enter="toggleLike"
                @keydown.space.prevent="toggleLike"
              />

              <!-- 收藏按钮 -->
              <InteractionButton
                ref="collectButtonRef"
                type="collect"
                :is-active="blog.is_collected"
                :count="blog.collection_count"
                :loading="collectLoading"
                :is-animating="collectAnimating"
                show-text
                :aria-label="blog.is_collected ? '取消收藏' : '收藏'"
                :aria-pressed="blog.is_collected"
                role="button"
                :tabindex="0"
                @click="toggleCollection"
                @keydown.enter="toggleCollection"
                @keydown.space.prevent="toggleCollection"
              />

              <!-- 分享按钮组件 -->
              <ShareButton content-type="blog" :content-id="blog.id" />

              <!-- 举报按钮 -->
              <ReportButton
                content-type="blog"
                :content-id="blog.id"
                :author-id="blog.author?.id"
              />
            </div>
          </div>

          <!-- 文章内容 -->
          <div class="prose prose-slate max-w-none" v-html="sanitizedContent"></div>

          <!-- 专栏信息 -->
          <div
            v-if="blog.column || blog.column_name"
            class="mt-8 p-4 bg-secondary rounded-lg border border-border transition-all duration-300 ease-in-out hover:shadow-md"
          >
            <div class="flex items-center gap-3">
              <el-icon class="text-2xl text-primary"><Collection /></el-icon>
              <div class="flex-1">
                <div class="text-sm text-muted-foreground">本文收录于专栏</div>
                <div
                  class="font-medium text-primary cursor-pointer hover:text-primary/90 transition-colors duration-300 ease-in-out"
                  @click="goToColumn(blog.column?.id || blog.column)"
                >
                  {{ blog.column_name || blog.column?.name || '未知专栏' }}
                </div>
              </div>
              <el-icon class="text-muted-foreground"><ArrowRight /></el-icon>
            </div>
          </div>
        </div>
      </article>

      <!-- 评论区 -->
      <div
        class="bg-card rounded-xl shadow-sm border border-border p-8 transition-shadow duration-300 ease-in-out hover:shadow-lg"
      >
        <CommentList
          ref="commentListRef"
          content-type="blog"
          :content-id="blog.id"
          @comment-added="handleCommentAdded"
          @comment-deleted="handleCommentDeleted"
        />
      </div>
    </div>

    <!-- 404：内容不存在 -->
    <div v-else class="flex flex-col items-center justify-center min-h-screen">
      <el-empty description="文章不存在或已被删除">
        <el-button type="primary" @click="goBack">返回</el-button>
      </el-empty>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useHead } from '@vueuse/head'
import { ElMessage } from 'element-plus'
import {
  View,
  ChatDotRound,
  Collection,
  ArrowRight,
  ArrowLeft,
} from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import CommentList from '@/components/comment/CommentList.vue'
import UserInfo from '@/components/common/UserInfo.vue'
import InteractionButton from '@/components/common/InteractionButton.vue'
import ReportButton from '@/components/common/ReportButton.vue'
import ShareButton from '@/components/common/ShareButton.vue'
import OptimizedImage from '@/components/common/OptimizedImage.vue'
import SkeletonArticle from '@/components/common/SkeletonArticle.vue'
import ErrorState from '@/components/common/ErrorState.vue'
import { blogApi } from '@/api/blog'
import { interactionApi } from '@/api/interaction'
import { sanitizeHtmlWithLinks } from '@/utils/sanitize'
import { generateBlogSEO } from '@/utils/seo'
import websocket from '@/utils/websocket'

// 添加本地缓存功能
const LOCAL_CACHE_KEY = 'blog_detail_cache'
const CACHE_DURATION = 5 * 60 * 1000
const MAX_CACHE_SIZE = 20

// 从本地存储获取缓存的博客数据
const getCachedBlog = (blogId) => {
  try {
    const cache = localStorage.getItem(LOCAL_CACHE_KEY)
    if (cache) {
      const parsed = JSON.parse(cache)
      const cachedItem = parsed[blogId]
      
      if (cachedItem && Date.now() - cachedItem.timestamp < CACHE_DURATION) {
        return cachedItem.data
      }
    }
    return null
  } catch (error) {
    console.error('读取缓存失败:', error)
    return null
  }
}

// 将博客数据缓存到本地存储
const setCachedBlog = (blogId, data) => {
  try {
    const cache = JSON.parse(localStorage.getItem(LOCAL_CACHE_KEY) || '{}')
    const now = Date.now()
    
    Object.keys(cache).forEach(key => {
      if (now - cache[key].timestamp > CACHE_DURATION) {
        delete cache[key]
      }
    })
    
    const keys = Object.keys(cache)
    if (keys.length >= MAX_CACHE_SIZE) {
      const oldestKey = keys.sort((a, b) => cache[a].timestamp - cache[b].timestamp)[0]
      delete cache[oldestKey]
    }
    
    cache[blogId] = {
      data,
      timestamp: now,
    }
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(cache))
  } catch (error) {
    console.error('写入缓存失败:', error)
  }
}

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

// 状态
const blog = ref(null)
const loading = ref(false)
const loadError = ref(false)
const likeLoading = ref(false)
const likeAnimating = ref(false)
const collectLoading = ref(false)
const collectAnimating = ref(false)
const mainContentRef = ref(null)
const commentListRef = ref(null)
let animationTimer = null

// 计算属性
const isAuthenticated = computed(() => authStore.isAuthenticated)

// 动态设置 SEO
const seoData = ref(generateBlogSEO(null))
useHead(seoData)

// 监听 blog 变化更新 SEO
watch(blog, (newBlog) => {
  seoData.value = generateBlogSEO(newBlog)
}, { immediate: true })

// 清理后的HTML内容
const sanitizedContent = computed(() => {
  if (!blog.value?.content_html) return ''
  return sanitizeHtmlWithLinks(blog.value.content_html)
})

// 加载博客详情
const loadBlogDetail = async () => {
  loading.value = true
  loadError.value = false
  try {
    const blogId = route.params.id
    
    // 验证博客ID格式
    if (!blogId || isNaN(parseInt(blogId))) {
      console.error('无效的博客ID:', blogId)
      loadError.value = true
      blog.value = null
      return
    }
    
    // 尝试从缓存加载
    const cachedBlog = getCachedBlog(blogId)
    if (cachedBlog) {
      blog.value = cachedBlog
      loading.value = false
      // 同时发起后台更新请求
      try {
        const response = await blogApi.getBlogDetail(blogId)
        if (response.code === 200 && response.data) {
          blog.value = response.data
          setCachedBlog(blogId, response.data)
        }
      } catch (e) {
        console.error('后台更新失败:', e)
      }
      return
    }
    
    const response = await blogApi.getBlogDetail(blogId)

    if (response.code === 200 && response.data) {
      blog.value = response.data
      // 缓存数据
      setCachedBlog(blogId, response.data)
    } else if (response.code === 404) {
      // 明确的404处理
      blog.value = null
    } else {
      // 其他错误情况
      console.error('API响应错误:', response)
      loadError.value = true
      blog.value = null
    }
  } catch (error) {
    console.error('加载博客详情失败:', error)
    
    // 根据错误类型进行不同处理
    if (error.response) {
      // 服务器响应了错误状态码
      if (error.response.status === 404) {
        blog.value = null
      } else {
        loadError.value = true
        blog.value = null
      }
    } else if (error.request) {
      // 请求已发出但没有收到响应（网络错误）
      console.error('网络错误:', error.request)
      loadError.value = true
      blog.value = null
    } else {
      // 其他错误
      console.error('请求错误:', error.message)
      loadError.value = true
      blog.value = null
    }
  } finally {
    loading.value = false
  }
}

// 错误态重试
const handleRetry = () => {
  loadBlogDetail()
}

// 切换点赞状态（乐观更新）
const toggleLike = async () => {
  if (!isAuthenticated.value) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }

  if (likeLoading.value) return

  const previousState = {
    is_liked: blog.value.is_liked,
    like_count: blog.value.like_count,
    like_id: blog.value.like_id,
  }

  likeLoading.value = true
  likeAnimating.value = true

  try {
    if (blog.value.is_liked) {
      blog.value.is_liked = false
      blog.value.like_count = Math.max(0, blog.value.like_count - 1)

      await interactionApi.unlikeByContent('blog', blog.value.id)
      blog.value.like_id = null
      ElMessage.success('已取消点赞')
    } else {
      blog.value.is_liked = true
      blog.value.like_count += 1

      const response = await interactionApi.like({
        content_type: 'blog',
        content_id: blog.value.id,
      })
      if (response.data?.id) {
        blog.value.like_id = response.data.id
      }
      ElMessage.success('点赞成功')
    }
  } catch (error) {
    blog.value.is_liked = previousState.is_liked
    blog.value.like_count = previousState.like_count
    blog.value.like_id = previousState.like_id
    console.error('点赞操作失败:', error)
    const errorMessage = error.response?.data?.message || error.message || '操作失败'
    ElMessage.error(errorMessage)
  } finally {
    likeLoading.value = false
    animationTimer = setTimeout(() => {
      likeAnimating.value = false
    }, 300)
  }
}

// 切换收藏状态（乐观更新）
const toggleCollection = async () => {
  if (!isAuthenticated.value) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }

  if (collectLoading.value) return

  const previousState = {
    is_collected: blog.value.is_collected,
    collection_count: blog.value.collection_count,
    collection_id: blog.value.collection_id,
  }

  collectLoading.value = true
  collectAnimating.value = true

  try {
    if (blog.value.is_collected) {
      blog.value.is_collected = false
      blog.value.collection_count = Math.max(0, blog.value.collection_count - 1)

      if (blog.value.collection_id) {
        await interactionApi.deleteCollection(blog.value.collection_id)
      } else {
        await interactionApi.deleteCollectionByContent('blog', blog.value.id)
      }
      blog.value.collection_id = null
      ElMessage.success('已取消收藏')
    } else {
      blog.value.is_collected = true
      blog.value.collection_count += 1

      const response = await interactionApi.createCollection({
        content_type: 'blog',
        content_id: blog.value.id,
      })
      if (response.data?.id) {
        blog.value.collection_id = response.data.id
      }
      ElMessage.success('收藏成功')
    }
  } catch (error) {
    blog.value.is_collected = previousState.is_collected
    blog.value.collection_count = previousState.collection_count
    blog.value.collection_id = previousState.collection_id
    console.error('收藏操作失败:', error)
    const errorMessage = error.response?.data?.message || error.message || '操作失败'
    ElMessage.error(errorMessage)
  } finally {
    collectLoading.value = false
    animationTimer = setTimeout(() => {
      collectAnimating.value = false
    }, 300)
  }
}

// 评论添加后的处理
const handleCommentAdded = () => {
  if (blog.value) {
    blog.value.comment_count += 1
  }
}

// 评论删除后的处理
const handleCommentDeleted = () => {
  if (blog.value && blog.value.comment_count > 0) {
    blog.value.comment_count -= 1
  }
}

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

// 跳转到用户主页
const goToUserProfile = userId => {
  if (userId) {
    router.push(`/user/${userId}`)
  }
}

// 跳转到专栏
const goToColumn = columnId => {
  router.push(`/columns/${columnId}`)
}

// 返回
const goBack = () => {
  router.back()
}

// WebSocket 实时更新处理
const setupWebSocket = () => {
  const blogId = route.params.id
  const token = authStore.token

  if (!token || !blogId) return

  try {
    if (!websocket.isConnected()) {
      websocket.connect(token, `content/blog/${blogId}`)
    }
    
    websocket.on('interaction.like', data => {
      if (blog.value && data.content_id === blog.value.id) {
        blog.value.like_count = data.like_count
        blog.value.is_liked = data.is_liked
        blog.value.like_id = data.like_id
      }
    })

    websocket.on('interaction.comment', data => {
      if (blog.value && data.content_id === blog.value.id) {
        blog.value.comment_count = data.comment_count

        if (data.action === 'create' && data.comment) {
          if (commentListRef.value?.prependComment) {
            commentListRef.value.prependComment(data.comment)
          }
          ElMessage.info({
            message: `${data.comment.author?.nickname || data.comment.author?.username || '有人'} 发表了新评论`,
            duration: 3000,
          })
        } else if (data.latest_comment) {
          ElMessage.info({
            message: `${data.latest_comment.author} 发表了新评论`,
            duration: 3000,
          })
        }
      }
    })

    websocket.on('interaction.view', data => {
      if (blog.value && data.content_id === blog.value.id) {
        blog.value.view_count = data.view_count
      }
    })

    websocket.on('interaction.collect', data => {
      if (blog.value && data.content_id === blog.value.id) {
        blog.value.collection_count = data.collection_count
        blog.value.is_collected = data.is_collected
        blog.value.collection_id = data.collection_id
      }
    })
  } catch (error) {
    console.error('WebSocket连接失败:', error)
  }
}

// 清理 WebSocket 连接
const cleanupWebSocket = () => {
  try {
    websocket.off('interaction.like')
    websocket.off('interaction.comment')
    websocket.off('interaction.view')
    websocket.off('interaction.collect')
    websocket.disconnect() // 添加断开连接
  } catch (error) {
    console.error('WebSocket清理失败:', error)
  }
}

// 初始化
onMounted(() => {
  loadBlogDetail()
  setupWebSocket()
})

// 组件卸载时清理
onUnmounted(() => {
  if (animationTimer) {
    clearTimeout(animationTimer)
    animationTimer = null
  }
  cleanupWebSocket()
})
</script>

<style scoped>
  /* Prose样式 - 优化文章阅读体验 */
  .prose {
    color: var(--foreground);
    line-height: 1.8;
  }

  .prose :deep(h1),
  .prose :deep(h2),
  .prose :deep(h3),
  .prose :deep(h4),
  .prose :deep(h5),
  .prose :deep(h6) {
    font-family: 'Noto Serif TC', serif;
    font-weight: 600;
    margin-top: 2em;
    margin-bottom: 1em;
    line-height: 1.4;
    color: var(--foreground);
  }

  .prose :deep(h1) {
    font-size: 2em;
  }

  .prose :deep(h2) {
    font-size: 1.5em;
  }

  .prose :deep(h3) {
    font-size: 1.25em;
  }

  .prose :deep(p) {
    margin-bottom: 1.5em;
  }

  .prose :deep(a) {
    color: var(--primary);
    text-decoration: none;
    transition: all 0.3s ease-in-out;
  }

  .prose :deep(a:hover) {
    opacity: 0.8;
    text-decoration: underline;
  }

  .prose :deep(img) {
    max-width: 100%;
    height: auto;
    border-radius: var(--radius-md);
    margin: 2em auto;
    display: block;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    /* 图片懒加载通过 HTML 属性实现，见 sanitizeHtmlWithLinks 函数 */
  }

  .prose :deep(code) {
    background-color: var(--muted);
    color: var(--foreground);
    padding: 0.2em 0.4em;
    border-radius: var(--radius-sm);
    font-size: 0.9em;
    font-family: 'Consolas', 'Monaco', monospace;
  }

  .prose :deep(pre) {
    background-color: var(--foreground);
    color: var(--card);
    padding: 1.5em;
    border-radius: var(--radius-md);
    overflow-x: auto;
    margin: 2em 0;
  }

  .prose :deep(pre code) {
    background-color: transparent;
    padding: 0;
    color: inherit;
  }

  .prose :deep(blockquote) {
    border-left: 4px solid var(--primary);
    padding: 1em 1.5em;
    margin: 2em 0;
    background-color: var(--muted);
    color: var(--muted-foreground);
    font-style: italic;
    border-radius: var(--radius-sm);
  }

  .prose :deep(ul),
  .prose :deep(ol) {
    padding-left: 2em;
    margin-bottom: 1.5em;
  }

  .prose :deep(li) {
    margin-bottom: 0.5em;
  }

  .prose :deep(table) {
    width: 100%;
    border-collapse: collapse;
    margin: 2em 0;
    border-radius: var(--radius-md);
    overflow: hidden;
  }

  .prose :deep(th),
  .prose :deep(td) {
    border: 1px solid var(--border);
    padding: 0.75em;
    text-align: left;
  }

  .prose :deep(th) {
    background-color: var(--muted);
    font-weight: 600;
    color: var(--foreground);
  }

  .prose :deep(hr) {
    border: none;
    border-top: 2px solid var(--border);
    margin: 3em 0;
  }

  /* 移除标签链接下划线 */
  .no-underline {
    text-decoration: none;
  }

  .no-underline:hover {
    text-decoration: none;
  }
</style>
