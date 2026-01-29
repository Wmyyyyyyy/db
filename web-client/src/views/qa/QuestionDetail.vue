<template>
  <div class="question-detail-page min-h-screen bg-background pt-20">
    <div v-loading="loading" class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- 问题内容 -->
      <div v-if="question" class="bg-card rounded-xl shadow-sm border border-border p-8 mb-6 transition-shadow duration-300 ease-in-out hover:shadow-lg">
        <!-- 标题 -->
        <h1 class="text-4xl font-bold font-serif text-foreground mb-4">
          {{ question.title }}
        </h1>

        <!-- 元信息 -->
        <div class="flex items-center gap-6 text-sm text-muted-foreground mb-6 pb-6 border-b border-border">
          <!-- 作者 -->
          <div v-if="question.author">
            <UserInfo 
              :user="question.author" 
              avatar-size="sm"
              name-size="sm"
              name-class="text-card-foreground"
              gap="2"
            />
          </div>

          <!-- 发布时间 -->
          <span>{{ formatDate(question.created_at) }}</span>

          <!-- 统计 -->
          <span class="flex items-center gap-1">
            <el-icon><View /></el-icon>
            {{ question.view_count || 0 }} 浏览
          </span>
          <span class="flex items-center gap-1">
            <el-icon><ChatDotRound /></el-icon>
            {{ question.comment_count || 0 }} 评论
          </span>
        </div>

        <!-- 问题内容 -->
        <div class="prose prose-slate max-w-none mb-6" v-html="sanitizeHTML(question.content_html)"></div>

        <!-- 标签 -->
        <div v-if="question.tags && question.tags.length > 0" class="flex flex-wrap gap-2 mb-6">
          <span
            v-for="tag in question.tags"
            :key="tag.id || tag.name || tag"
            class="inline-flex items-center px-3 py-1 bg-secondary text-secondary-foreground rounded-full text-xs font-medium hover:bg-accent transition-all duration-300 ease-in-out transform hover:scale-105"
          >
            {{ tag.name || tag }}
          </span>
        </div>

        <!-- 操作按钮 -->
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-4">
            <el-button
              v-if="isAuthor"
              type="primary"
              plain
              size="large"
              @click="handleEdit"
            >
              编辑
            </el-button>
            <el-button
              v-if="isAuthor"
              type="danger"
              plain
              size="large"
              @click="handleDelete"
            >
              删除
            </el-button>
            <el-button
              :type="question.is_collected ? 'primary' : 'default'"
              :icon="question.is_collected ? StarFilled : Star"
              size="large"
              @click="handleCollect"
            >
              {{ question.is_collected ? '已收藏' : '收藏' }}
              <span v-if="question.collection_count > 0" class="ml-1 text-xs opacity-75">
                ({{ question.collection_count }})
              </span>
            </el-button>
            
            <!-- 举报按钮 -->
            <ReportButton
              content-type="question"
              :content-id="question.id"
              :author-id="question.author?.id"
            />
          </div>
          
          <!-- 分享按钮 -->
          <ShareButton
            content-type="question"
            :content-id="question.id"
          />
        </div>
      </div>

      <!-- 评论区 -->
      <div v-if="question" class="bg-card rounded-xl shadow-sm border border-border p-8 transition-shadow duration-300 ease-in-out hover:shadow-lg">
        <CommentList
          content-type="question"
          :content-id="question.id"
          @comment-added="handleCommentAdded"
          @comment-deleted="handleCommentDeleted"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useHead } from '@vueuse/head'
import { ElMessage, ElMessageBox } from 'element-plus'
import { View, ChatDotRound, Star, StarFilled } from '@element-plus/icons-vue'
import CommentList from '@/components/comment/CommentList.vue'
import UserInfo from '@/components/common/UserInfo.vue'
import ShareButton from '@/components/common/ShareButton.vue'
import ReportButton from '@/components/common/ReportButton.vue'
import { qaApi } from '@/api/qa'
import { interactionApi } from '@/api/interaction'
import { sanitizeHTML } from '@/utils/sanitize'
import { useAuthStore } from '@/stores/auth'
import { isSuccess, getData, getCreatedId } from '@/utils/response'
import { generateQuestionSEO } from '@/utils/seo'
import websocket from '@/utils/websocket'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

// 数据
const loading = ref(false)
const question = ref(null)

// 动态 SEO
const seoData = computed(() => generateQuestionSEO(question.value))
useHead(seoData)

// 计算属性
const isAuthor = computed(() => {
  return authStore.user && question.value && authStore.user.id === question.value.author?.id
})

