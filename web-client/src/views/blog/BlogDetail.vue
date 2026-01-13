<template>
  <div class="blog-detail-page min-h-screen bg-slate-50 pt-20">
    <!-- 加载状态 -->
    <div v-if="loading" class="flex justify-center items-center min-h-screen">
      <el-icon class="is-loading text-4xl text-blue-500">
        <Loading />
      </el-icon>
    </div>

    <!-- 博客内容 -->
    <div v-else-if="blog" class="max-w-5xl mx-auto px-4 py-8">
      <!-- 文章头部 -->
      <article class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mb-6">
        <!-- 封面图 -->
        <div v-if="blog.cover_image" class="aspect-[21/9] overflow-hidden">
          <img
            :src="blog.cover_image"
            :alt="blog.title"
            class="w-full h-full object-cover"
          />
        </div>

        <!-- 文章信息 -->
        <div class="p-8 md:p-12">
          <!-- 标题 -->
          <h1 class="text-3xl md:text-4xl lg:text-5xl font-bold font-serif text-slate-800 mb-8 leading-tight">
            {{ blog.title }}
          </h1>

          <!-- 作者信息区域 -->
          <UserInfo 
            :user="blog.author" 
            avatar-size="lg"
            avatar-bordered
            border-color="slate-100"
            name-size="lg"
            name-weight="semibold"
            gap="4"
            clickable
            custom-class="mb-8"
            @click="goToUserProfile(blog.author?.id)"
          >
            <template #extra>
              <div class="flex items-center gap-3 text-sm text-slate-500">
                <span>{{ formatDate(blog.published_at || blog.created_at) }}</span>
                <span class="text-slate-300">·</span>
                <span class="flex items-center gap-1">
                  <el-icon><View /></el-icon>
                  {{ blog.view_count || 0 }} 阅读
                </span>
                <span class="text-slate-300">·</span>
                <span class="flex items-center gap-1">
                  <el-icon><ChatDotRound /></el-icon>
                  {{ blog.comment_count || 0 }} 评论
                </span>
              </div>
            </template>
          </UserInfo>

          <!-- 标签 -->
          <div v-if="blog.tags && blog.tags.length > 0" class="flex flex-wrap gap-2 mb-8">
            <span
              v-for="tag in blog.tags"
              :key="tag.id || tag.name || tag"
              class="inline-flex items-center px-3 py-1.5 bg-blue-50 text-blue-600 rounded-full text-sm font-medium hover:bg-blue-100 transition-colors cursor-pointer"
              @click="goToTagBlogs(tag.name || tag)"
            >
              {{ tag.name || tag }}
            </span>
          </div>

          <!-- 操作按钮区域 -->
          <div class="flex items-center justify-between pb-8 mb-8 border-b border-slate-200">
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
              <ShareButton
                content-type="blog"
                :content-id="blog.id"
              />
              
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
          
          <div
            v-else
            class="prose prose-slate max-w-none"
            v-html="sanitizedContent"
          ></div>

          <!-- 专栏信息 -->
          <div
            v-if="blog.column || blog.column_name"
            class="mt-8 p-4 bg-blue-50 rounded-lg border border-blue-100"
          >
            <div class="flex items-center gap-3">
              <el-icon class="text-2xl text-blue-500"><Collection /></el-icon>
              <div class="flex-1">
                <div class="text-sm text-slate-600">本文收录于专栏</div>
                <div
                  class="font-medium text-blue-600 cursor-pointer hover:text-blue-700 transition-colors"
                  @click="goToColumn(blog.column?.id || blog.column)"
                >
                  {{ blog.column_name || blog.column?.name || '未知专栏' }}
                </div>
              </div>
              <el-icon class="text-slate-400"><ArrowRight /></el-icon>
            </div>
          </div>
        </div>
      </article>

      <!-- 评论区 -->
      <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <CommentList
          content-type="blog"
          :content-id="blog.id"
          @comment-added="handleCommentAdded"
          @comment-deleted="handleCommentDeleted"
        />
      </div>
    </div>

    <!-- 404状态 -->
    <div v-else class="flex flex-col items-center justify-center min-h-screen">
      <el-empty description="文章不存在或已被删除">
        <el-button type="primary" @click="goBack">返回</el-button>
      </el-empty>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { View, ChatDotRound, Star, StarFilled, Collection, Loading, Share, ArrowRight } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import CommentList from '@/components/comment/CommentList.vue'
