<template>
  <div class="question-detail-page min-h-screen bg-slate-50 pt-20">
    <div v-loading="loading" class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- 问题内容 -->
      <div v-if="question" class="bg-white rounded-xl shadow-sm border border-slate-200 p-8 mb-6">
        <!-- 标题 -->
        <h1 class="text-4xl font-bold font-serif text-slate-800 mb-4">
          {{ question.title }}
        </h1>

        <!-- 元信息 -->
        <div class="flex items-center gap-6 text-sm text-slate-500 mb-6 pb-6 border-b border-slate-200">
          <!-- 作者 -->
          <div v-if="question.author">
            <UserInfo 
              :user="question.author" 
              avatar-size="sm"
              name-size="sm"
              name-class="text-slate-700"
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
            {{ question.answer_count || 0 }} 回答
          </span>
        </div>

        <!-- 问题内容 -->
        <div class="prose prose-slate max-w-none mb-6" v-html="sanitizeHTML(question.content_html)"></div>

        <!-- 标签 -->
        <div v-if="question.tags && question.tags.length > 0" class="flex flex-wrap gap-2 mb-6">
          <span
            v-for="tag in question.tags"
            :key="tag.id || tag.name || tag"
            class="inline-flex items-center px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-xs font-medium"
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
              size="small"
              @click="handleEdit"
            >
              编辑
            </el-button>
            <el-button
              v-if="isAuthor"
              type="danger"
              plain
              size="small"
              @click="handleDelete"
            >
              删除
            </el-button>
            <el-button
              :type="question.is_collected ? 'warning' : 'default'"
              plain
              size="small"
              :icon="Star"
              @click="handleCollect"
            >
              {{ question.is_collected ? '已收藏' : '收藏' }}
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

      <!-- 回答列表 -->
      <div v-if="question" class="mb-6">
        <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-4">
          <h2 class="text-2xl font-semibold font-serif text-slate-800 mb-4">
            {{ answers.length }} 个回答
          </h2>
        </div>

        <!-- 回答项 -->
        <div v-for="answer in answers" :key="answer.id" class="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-4">
          <!-- 已采纳标记 -->
          <div v-if="answer.is_accepted" class="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm font-medium mb-4">
            <el-icon><Check /></el-icon>
            已采纳
          </div>

          <!-- 回答内容 -->
          <div class="prose prose-slate max-w-none mb-4" v-html="sanitizeHTML(answer.content_html)"></div>

          <!-- 回答元信息 -->
          <div class="flex items-center justify-between text-sm text-slate-500 pt-4 border-t border-slate-200 mb-4">
            <div v-if="answer.author">
              <UserInfo 
                :user="answer.author" 
                avatar-size="sm"
                name-size="sm"
                name-class="text-slate-700"
                gap="2"
              >
                <template #extra>
                  <span>{{ formatDate(answer.created_at) }}</span>
                </template>
              </UserInfo>
            </div>

            <!-- 操作按钮 -->
            <div class="flex items-center gap-2">
              <el-button
                v-if="isQuestionAuthor && !answer.is_accepted && !question.has_accepted_answer"
                type="success"
                plain
                size="small"
                @click="handleAcceptAnswer(answer.id)"
              >
                采纳
              </el-button>
              <el-button
                v-if="isAnswerAuthor(answer)"
                type="primary"
                plain
                size="small"
                @click="handleEditAnswer(answer)"
              >
                编辑
              </el-button>
              <el-button
                v-if="isAnswerAuthor(answer)"
                type="danger"
                plain
                size="small"
                @click="handleDeleteAnswer(answer.id)"
              >
                删除
              </el-button>
              
              <!-- 举报按钮 -->
              <ReportButton
                content-type="answer"
                :content-id="answer.id"
                :author-id="answer.author?.id"
              />
            </div>
          </div>

          <!-- 答案评论区 -->
          <div class="mt-4 pt-4 border-t border-slate-100">
            <CommentList
              content-type="answer"
              :content-id="answer.id"
              :show-title="false"
              compact
              @comment-added="handleAnswerCommentAdded(answer)"
              @comment-deleted="handleAnswerCommentDeleted(answer)"
            />
          </div>
        </div>

        <!-- 空状态 -->
        <el-empty
          v-if="answers.length === 0"
          description="暂无回答"
          :image-size="150"
        />
      </div>

      <!-- 回答编辑器 -->
      <div v-if="question && authStore.isAuthenticated" class="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 class="text-xl font-semibold font-serif text-slate-800 mb-4">
          {{ editingAnswer ? '编辑回答' : '撰写回答' }}
        </h3>
        
        <div ref="editorContainer" class="mb-4"></div>

        <div class="flex items-center gap-4">
          <el-button
            type="primary"
            :loading="submitting"
            @click="handleSubmitAnswer"
          >
            {{ editingAnswer ? '更新回答' : '提交回答' }}
          </el-button>
          <el-button
            v-if="editingAnswer"
            @click="handleCancelEdit"
          >
            取消
          </el-button>
        </div>
      </div>

      <!-- 未登录提示 -->
      <div v-else-if="question" class="bg-white rounded-xl shadow-sm border border-slate-200 p-6 text-center">
        <p class="text-slate-600 mb-4">登录后即可回答问题</p>
        <el-button type="primary" @click="router.push('/login')">
          立即登录
        </el-button>
      </div>

      <!-- 评论区 -->
      <div v-if="question" class="mt-8">
        <CommentList
          content-type="question"
          :content-id="question.id"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { View, ChatDotRound, Star, Check } from '@element-plus/icons-vue'
