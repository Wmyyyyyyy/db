<template>
  <div class="comment-item" :class="{ 'is-reply': depth > 0 }" :style="{ paddingLeft: indentSize }">
    <div class="flex gap-3">
      <!-- 头像 -->
      <UserAvatar :user="comment.author" :size="depth > 0 ? 'sm' : 'md'" />

      <!-- 内容 -->
      <div class="flex-1">
        <!-- 作者和时间 -->
        <div class="flex items-center gap-2 mb-2">
          <UserName :user="comment.author" weight="medium" custom-class="text-foreground" />
          <span class="text-xs text-muted-foreground/70">{{ formatDate(comment.created_at) }}</span>
        </div>

        <!-- 评论内容 -->
        <div class="text-base text-card-foreground leading-relaxed mb-2">
          <!-- 如果是回复，显示被回复的用户昵称 -->
          <span v-if="comment.reply_to" class="text-primary mr-1 font-medium">
            @{{ comment.reply_to.nickname || comment.reply_to.username }}
          </span>
          {{ comment.content }}
        </div>

        <!-- 操作按钮 -->
        <div class="flex items-center gap-4 text-sm" role="group" aria-label="评论操作">
          <!-- 点赞 -->
          <button
            :class="[
              'like-button flex items-center gap-1 transition-all duration-300',
              comment.is_liked
                ? 'text-primary font-bold'
                : 'text-muted-foreground hover:text-primary',
              { liked: isLiking },
            ]"
            :aria-label="comment.is_liked ? '取消点赞' : '点赞'"
            :aria-pressed="comment.is_liked"
            :disabled="likePending"
            @click="handleLike"
            @keydown.enter="handleLike"
            @keydown.space.prevent="handleLike"
          >
            <el-icon :size="18" aria-hidden="true">
              <Promotion />
            </el-icon>
            <span class="transition-all duration-200">{{ comment.like_count || 0 }}</span>
          </button>

          <!-- 回复 -->
          <button
            class="flex items-center gap-1 text-muted-foreground hover:text-primary transition-colors duration-300"
            aria-label="回复评论"
            @click="handleReply"
            @keydown.enter="handleReply"
            @keydown.space.prevent="handleReply"
          >
            <el-icon aria-hidden="true"><ChatDotRound /></el-icon>
            <span>回复</span>
          </button>

          <!-- 删除 -->
          <button
            v-if="canDelete"
            class="flex items-center gap-1 text-muted-foreground hover:text-destructive transition-colors duration-300"
            aria-label="删除评论"
            @click="handleDelete"
            @keydown.enter="handleDelete"
            @keydown.space.prevent="handleDelete"
          >
            <el-icon aria-hidden="true"><Delete /></el-icon>
            <span>删除</span>
          </button>

          <!-- 举报 -->
          <button
            v-if="!isOwnComment"
            class="flex items-center gap-1 text-muted-foreground hover:text-destructive transition-colors duration-300"
            aria-label="举报评论"
            @click="handleReport"
            @keydown.enter="handleReport"
            @keydown.space.prevent="handleReport"
          >
            <el-icon aria-hidden="true"><Warning /></el-icon>
            <span>举报</span>
          </button>
        </div>

        <!-- 回复列表 -->
        <div v-if="comment.replies && comment.replies.length > 0" class="mt-4 space-y-2">
          <CommentItem
            v-for="reply in comment.replies"
            :key="reply.id"
            :comment="reply"
            :current-user-id="currentUserId"
            :depth="depth + 1"
            @reply="$emit('reply', $event)"
            @delete="$emit('delete', $event)"
            @like="$emit('like', $event)"
            @report="$emit('report', $event)"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ChatDotRound, Delete, Promotion, Warning } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'
import UserAvatar from '@/components/common/UserAvatar.vue'
import UserName from '@/components/common/UserName.vue'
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
  depth: {
    type: Number,
    default: 0,
  },
})

// Emits
const emit = defineEmits(['reply', 'delete', 'like', 'report'])

const authStore = useAuthStore()
const router = useRouter()

// 点赞动画状态
const isLiking = ref(false)
// 点赞防抖状态
const likePending = ref(false)

// 计算缩进大小（每层16px，最大48px）
const indentSize = computed(() => {
  const indent = Math.min(props.depth, 3) * 16
  return indent > 0 ? `${indent}px` : '0'
})

// 是否是自己的评论
const isOwnComment = computed(() => {
  return props.currentUserId && props.comment.author?.id === props.currentUserId
})

// 是否可以删除
const canDelete = computed(() => {
  return isOwnComment.value
})

// 格式化日期
const formatDate = dateString => {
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

// 处理点赞（带防抖）
const handleLike = async () => {
  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }

  // 防抖：如果正在处理中，忽略新请求
  if (likePending.value) return
  likePending.value = true

  // 触发动画
  isLiking.value = true
  setTimeout(() => {
    isLiking.value = false
  }, 300)

  try {
    const response = await commentApi.likeComment(props.comment.id)
    if (isSuccess(response)) {
      const data = getData(response)

      emit('like', {
        commentId: props.comment.id,
        liked: data.is_liked,
        likeCount: data.like_count,
      })

      ElMessage.success(data.is_liked ? '点赞成功' : '取消点赞')
    }
  } catch (error) {
    console.error('点赞失败:', error)
    ElMessage.error('操作失败')
  } finally {
    // 延迟释放防抖锁，避免快速重复点击
    setTimeout(() => {
      likePending.value = false
    }, 500)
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

// 处理举报
const handleReport = () => {
  emit('report', props.comment)
}
</script>

<style scoped>
  .comment-item {
    padding: 12px 0;
    transition: padding-left 0.2s ease;
  }

  .comment-item.is-reply {
    border-left: 2px solid hsl(var(--border));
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