// 加载问题详情
const loadQuestion = async () => {
  loading.value = true
  try {
    const questionId = route.params.id
    const response = await qaApi.getQuestionDetail(questionId)
    
    if (isSuccess(response)) {
      question.value = getData(response)
    }
  } catch (error) {
    console.error('加载问题详情失败:', error)
    ElMessage.error('加载问题详情失败')
  } finally {
    loading.value = false
  }
}

// 评论添加后的处理
const handleCommentAdded = () => {
  if (question.value) {
    question.value.comment_count = (question.value.comment_count || 0) + 1
  }
}

// 评论删除后的处理
const handleCommentDeleted = () => {
  if (question.value && question.value.comment_count > 0) {
    question.value.comment_count -= 1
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
    hour: '2-digit',
    minute: '2-digit',
  })
}

// 处理编辑
const handleEdit = () => {
  router.push(`/qa/${question.value.id}/edit`)
}

// 处理删除
const handleDelete = async () => {
  try {
    await ElMessageBox.confirm('确定要删除这个问题吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })

    await qaApi.deleteQuestion(question.value.id)
    ElMessage.success('删除成功')
    router.push('/qa')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除问题失败:', error)
      ElMessage.error('删除问题失败')
    }
  }
}

// 处理收藏
const handleCollect = async () => {
  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }

  try {
    if (question.value.is_collected) {
      // 取消收藏
      await interactionApi.uncollect(question.value.collection_id)
      question.value.is_collected = false
      question.value.collection_count--
      ElMessage.success('已取消收藏')
    } else {
      // 收藏
      const response = await interactionApi.collect({
        content_type: 'question',
        content_id: question.value.id,
      })
      question.value.is_collected = true
      const collectionId = getCreatedId(response)
      if (collectionId) {
        question.value.collection_id = collectionId
      }
      question.value.collection_count++
      ElMessage.success('收藏成功')
    }
  } catch (error) {
    console.error('收藏操作失败:', error)
    ElMessage.error('操作失败')
  }
}

// WebSocket 实时更新处理
const setupWebSocket = () => {
  const questionId = route.params.id
  const token = authStore.token
  
  if (!token || !questionId) return
  
  // 连接到内容频道
  websocket.connect(token, `content/question/${questionId}`)
  
  // 监听点赞数更新
  websocket.on('interaction.like', (data) => {
    if (question.value && data.content_id === question.value.id) {
      question.value.like_count = data.like_count
      console.log('📊 实时更新点赞数:', data.like_count)
    }
  })
  
  // 监听评论数更新
  websocket.on('interaction.comment', (data) => {
    if (question.value && data.content_id === question.value.id) {
      question.value.comment_count = data.comment_count
      console.log('📊 实时更新评论数:', data.comment_count)
      
      // 如果有最新评论信息，可以显示提示
      if (data.latest_comment) {
        ElMessage.info({
          message: `${data.latest_comment.author} 发表了新评论`,
          duration: 3000
        })
      }
    }
  })
  
  // 监听浏览量更新
  websocket.on('interaction.view', (data) => {
    if (question.value && data.content_id === question.value.id) {
      question.value.view_count = data.view_count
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
  loadQuestion()
  setupWebSocket()
})

// 组件卸载时清理
onUnmounted(() => {
  cleanupWebSocket()
})
</script>

<style scoped>
/* Prose样式 */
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
  margin-top: 1.5em;
  margin-bottom: 0.5em;
  color: var(--foreground);
}

.prose :deep(p) {
  margin-bottom: 1em;
}

.prose :deep(a) {
  color: var(--primary);
  text-decoration: none;
  transition: opacity 0.3s ease;
}

.prose :deep(a:hover) {
  opacity: 0.8;
  text-decoration: underline;
}

.prose :deep(code) {
  background-color: var(--muted);
  color: var(--foreground);
  padding: 0.2em 0.4em;
  border-radius: 0.25rem;
  font-size: 0.875em;
}

.prose :deep(pre) {
  background-color: var(--foreground);
  color: var(--card);
  padding: 1em;
  border-radius: var(--radius-md);
  overflow-x: auto;
}

.prose :deep(blockquote) {
  border-left: 4px solid var(--primary);
  padding-left: 1em;
  color: var(--muted-foreground);
  font-style: italic;
  background-color: var(--muted);
  padding: 1em;
  border-radius: var(--radius-sm);
}

.prose :deep(ul),
.prose :deep(ol) {
  padding-left: 1.5em;
  margin-bottom: 1em;
}

.prose :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: var(--radius-md);
}

.prose :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 1em 0;
}

.prose :deep(th),
.prose :deep(td) {
  border: 1px solid var(--border);
  padding: 0.5em 1em;
}

.prose :deep(th) {
  background-color: var(--muted);
  font-weight: 600;
}
</style>