import Vditor from 'vditor'
import 'vditor/dist/index.css'
import CommentList from '@/components/comment/CommentList.vue'
import UserInfo from '@/components/common/UserInfo.vue'
import ShareButton from '@/components/common/ShareButton.vue'
import ReportButton from '@/components/common/ReportButton.vue'
import { qaApi } from '@/api/qa'
import { interactionApi } from '@/api/interaction'
import { sanitizeHTML } from '@/utils/sanitize'
import { useAuthStore } from '@/stores/auth'
import { isSuccess, getData, getCreatedId } from '@/utils/response'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

// 数据
const loading = ref(false)
const submitting = ref(false)
const question = ref(null)
const answers = ref([])
const editorContainer = ref(null)
const editor = ref(null)
const editingAnswer = ref(null)

// 计算属性
const isAuthor = computed(() => {
  return authStore.user && question.value && authStore.user.id === question.value.author?.id
})

const isQuestionAuthor = computed(() => {
  return authStore.user && question.value && authStore.user.id === question.value.author?.id
})

const isAnswerAuthor = (answer) => {
  return authStore.user && answer && authStore.user.id === answer.author?.id
}

// 初始化编辑器
const initEditor = () => {
  if (!editorContainer.value || editor.value) return

  editor.value = new Vditor(editorContainer.value, {
    height: 400,
    placeholder: '请输入回答内容...',
    theme: 'classic',
    mode: 'wysiwyg',
    toolbar: [
      'emoji',
      'headings',
      'bold',
      'italic',
      'strike',
      '|',
      'line',
      'quote',
      'list',
      'ordered-list',
      'check',
      '|',
      'code',
      'inline-code',
      'link',
      'table',
      '|',
      'undo',
      'redo',
      '|',
      'preview',
      'fullscreen',
    ],
    cache: {
      enable: false,
    },
  })
}

