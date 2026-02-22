<template>
  <div class="comment-list">
    <!-- 评论标题 -->
    <div v-if="showTitle" class="flex items-center justify-between mb-6">
      <h3 class="text-xl font-semibold font-serif text-foreground">
        评论 <span class="text-muted-foreground text-base">({{ total }})</span>
      </h3>
    </div>

    <!-- 紧凑模式标题 -->
    <div v-else-if="!showTitle && !compact" class="flex items-center justify-between mb-4">
      <h4 class="text-base font-medium text-card-foreground">评论 ({{ total }})</h4>
    </div>

    <!-- 评论输入框 -->
    <div v-if="isAuthenticated" :class="compact ? 'mb-4' : 'mb-8'">
      <el-input
        v-model="commentContent"
        type="textarea"
        :rows="compact ? 3 : 4"
        placeholder="写下你的评论..."
        maxlength="500"
        show-word-limit
        :class="compact ? 'mb-2' : 'mb-3'"
      />
      <div class="flex justify-end">
        <el-button
          type="primary"
          :size="compact ? 'small' : 'default'"
          :loading="submitting"
          :disabled="!commentContent.trim()"
          @click="handleSubmit"
        >
          发表评论
        </el-button>
      </div>
    </div>

    <!-- 未登录提示 -->
    <div v-else :class="['bg-muted rounded-lg text-center', compact ? 'p-4 mb-4' : 'p-6 mb-8']">
      <p class="text-muted-foreground mb-3">登录后即可发表评论</p>
      <el-button type="primary" :size="compact ? 'small' : 'default'" @click="goToLogin"
        >登录</el-button
      >
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="flex justify-center py-10">
      <el-icon class="is-loading text-2xl text-primary">
        <Loading />
      </el-icon>
    </div>

    <!-- 评论列表 -->
    <div v-else-if="comments.length > 0" class="space-y-4">
      <CommentItem
        v-for="comment in comments"
        :key="comment.id"
        :comment="comment"
        :current-user-id="currentUserId"
        :depth="0"
        @reply="handleReply"
        @delete="handleDeleteComment"
        @like="handleLikeComment"
        @report="handleReportComment"
      />

      <!-- 分页 -->
      <div v-if="total > pageSize" class="flex justify-center mt-6">
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next"
          @current-change="handlePageChange"
        />
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="text-center py-10">
      <el-empty description="暂无评论，快来发表第一条评论吧！" />
    </div>

    <!-- 回复对话框 -->
    <el-dialog v-model="replyDialogVisible" title="回复评论" width="500px">
      <div v-if="replyToComment" class="mb-4 p-3 bg-muted rounded">
        <div class="text-sm text-muted-foreground mb-1">
          回复 @{{ replyToComment.author?.username }}
        </div>
        <div class="text-card-foreground">{{ replyToComment.content }}</div>
      </div>
      <el-input
        v-model="replyContent"
        type="textarea"
        :rows="4"
        placeholder="写下你的回复..."
        maxlength="500"
        show-word-limit
      />
      <template #footer>
        <el-button @click="replyDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="submitting"
          :disabled="!replyContent.trim()"
          @click="handleSubmitReply"
        >
          发表回复
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
  import { ref, computed, onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { Loading } from '@element-plus/icons-vue'
  import { useAuthStore } from '@/stores/auth'
  import CommentItem from './CommentItem.vue'
  import { commentApi } from '@/api/comment'
  import { isSuccess, getPaginatedData } from '@/utils/response'

  // Props
  const props = defineProps({
    contentType: {
      type: String,
      required: true,
      validator: value => ['blog'].includes(value),
    },
    contentId: {
      type: Number,
      required: true,
    },
    showTitle: {
      type: Boolean,
      default: true,
    },
    compact: {
      type: Boolean,
      default: false,
    },
  })

  // Emits
  const emit = defineEmits(['comment-added', 'comment-deleted'])

  const router = useRouter()
  const authStore = useAuthStore()

  // 状态
  const comments = ref([])
  const loading = ref(false)
  const total = ref(0)
  const currentPage = ref(1)
  const pageSize = ref(20)

  // 评论相关
  const commentContent = ref('')
  const submitting = ref(false)

  // 回复相关
  const replyDialogVisible = ref(false)
  const replyToComment = ref(null)
  const replyContent = ref('')

  // 计算属性
  const isAuthenticated = computed(() => authStore.isAuthenticated)
  const currentUserId = computed(() => authStore.user?.id)

  // 加载评论列表
  const loadComments = async () => {
    loading.value = true
    try {
      const response = await commentApi.getComments({
        content_type: props.contentType,
        content_id: props.contentId,
        page: currentPage.value,
        page_size: pageSize.value,
      })

      if (isSuccess(response)) {
        const { items, total: totalCount } = getPaginatedData(response)
        comments.value = items
        total.value = totalCount
      }
    } catch (error) {
      console.error('加载评论失败:', error)
      ElMessage.error('加载评论失败')
    } finally {
      loading.value = false
    }
  }

  // 提交评论
  const handleSubmit = async () => {
    if (!commentContent.value.trim()) {
      return
    }

    submitting.value = true
    try {
      await commentApi.createComment({
        content_type: props.contentType,
        content_id: props.contentId,
        content: commentContent.value.trim(),
      })

      ElMessage.success('评论发表成功')
      commentContent.value = ''
      currentPage.value = 1
      await loadComments()
      emit('comment-added')
    } catch (error) {
      console.error('发表评论失败:', error)
      ElMessage.error(error.response?.data?.message || '发表评论失败')
    } finally {
      submitting.value = false
    }
  }

  // 处理回复
  const handleReply = comment => {
    replyToComment.value = comment
    replyContent.value = ''
    replyDialogVisible.value = true
  }

  // 提交回复
  const handleSubmitReply = async () => {
    if (!replyContent.value.trim()) {
      return
    }

    submitting.value = true
    try {
      // 找到顶级评论ID（root_id）
      // 如果回复的评论有parent_id，说明它是子评论，需要找到它的根评论
      const rootCommentId = replyToComment.value.parent_id || replyToComment.value.id

      await commentApi.createComment({
        content_type: props.contentType,
        content_id: props.contentId,
        parent_id: rootCommentId, // 总是回复到顶级评论
        reply_to_id: replyToComment.value.id, // 记录实际回复的评论ID
        content: replyContent.value.trim(),
      })

      ElMessage.success('回复发表成功')
      replyDialogVisible.value = false
      replyContent.value = ''
      replyToComment.value = null
      await loadComments()
      emit('comment-added')
    } catch (error) {
      console.error('发表回复失败:', error)
      ElMessage.error(error.response?.data?.message || '发表回复失败')
    } finally {
      submitting.value = false
    }
  }

  // 删除评论
  const handleDeleteComment = async comment => {
    try {
      await ElMessageBox.confirm('确定要删除这条评论吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      await commentApi.deleteComment(comment.id)
      ElMessage.success('评论已删除')
      await loadComments()
      emit('comment-deleted')
    } catch (error) {
      if (error !== 'cancel') {
        console.error('删除评论失败:', error)
        ElMessage.error('删除评论失败')
      }
    }
  }

  // 处理点赞评论
  const handleLikeComment = ({ commentId, liked, likeCount }) => {
    // 更新评论列表中的点赞状态
    const updateComment = commentsList => {
      for (const comment of commentsList) {
        if (comment.id === commentId) {
          comment.is_liked = liked
          comment.like_count = likeCount
          return true
        }
        if (comment.replies && comment.replies.length > 0) {
          if (updateComment(comment.replies)) {
            return true
          }
        }
      }
      return false
    }
    updateComment(comments.value)
  }

  // 处理举报评论
  const handleReportComment = async () => {
    try {
      await ElMessageBox.prompt('请输入举报原因', '举报评论', {
        confirmButtonText: '提交',
        cancelButtonText: '取消',
        inputPattern: /.+/,
        inputErrorMessage: '请输入举报原因',
      })

      // TODO: 调用举报API
      ElMessage.success('举报已提交，我们会尽快处理')
    } catch (error) {
      if (error !== 'cancel') {
        console.error('举报失败:', error)
      }
    }
  }

  // 处理分页变化
  const handlePageChange = () => {
    loadComments()
  }

  // 跳转到登录页
  const goToLogin = () => {
    router.push('/login')
  }

  // 预添加评论（用于实时更新）
  const prependComment = comment => {
    if (!comment) return

    const exists = comments.value.some(c => c.id === comment.id)
    if (exists) return

    comments.value.unshift(comment)
    total.value += 1
  }

  // 暴露方法给父组件
  defineExpose({
    prependComment,
  })

  // 初始化
  onMounted(() => {
    loadComments()
  })
</script>
