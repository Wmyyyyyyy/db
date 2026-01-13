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
            custom-class="text-slate-800"
          />
          <span class="text-xs text-slate-400">{{ formatDate(comment.created_at) }}</span>
        </div>

        <!-- 评论内容 -->
        <div class="text-base text-slate-700 leading-relaxed mb-2">
          {{ comment.content }}
        </div>

        <!-- 操作按钮 -->
        <div class="flex items-center gap-4 text-sm">
          <button
            class="text-slate-500 hover:text-blue-500 transition-colors"
            @click="handleReply"
          >
            <el-icon class="mr-1"><ChatDotRound /></el-icon>
            回复
          </button>

          <button
            v-if="canDelete"
            class="text-slate-500 hover:text-red-500 transition-colors"
            @click="handleDelete"
          >
            <el-icon class="mr-1"><Delete /></el-icon>
            删除
          </button>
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
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { ChatDotRound, Delete } from '@element-plus/icons-vue'
import UserAvatar from '@/components/common/UserAvatar.vue'
import UserName from '@/components/common/UserName.vue'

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
const emit = defineEmits(['reply', 'delete'])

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
</style>