import UserInfo from '@/components/common/UserInfo.vue'
import ReportButton from '@/components/common/ReportButton.vue'
import ShareButton from '@/components/common/ShareButton.vue'
import { blogApi } from '@/api/blog'
import { interactionApi } from '@/api/interaction'
import { sanitizeHtmlWithLinks } from '@/utils/sanitize'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

// 状态
const blog = ref(null)
const loading = ref(false)
const collectLoading = ref(false)
const showRawHtml = ref(false)

// 计算属性
const isAuthenticated = computed(() => authStore.isAuthenticated)

// 清理后的HTML内容
const sanitizedContent = computed(() => {
  if (!blog.value?.content_html) return ''
  return sanitizeHtmlWithLinks(blog.value.content_html)
})

// 加载博客详情
const loadBlogDetail = async () => {
  loading.value = true
  try {
    const blogId = route.params.id
    const response = await blogApi.getBlogDetail(blogId)
    
    // response 已经是 {code: 200, message: 'success', data: {...}}
    if (response.code === 200 && response.data) {
      blog.value = response.data
    }
  } catch (error) {
    console.error('加载博客详情失败:', error)
    if (error.response?.status === 404) {
      blog.value = null
    } else {
      ElMessage.error('加载博客详情失败')
    }
  } finally {
    loading.value = false
  }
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
const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

// 跳转到用户主页
const goToUserProfile = (userId) => {
  if (userId) {
    router.push(`/user/${userId}`)
  }
}

// 跳转到标签博客列表
const goToTagBlogs = (tag) => {
  router.push(`/blog?tag=${encodeURIComponent(tag)}`)
}

// 跳转到专栏
const goToColumn = (columnId) => {
  router.push(`/columns/${columnId}`)
}

// 返回
const goBack = () => {
  router.back()
}

// 初始化
onMounted(() => {
  loadBlogDetail()
})
</script>

<style scoped>
/* Prose样式 - 优化文章阅读体验 */
.prose {
  color: #1e293b;
  line-height: 1.8;
}

.prose :deep(h1),
.prose :deep(h2),
.prose :deep(h3),
.prose :deep(h4),
.prose :deep(h5),
.prose :deep(h6) {
  font-family: 'Noto Serif SC', serif;
  font-weight: 600;
  margin-top: 2em;
  margin-bottom: 1em;
  line-height: 1.4;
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
  color: #3b82f6;
  text-decoration: none;
}

.prose :deep(a:hover) {
  color: #2563eb;
  text-decoration: underline;
}

.prose :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  margin: 2em auto;
  display: block;
}

.prose :deep(code) {
  background-color: #f1f5f9;
  padding: 0.2em 0.4em;
  border-radius: 4px;
  font-size: 0.9em;
  font-family: 'Consolas', 'Monaco', monospace;
}

.prose :deep(pre) {
  background-color: #1e293b;
  color: #e2e8f0;
  padding: 1.5em;
  border-radius: 8px;
  overflow-x: auto;
  margin: 2em 0;
}

.prose :deep(pre code) {
  background-color: transparent;
  padding: 0;
  color: inherit;
}

.prose :deep(blockquote) {
  border-left: 4px solid #3b82f6;
  padding-left: 1.5em;
  margin: 2em 0;
  color: #475569;
  font-style: italic;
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
}

.prose :deep(th),
.prose :deep(td) {
  border: 1px solid #e2e8f0;
  padding: 0.75em;
  text-align: left;
}

.prose :deep(th) {
  background-color: #f8fafc;
  font-weight: 600;
}
</style>
