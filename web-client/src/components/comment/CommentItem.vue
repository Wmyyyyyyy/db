<template>
  <div class="comment-item">
    <div class="flex gap-3">
      <!-- 头像 -->
      <UserAvatar 
        :user="comment.author" 
        size="md"
      />

      <!-- 内容 -->
      <div class="flex-1">
        <!-- 作者和时间 -->
        <div class="flex items-center gap-2 mb-2">
          <UserName 
            :user="comment.author" 
            weight="medium"
            custom-class="text-foreground"
          />
          <span class="text-xs text-muted-foreground/70">{{ formatDate(comment.created_at) }}</span>
        </div>

        <!-- 评论内容 -->
        <div class="text-base text-card-foreground leading-relaxed mb-2">
          {{ comment.content }}
        </div>

        <!-- 操作按钮 -->
        <div class="flex items-center gap-4 text-sm">
          <!-- 点赞 -->
          <button
            :class="[
              'like-button flex items-center gap-1 transition-all duration-300',
              comment.is_liked 
                ? 'text-primary font-bold' 
                : 'text-muted-foreground hover:text-primary',
              { 'liked': isLiking }
            ]"
            @click="handleLike"
          >
            <el-icon :size="18">
              <Promotion />
            </el-icon>
            <span class="transition-all duration-200">{{ comment.like_count || 0 }}</span>
          </button>

          <!-- 回复 -->
          <button
            class="flex items-center gap-1 text-muted-foreground hover:text-primary transition-colors duration-300"
            @click="handleReply"
          >
            <el-icon><ChatDotRound /></el-icon>
            <span>回复</span>
          </button>

          <!-- 删除 -->
          <button
            v-if="canDelete"
            class="flex items-center gap-1 text-muted-foreground hover:text-destructive transition-colors duration-300"
            @click="handleDelete"
          >
            <el-icon><Delete /></el-icon>
            <span>删除</span>
          </button>

          <!-- 举报 -->
          <ReportButton
            v-if="comment.id"
            content-type="comment"
            :content-id="comment.id"
            :author-id="comment.author?.id"
            :text="true"
            size="small"
          />
        </div>

        <!-- 回复列表 -->
        <div v-if="comment.replies && comment.replies.length > 0" class="mt-4 space-y-4">
          <CommentItem
            v-for="reply in comment.replies"
            :key="reply.id"
            :comment="reply"
            :current-user-id="currentUserId"
            @reply="handleReply"
            @delete="handleDelete"
            @like="$emit('like', $event)"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ChatDotRound, Delete, Promotion } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'
import UserAvatar from '@/components/common/UserAvatar.vue'
import UserName from '@/components/common/UserName.vue'
import ReportButton from '@/components/common/ReportButton.vue'
import { commentApi } from '@/api/comment'
import { isSuccess, getData } from '@/utils/response'

// Props
const props = defineProps({
  comment: {
    type: Object,
    required: true,
  },
  currentUserId: {
    type: Number,
    default: null,
  },
})

// Emits
const emit = defineEmits(['reply', 'delete', 'like'])

const authStore = useAuthStore()
const router = useRouter()

// 点赞动画状态
const isLiking = ref(false)

// 是否可以删除
const canDelete = computed(() => {
  return props.currentUserId && props.comment.author?.id === props.currentUserId
})

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  const now = new Date()
  const diff = now - date
  
  // 小于1分钟
  if (diff < 60000) {
    return '刚刚'
  }
  // 小于1小时
  if (diff < 3600000) {
    return `${Math.floor(diff / 60000)}分钟前`
  }
  // 小于1天
  if (diff < 86400000) {
    return `${Math.floor(diff / 3600000)}小时前`
  }
  // 小于7天
  if (diff < 604800000) {
    return `${Math.floor(diff / 86400000)}天前`
  }
  
  // 超过7天显示具体日期
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

// 处理点赞
const handleLike = async () => {
  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }

  // 触发动画
  isLiking.value = true
  setTimeout(() => {
    isLiking.value = false
  }, 300)

  try {
    const response = await commentApi.likeComment(props.comment.id)
    if (isSuccess(response)) {
      const data = getData(response)
      
      // 更新评论的点赞状态
      emit('like', {
        commentId: props.comment.id,
        liked: data.is_liked,
        likeCount: data.like_count
      })
      
      ElMessage.success(data.is_liked ? '点赞成功' : '取消点赞')
    }
  } catch (error) {
    console.error('点赞失败:', error)
    ElMessage.error('操作失败')
  }
}

// 处理回复
const handleReply = () => {
  emit('reply', props.comment)
}

// 处理删除
const handleDelete = () => {
  emit('delete', props.comment)
}
</script>

<style scoped>
.comment-item {
  padding: 12px 0;
}

/* 点赞按钮动画 */
.like-button {
  position: relative;
}

.like-button.liked {
  animation: likeScale 0.3s ease-in-out;
}

@keyframes likeScale {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.2);
  }
  100% {
    transform: scale(1);
  }
}

/* 点赞按钮悬停效果 */
.like-button:hover {
  transform: translateY(-1px);
}

.like-button:active {
  transform: translateY(0) scale(0.95);
}

/* 数字淡入淡出效果 */
button span {
  transition: opacity 0.2s ease;
}
</style>
