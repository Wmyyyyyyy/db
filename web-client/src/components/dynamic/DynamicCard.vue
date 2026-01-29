<template>
  <div class="dynamic-card">
    <!-- 用户信息 -->
    <div class="user-info">
      <UserAvatar 
        :user="dynamic.user"
        :size="'md'"
        :clickable="true"
        @click="goToUserProfile()"
      />
      <div class="user-details">
        <div class="username" @click="goToUserProfile()">{{ dynamic.user.nickname || dynamic.user.username }}</div>
        <div class="time">{{ formatTime(dynamic.created_at) }}</div>
      </div>
      <el-dropdown v-if="isOwner" class="more-actions" trigger="click">
        <el-icon class="more-icon"><MoreFilled /></el-icon>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item @click="handleDelete">删除</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
      <el-dropdown v-else class="more-actions" trigger="click">
        <el-icon class="more-icon"><MoreFilled /></el-icon>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item @click="handleReport">举报</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>

    <!-- 举报对话框 -->
    <ReportDialog

      v-model:visible="showReportDialog"
      content-type="dynamic"
      :content-id="dynamic.id"
      @success="handleReportSuccess"
    />

    <!-- 动态内容 -->
    <div class="dynamic-content" @click="goToDetail">
      <!-- 状态动态 -->
      <template v-if="dynamic.type === 'status'">
        <p class="text-content">{{ dynamic.content }}</p>
        <div v-if="dynamicImages.length > 0" class="image-grid" :class="`grid-${dynamicImages.length}`" @click.stop>
          <OptimizedImage
            v-for="(img, index) in dynamicImages"
            :key="index"
            :src="img"
            sizes="(max-width: 768px) 100vw, 300px"
            :lazy-load="true"
            :alt="`动态图片${index + 1}`"
            class="grid-image"
            @click="handleImagePreview(index)"
          />
        </div>
      </template>

      <!-- 博客动态 -->
      <template v-else-if="dynamic.type === 'blog' && dynamic.content_object_data">
        <div class="action-text">发布了博客</div>
        <div class="content-card" @click="goToBlog(dynamic.content_object_data.id)">
          <div class="card-title">{{ dynamic.content_object_data.title }}</div>
          <div class="card-summary">{{ dynamic.content_object_data.summary }}</div>
          <OptimizedImage
            v-if="dynamic.content_object_data.cover_image"
            :src="dynamic.content_object_data.cover_image"
            sizes="(max-width: 768px) 100vw, 500px"
            :lazy-load="true"
            :alt="dynamic.content_object_data.title"
            class="card-cover"
          />
        </div>
      </template>

      <!-- 问题动态 -->
      <template v-else-if="dynamic.type === 'question' && dynamic.content_object_data">
        <div class="action-text">提出了问题</div>
        <div class="content-card" @click="goToQuestion(dynamic.content_object_data.id)">
          <div class="card-title">{{ dynamic.content_object_data.title }}</div>
          <div class="card-summary">{{ dynamic.content_object_data.content }}</div>
        </div>
      </template>

      <!-- 回答动态 -->
      <template v-else-if="dynamic.type === 'answer' && dynamic.content_object_data">
        <div class="action-text">
          回答了问题
          <span class="highlight-text">《{{ dynamic.content_object_data.question_title }}》</span>
        </div>
        <div class="content-card" @click="goToQuestion(dynamic.content_object_data.question_id)">
          <div class="card-summary">{{ dynamic.content_object_data.content_html || dynamic.content_object_data.content_markdown }}</div>
        </div>
      </template>

      <!-- 关注动态 -->
      <template v-else-if="dynamic.type === 'follow' && dynamic.content_object_data">
        <div class="action-text">
          关注了
          <span class="highlight-user" @click.stop="goToUserProfile(dynamic.content_object_data.id)">
            {{ dynamic.content_object_data.nickname || dynamic.content_object_data.username }}
          </span>
        </div>
      </template>
    </div>

    <!-- 互动区域 -->
    <div class="actions">
      <div class="action-item" @click="handleLike">
        <el-icon :class="{ liked: dynamic.is_liked }">
          <StarFilled v-if="dynamic.is_liked" />
          <Star v-else />
        </el-icon>
        <span>{{ dynamic.like_count || 0 }}</span>
      </div>
      <div class="action-item" @click="showCommentDialog = true">
        <el-icon><ChatDotRound /></el-icon>
        <span>{{ dynamic.comment_count || 0 }}</span>
      </div>
      <div class="action-item">
        <el-icon><Share /></el-icon>
        <span>分享</span>
      </div>
    </div>

    <!-- 评论预览 -->
    <div v-if="dynamic.comments && dynamic.comments.length > 0" class="comments-preview">
      <div v-for="comment in dynamic.comments.slice(0, 3)" :key="comment.id" class="comment-item">
        <span class="comment-user">{{ comment.user.nickname || comment.user.username }}:</span>
        <span class="comment-content">{{ comment.content }}</span>
      </div>
      <div v-if="dynamic.comment_count > 3" class="view-more" @click="showCommentDialog = true">
        查看全部{{ dynamic.comment_count }}条评论
      </div>
    </div>

    <!-- 评论对话框 -->
    <el-dialog v-model="showCommentDialog" title="评论" width="600px">
      <div class="comment-input">
        <el-input
          v-model="commentContent"
          type="textarea"
          :rows="3"
          placeholder="写下你的评论..."
          maxlength="500"
          show-word-limit
        />
        <el-button type="primary" @click="handleComment" :loading="commenting">发表</el-button>
      </div>
      <div class="comment-list">
        <div v-for="comment in allComments" :key="comment.id" class="comment-item-full">
          <UserAvatar 
            :user="comment.user"
            :size="'sm'"
            :clickable="true"
            @click="goToUserProfile(comment.user?.id)"
          />
          <div class="comment-content-full">
            <div class="comment-user-full">{{ comment.user.nickname || comment.user.username }}</div>
            <div class="comment-text">{{ comment.content }}</div>
            <div class="comment-time">{{ formatTime(comment.created_at) }}</div>
          </div>
        </div>
      </div>
    </el-dialog>

    <!-- 图片预览 -->
    <el-image-viewer
      v-if="showImageViewer"
      :url-list="dynamicImages"
      :initial-index="imageViewerIndex"
      @close="closeImageViewer"
    />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ElMessage, ElMessageBox, ElImageViewer } from 'element-plus'