// 加载问题详情
const loadQuestion = async () => {
  loading.value = true
  try {
    const questionId = route.params.id
    const response = await qaApi.getQuestionDetail(questionId)
    
    if (isSuccess(response)) {
      question.value = getData(response)
      answers.value = question.value.answers || []
      
      // 初始化编辑器
      if (authStore.isAuthenticated) {
        setTimeout(() => {
          initEditor()
        }, 100)
      }
    }
  } catch (error) {
    console.error('加载问题详情失败:', error)
    ElMessage.error('加载问题详情失败')
  } finally {
    loading.value = false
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

// 处理提交回答
const handleSubmitAnswer = async () => {
  if (!editor.value) return

  const content = editor.value.getValue()
  if (!content.trim()) {
    ElMessage.warning('请输入回答内容')
    return
  }

  submitting.value = true
  try {
    if (editingAnswer.value) {
      // 更新回答
      await qaApi.updateAnswer(editingAnswer.value.id, {
        content_markdown: content,
      })
      ElMessage.success('更新成功')
    } else {
      // 创建回答
      await qaApi.createAnswer(question.value.id, {
        content_markdown: content,
      })
      ElMessage.success('回答成功')
    }

    // 重新加载问题
    await loadQuestion()
    
    // 清空编辑器
    editor.value.setValue('')
    editingAnswer.value = null
  } catch (error) {
    console.error('提交回答失败:', error)
    ElMessage.error('提交失败')
  } finally {
    submitting.value = false
  }
}

// 处理采纳答案
const handleAcceptAnswer = async (answerId) => {
  try {
    await ElMessageBox.confirm('确定要采纳这个答案吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'info',
    })

    await qaApi.acceptAnswer(answerId)
    ElMessage.success('采纳成功')
    await loadQuestion()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('采纳答案失败:', error)
      ElMessage.error('采纳失败')
    }
  }
}

// 处理编辑回答
const handleEditAnswer = (answer) => {
  editingAnswer.value = answer
  if (editor.value) {
    editor.value.setValue(answer.content_markdown || '')
  }
  // 滚动到编辑器
  editorContainer.value?.scrollIntoView({ behavior: 'smooth' })
}

// 处理取消编辑
const handleCancelEdit = () => {
  editingAnswer.value = null
  if (editor.value) {
    editor.value.setValue('')
  }
}

// 处理删除回答
const handleDeleteAnswer = async (answerId) => {
  try {
    await ElMessageBox.confirm('确定要删除这个回答吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })

    await qaApi.deleteAnswer(answerId)
    ElMessage.success('删除成功')
    await loadQuestion()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除回答失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

// 处理答案评论添加
const handleAnswerCommentAdded = (answer) => {
  if (answer.comment_count !== undefined) {
    answer.comment_count += 1
  } else {
    answer.comment_count = 1
  }
}

// 处理答案评论删除
const handleAnswerCommentDeleted = (answer) => {
  if (answer.comment_count !== undefined && answer.comment_count > 0) {
    answer.comment_count -= 1
  }
}

// 初始化
onMounted(() => {
  loadQuestion()
})

// 清理
onUnmounted(() => {
  if (editor.value) {
    editor.value.destroy()
    editor.value = null
  }
})
</script>

<style scoped>
/* Prose样式 */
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
  font-family: 'Noto Serif TC', serif;
  font-weight: 600;
  margin-top: 1.5em;
  margin-bottom: 0.5em;
}

.prose :deep(p) {
  margin-bottom: 1em;
}

.prose :deep(a) {
  color: #3b82f6;
  text-decoration: none;
}

.prose :deep(a:hover) {
  text-decoration: underline;
}

.prose :deep(code) {
  background-color: #f1f5f9;
  padding: 0.2em 0.4em;
  border-radius: 0.25rem;
  font-size: 0.875em;
}

.prose :deep(pre) {
  background-color: #1e293b;
  color: #f8fafc;
  padding: 1em;
  border-radius: 0.5rem;
  overflow-x: auto;
}

.prose :deep(blockquote) {
  border-left: 4px solid #3b82f6;
  padding-left: 1em;
  color: #64748b;
  font-style: italic;
}

.prose :deep(ul),
.prose :deep(ol) {
  padding-left: 1.5em;
  margin-bottom: 1em;
}

.prose :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 0.5rem;
}
</style>
