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
            <div class="flex items-center gap-3">
              <el-button
                :type="blog.is_collected ? 'primary' : 'default'"
                :icon="blog.is_collected ? StarFilled : Star"
                :loading="collectLoading"
                size="large"
                @click="toggleCollection"
              >
                {{ blog.is_collected ? '已收藏' : '收藏' }}
                <span v-if="blog.collection_count > 0" class="ml-1 text-xs opacity-75">
                  {{ blog.collection_count }}
                </span>
              </el-button>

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
          <div class="mb-4">
            <el-button size="small" @click="showRawHtml = !showRawHtml">
              {{ showRawHtml ? '显示渲染内容' : '显示原始HTML' }}
            </el-button>
          </div>

          <div v-if="showRawHtml" class="bg-gray-100 p-4 rounded mb-4 overflow-auto">
            <pre class="text-xs">{{ blog.content_html }}</pre>
          </div>

          <div v-else class="prose prose-slate max-w-none" v-html="sanitizedContent"></div>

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
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useHead } from '@vueuse/head'
import { ElMessage } from 'element-plus'
import {
  View,
  ChatDotRound,
  Star,
  StarFilled,
  Collection,
  ArrowRight,
} from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import CommentList from '@/components/comment/CommentList.vue'
import UserInfo from '@/components/common/UserInfo.vue'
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

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

// 状态
const blog = ref(null)
const loading = ref(false)
const loadError = ref(false)
const collectLoading = ref(false)
const showRawHtml = ref(false)
const mainContentRef = ref(null)

// 计算属性
const isAuthenticated = computed(() => authStore.isAuthenticated)

// 动态设置 SEO
const seoData = computed(() => generateBlogSEO(blog.value))
useHead(seoData)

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
    const response = await blogApi.getBlogDetail(blogId)

    if (response.code === 200 && response.data) {
      blog.value = response.data
    }
  } catch (error) {
    console.error('加载博客详情失败:', error)
    if (error.response?.status === 404) {
      blog.value = null
    } else {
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

// 切换收藏状态
const toggleCollection = async () => {
  if (!isAuthenticated.value) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }

  collectLoading.value = true
  try {
    if (blog.value.is_collected) {
      // 取消收藏
      // 注意：这里需要collection_id，实际应该从blog对象中获取
      // 简化处理：重新加载博客详情来获取最新状态
      await interactionApi.deleteCollection(blog.value.collection_id)
      blog.value.is_collected = false
      blog.value.collection_count = Math.max(0, blog.value.collection_count - 1)
      ElMessage.success('已取消收藏')
    } else {
      // 添加收藏
      const response = await interactionApi.createCollection({
        content_type: 'blog',
        content_id: blog.value.id,
      })
      blog.value.is_collected = true
      blog.value.collection_count += 1
      if (response.data?.id) {
        blog.value.collection_id = response.data.id
      }
      ElMessage.success('收藏成功')
    }
  } catch (error) {
    console.error('收藏操作失败:', error)
    ElMessage.error(error.response?.data?.message || '操作失败')
  } finally {
    collectLoading.value = false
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

  // 连接到内容频道
  websocket.connect(token, `content/blog/${blogId}`)

  // 监听点赞数更新
  websocket.on('interaction.like', data => {
    if (blog.value && data.content_id === blog.value.id) {
      blog.value.like_count = data.like_count
      console.log('📊 实时更新点赞数:', data.like_count)
    }
  })

  // 监听评论数更新
  websocket.on('interaction.comment', data => {
    if (blog.value && data.content_id === blog.value.id) {
      blog.value.comment_count = data.comment_count
      console.log('📊 实时更新评论数:', data.comment_count)

      // 如果有最新评论信息，可以显示提示
      if (data.latest_comment) {
        ElMessage.info({
          message: `${data.latest_comment.author} 发表了新评论`,
          duration: 3000,
        })
      }
    }
  })

  // 监听浏览量更新
  websocket.on('interaction.view', data => {
    if (blog.value && data.content_id === blog.value.id) {
      blog.value.view_count = data.view_count
      console.log('📊 实时更新浏览量:', data.view_count)
    }
  })
}

// 清理 WebSocket 连接
const cleanupWebSocket = () => {
  websocket.off('interaction.like')
  websocket.off('interaction.comment')
  websocket.off('interaction.view')
}

// 初始化
onMounted(() => {
  loadBlogDetail()
  setupWebSocket()
})

// 组件卸载时清理
onUnmounted(() => {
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