import { Star, StarFilled, ChatDotRound, Share, MoreFilled } from '@element-plus/icons-vue'
import { likeDynamic, commentDynamic, deleteDynamic, getDynamicComments } from '@/api/dynamic'
import { isSuccess, getData } from '@/utils/response'
import { getImageUrl } from '@/utils/image'
import ReportDialog from '@/components/common/ReportDialog.vue'
import UserAvatar from '@/components/common/UserAvatar.vue'
import OptimizedImage from '@/components/common/OptimizedImage.vue'

const props = defineProps({
  dynamic: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['refresh', 'delete'])

const router = useRouter()
const authStore = useAuthStore()

const showCommentDialog = ref(false)
const showReportDialog = ref(false)
const commentContent = ref('')
const commenting = ref(false)
const allComments = ref([])
const showImageViewer = ref(false)
const imageViewerIndex = ref(0)

const isOwner = computed(() => {
  return authStore.user && authStore.user.id === props.dynamic.user.id
})

// 处理图片URL，将相对路径转换为完整URL
const getFullImageUrl = (imageUrl) => {
  return getImageUrl(imageUrl)
}

// 处理动态图片列表
const dynamicImages = computed(() => {
  if (!props.dynamic.images || !Array.isArray(props.dynamic.images)) {
    return []
  }
  return props.dynamic.images.map(img => getFullImageUrl(img))
})

const formatTime = (time) => {
  const date = new Date(time)
  const now = new Date()
  const diff = now - date
  
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`
  
  return date.toLocaleDateString()
}

const goToUserProfile = (userId) => {
  // 如果传入了userId，使用传入的；否则使用dynamic.user.id
  const id = userId || props.dynamic.user?.id
  
  // 确保ID存在且有效
  if (!id || isNaN(id)) {
    console.error('Invalid user ID:', id)
    ElMessage.error('用户信息无效')
    return
  }
  
  router.push(`/user/${id}`)
}

const goToBlog = (blogId) => {
  router.push(`/blog/${blogId}`)
}

const goToQuestion = (questionId) => {
  router.push(`/question/${questionId}`)
}

const goToDetail = () => {
  router.push(`/dynamics/${props.dynamic.id}`)
}

const handleLike = async () => {
  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    return
  }

  try {
    const response = await likeDynamic(props.dynamic.id)
    if (isSuccess(response)) {
      const data = getData(response)
      props.dynamic.is_liked = data.liked
      props.dynamic.like_count = data.like_count
    }
  } catch (error) {
    console.error('点赞失败:', error)
    ElMessage.error('操作失败')
  }
}

const handleComment = async () => {
  if (!commentContent.value.trim()) {
    ElMessage.warning('请输入评论内容')
    return
  }

  commenting.value = true
  try {
    const response = await commentDynamic(props.dynamic.id, {
      content: commentContent.value
    })
    if (isSuccess(response)) {
      ElMessage.success('评论成功')
      commentContent.value = ''
      props.dynamic.comment_count++
      loadComments()
    }
  } finally {
    commenting.value = false
  }
}

const loadComments = async () => {
  const response = await getDynamicComments(props.dynamic.id)
  if (isSuccess(response)) {
    const data = getData(response)
    allComments.value = data.items || []
  }
}

const handleDelete = async () => {
  try {
    await ElMessageBox.confirm('确定要删除这条动态吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const response = await deleteDynamic(props.dynamic.id)
    if (isSuccess(response)) {
      ElMessage.success('删除成功')
      emit('delete', props.dynamic.id)
    }
  } catch (error) {
    // 用户取消
  }
}

// 处理举报
const handleReport = () => {
  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    return
  }
  showReportDialog.value = true
}

// 举报成功回调
const handleReportSuccess = () => {
  ElMessage.success('举报提交成功')
}

// 监听对话框打开，加载评论
const handleDialogOpen = () => {
  if (showCommentDialog.value) {
    loadComments()
  }
}

// 处理图片预览
const handleImagePreview = (index) => {
  imageViewerIndex.value = index
  showImageViewer.value = true
}

// 关闭图片预览
const closeImageViewer = () => {
  showImageViewer.value = false
}
</script>

<style scoped lang="scss">
.dynamic-card {
  background: var(--color-card);
  border-radius: var(--radius-xl);
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 1px 3px rgba(90, 125, 110, 0.1);
  transition: box-shadow 0.3s ease-in-out;

  &:hover {
    box-shadow: 0 4px 12px rgba(90, 125, 110, 0.15);
  }

  .user-info {
    display: flex;
    align-items: center;
    margin-bottom: 16px;
    position: relative;

    .user-details {
      margin-left: 12px;
      flex: 1;

      .username {
        font-weight: 500;
        color: var(--color-foreground);
        cursor: pointer;
        
        &:hover {
          color: var(--color-primary);
        }
      }

      .time {
        font-size: 12px;
        color: var(--color-muted-foreground);
        margin-top: 4px;
      }
    }

    .more-actions {
      cursor: pointer;
      
      .more-icon {
        color: var(--color-muted-foreground);
        font-size: 20px;
        
        &:hover {
          color: var(--color-foreground);
        }
      }
    }
  }

  .dynamic-content {
    cursor: pointer;
    
    .text-content {
      line-height: 1.8;
      color: var(--color-foreground);
      margin-bottom: 12px;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .image-grid {
      display: grid;
      gap: 8px;
      margin-top: 12px;

      &.grid-1 {
        grid-template-columns: 1fr;
        max-width: 400px;
        
        .grid-image {
          width: 100%;
          height: auto;
          max-height: 400px;
          aspect-ratio: auto;
        }
      }

      &.grid-2 {
        grid-template-columns: repeat(2, 1fr);
        max-width: 500px;
      }

      &.grid-3 {
        grid-template-columns: repeat(3, 1fr);
        max-width: 500px;
      }

      &.grid-4 {
        grid-template-columns: repeat(2, 1fr);
        max-width: 500px;
      }

      &.grid-5, &.grid-6 {
        grid-template-columns: repeat(3, 1fr);
        max-width: 500px;
      }

      &.grid-7, &.grid-8, &.grid-9 {
        grid-template-columns: repeat(3, 1fr);
        max-width: 500px;
      }

      .grid-image {
        width: 100%;
        aspect-ratio: 1;
        border-radius: var(--radius-md);
        cursor: pointer;
        overflow: hidden;
        object-fit: cover;
      }
    }

    .action-text {
      color: var(--color-muted-foreground);
      margin-bottom: 12px;
      
      .highlight-user {
        color: var(--color-primary);
        cursor: pointer;
        font-weight: 500;
        
        &:hover {
          text-decoration: underline;
        }
      }

      .highlight-text {
        color: var(--color-foreground);
        font-weight: 500;
      }
    }

    .content-card {
      background: var(--color-muted);
      border-radius: var(--radius-md);
      padding: 16px;
      cursor: pointer;
      transition: background 0.3s ease-in-out;

      &:hover {
        background: var(--color-accent);
      }

      .card-title {
        font-size: 16px;
        font-weight: 500;
        color: var(--color-foreground);
        margin-bottom: 8px;
      }

      .card-summary {
        font-size: 14px;
        color: var(--color-muted-foreground);
        line-height: 1.6;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .card-cover {
        width: 100%;
        height: 200px;
        border-radius: var(--radius-md);
        margin-top: 12px;
        object-fit: cover;
      }
    }
  }

  .actions {
    display: flex;
    gap: 24px;
    padding-top: 16px;
    border-top: 1px solid var(--color-border);

    .action-item {
      display: flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      color: var(--color-muted-foreground);
      transition: color 0.3s ease-in-out;
      user-select: none;

      &:hover {
        color: var(--color-primary);
      }

      .el-icon {
        font-size: 18px;
      }

      .liked {
        color: var(--color-destructive);
      }

      span {
        font-size: 14px;
      }
    }
  }

  .comments-preview {
    margin-top: 16px;
    padding-top: 16px;
    border-top: 1px solid var(--color-border);

    .comment-item {
      margin-bottom: 8px;
      font-size: 14px;
      line-height: 1.6;

      .comment-user {
        color: var(--color-primary);
        font-weight: 500;
        margin-right: 4px;
      }

      .comment-content {
        color: var(--color-muted-foreground);
      }
    }

    .view-more {
      color: var(--color-primary);
      font-size: 14px;
      cursor: pointer;
      margin-top: 8px;

      &:hover {
        text-decoration: underline;
      }
    }
  }
}

.comment-input {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 24px;

  .el-button {
    align-self: flex-end;
  }
}

.comment-list {
  max-height: 400px;
  overflow-y: auto;

  .comment-item-full {
    display: flex;
    gap: 12px;
    margin-bottom: 16px;

    .comment-content-full {
      flex: 1;

      .comment-user-full {
        font-weight: 500;
        color: var(--color-foreground);
        margin-bottom: 4px;
      }

      .comment-text {
        color: var(--color-muted-foreground);
        line-height: 1.6;
        margin-bottom: 4px;
      }

      .comment-time {
        font-size: 12px;
        color: var(--color-muted-foreground);
      }
    }
  }
}
</style>
