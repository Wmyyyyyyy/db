<template>
  <div class="dynamic-comment-list">
    <!-- 评论标题 -->
    <h2 class="text-2xl font-semibold font-serif text-foreground mb-6">
      {{ comments.length }} 条评论
    </h2>

    <!-- 评论输入框 -->
    <div v-if="authStore.isAuthenticated" class="mb-8">
      <el-input
        v-model="commentContent"
        type="textarea"
        :rows="4"
        placeholder="写下你的评论..."
        maxlength="500"
        show-word-limit
        class="mb-3"
      />
      <div class="flex justify-end">
        <el-button
          type="primary"
          :loading="commenting"
          :disabled="!commentContent.trim()"
          @click="handleComment"
        >
          发表评论
        </el-button>
      </div>
    </div>

    <!-- 未登录提示 -->
    <div v-else class="bg-muted rounded-lg p-6 text-center mb-8">
      <p class="text-muted-foreground mb-3">登录后即可发表评论</p>
      <el-button type="primary" @click="router.push('/login')">登录</el-button>
    </div>

    <!-- 加载状态 -->
    <div v-if="loadingComments" class="flex justify-center py-10">
      <el-icon class="is-loading text-2xl text-primary">
        <Loading />
      </el-icon>
    </div>

    <!-- 评论列表 -->
    <div v-else-if="comments.length > 0" class="space-y-4">
      <div
        v-for="comment in comments"
        :key="comment.id"
        class="bg-muted rounded-lg p-4 transition-all duration-300 ease-in-out hover:bg-accent"
      >
        <div class="flex gap-4">
          <UserAvatar :user="comment.user" size="md" />
          <div class="flex-1">
            <div class="flex items-center justify-between mb-2">
              <div class="flex items-center gap-3">
                <span class="font-medium text-foreground">
                  {{ comment.user.nickname || comment.user.username }}
                </span>
                <span class="text-sm text-muted-foreground">
                  {{ formatDate(comment.created_at) }}
                </span>
              </div>
              <div class="flex items-center gap-2">
                <el-button
                  v-if="isCommentAuthor(comment)"
                  type="danger"
                  plain
                  size="small"
                  @click="handleDeleteComment(comment.id)"
                >
                  删除
                </el-button>
                
                <!-- 举报按钮 -->
                <ReportButton
                  content-type="comment"
                  :content-id="comment.id"
                  :author-id="comment.user?.id"
                />
              </div>
            </div>
            <div class="text-foreground leading-relaxed whitespace-pre-wrap">
              {{ comment.content }}
            </div>
          </div>
        </div>
      </div>

      <!-- 加载更多 -->
      <div v-if="hasMoreComments" class="text-center mt-6">
        <el-button @click="loadMoreComments" :loading="loadingMoreComments">
          加载更多评论
        </el-button>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="text-center py-10">
      <el-empty description="暂无评论，快来发表第一条评论吧！" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Loading } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import UserAvatar from '@/components/common/UserAvatar.vue'
import ReportButton from '@/components/common/ReportButton.vue'
import { getDynamicComments, commentDynamic, deleteComment } from '@/api/dynamic'
import { isSuccess, getData } from '@/utils/response'

// Props
const props = defineProps({
  dynamicId: {
    type: Number,
    required: true,
  },
})

// Emits
const emit = defineEmits(['comment-added', 'comment-deleted'])

const router = useRouter()
const authStore = useAuthStore()

// 状态
const comments = ref([])
const loadingComments = ref(false)
const loadingMoreComments = ref(false)
const commenting = ref(false)
const commentContent = ref('')
const commentPage = ref(1)
const commentPageSize = ref(20)
const totalComments = ref(0)

// 计算属性
const hasMoreComments = computed(() => {
  return comments.value.length < totalComments.value
})

const isCommentAuthor = (comment) => {
  return authStore.user && comment && authStore.user.id === comment.user?.id
}

// 加载评论
const loadComments = async () => {
  loadingComments.value = true
  try {
    const response = await getDynamicComments(props.dynamicId, {
      page: commentPage.value,
      page_size: commentPageSize.value
    })
    if (isSuccess(response)) {
      const data = getData(response)
      comments.value = data.items || []
      totalComments.value = data.total || 0
    }
  } catch (error) {
    console.error('加载评论失败:', error)
  } finally {
    loadingComments.value = false
  }
}

// 加载更多评论
const loadMoreComments = async () => {
  loadingMoreComments.value = true
  commentPage.value++
  try {
    const response = await getDynamicComments(props.dynamicId, {
      page: commentPage.value,
      page_size: commentPageSize.value
    })
    if (isSuccess(response)) {
      const data = getData(response)
      comments.value.push(...(data.items || []))
    }
  } catch (error) {
    console.error('加载更多评论失败:', error)
  } finally {
    loadingMoreComments.value = false
  }
}

// 发表评论
const handleComment = async () => {
  if (!commentContent.value.trim()) {
    ElMessage.warning('请输入评论内容')
    return
  }
  
  commenting.value = true
  try {
    const response = await commentDynamic(props.dynamicId, {
      content: commentContent.value
    })
    if (isSuccess(response)) {
      ElMessage.success('评论成功')
      commentContent.value = ''
      // 重新加载评论
      commentPage.value = 1
      await loadComments()
      emit('comment-added')
    }
  } catch (error) {
    console.error('评论失败:', error)
    ElMessage.error('评论失败')
  } finally {
    commenting.value = false
  }
}

// 删除评论
const handleDeleteComment = async (commentId) => {
  try {
    await ElMessageBox.confirm('确定要删除这条评论吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    const response = await deleteComment(commentId)
    if (isSuccess(response)) {
      ElMessage.success('删除成功')
      comments.value = comments.value.filter(c => c.id !== commentId)
      totalComments.value--
      emit('comment-deleted')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除评论失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  const now = new Date()
  const diff = now - date
  
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`
  
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// 初始化
onMounted(() => {
  loadComments()
})
</script>

<style scoped>
/* 组件样式已通过 Tailwind 类名实现 */
</style>
