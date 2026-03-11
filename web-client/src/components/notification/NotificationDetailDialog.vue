<template>
  <el-dialog
    v-model="visible"
    :title="notificationTitle"
    width="90%"
    :style="{ maxWidth: '480px' }"
    class="notification-detail-dialog"
    @close="handleClose"
  >
    <div class="notification-detail-content">
      <div class="detail-header">
        <div class="detail-sender" v-if="notification?.sender">
          <img
            :src="getAvatarUrl(notification.sender)"
            :alt="notification.sender.username"
            class="sender-avatar"
          />
          <div class="sender-info">
            <span class="sender-name">{{ notification.sender.username }}</span>
            <span class="notification-time">{{ formatTime(notification.created_at) }}</span>
          </div>
        </div>
        <el-tag :type="getTypeTagType(notification?.notification_type)" size="small">
          {{ getTypeLabel(notification?.notification_type) }}
        </el-tag>
      </div>

      <div class="detail-body">
        <h3 class="detail-title">{{ notification?.title }}</h3>
        <p class="detail-text">{{ notification?.content || '暂无详细内容' }}</p>
      </div>

      <div class="detail-footer">
        <el-button @click="handleClose">关闭</el-button>
        <el-button
          v-if="notification?.status === 'unread'"
          type="success"
          plain
          @click="handleMarkRead"
        >
          标记已读
        </el-button>
      </div>
    </div>
  </el-dialog>
</template>

<script setup>
  import { computed } from 'vue'
  import { formatDistanceToNow } from 'date-fns'
  import { zhCN } from 'date-fns/locale'
  import { getImageUrl } from '@/utils/image'

  const props = defineProps({
    modelValue: {
      type: Boolean,
      default: false,
    },
    notification: {
      type: Object,
      default: null,
    },
  })

  const emit = defineEmits(['update:modelValue', 'mark-read'])

  const visible = computed({
    get: () => props.modelValue,
    set: val => emit('update:modelValue', val),
  })

  const notificationTitle = computed(() => {
    const typeLabels = {
      like: '点赞通知',
      comment: '评论通知',
      follow: '关注通知',
      system: '系统通知',
      reply: '回复通知',
      subscribe: '订阅通知',
      audit: '审核通知',
    }
    return typeLabels[props.notification?.notification_type] || '通知详情'
  })

  const getAvatarUrl = user => {
    if (user?.avatar_url) {
      return getImageUrl(user.avatar_url)
    }
    const initial = user?.username?.charAt(0)?.toUpperCase() || 'U'
    return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="#6366f1" width="100" height="100"/><text x="50" y="50" dominant-baseline="central" text-anchor="middle" fill="white" font-size="40" font-family="sans-serif">${initial}</text></svg>`)}`
  }

  const getTypeTagType = type => {
    const typeMap = {
      like: 'danger',
      comment: 'primary',
      follow: 'success',
      system: 'info',
      reply: 'primary',
      subscribe: 'warning',
      audit: 'danger',
    }
    return typeMap[type] || 'info'
  }

  const getTypeLabel = type => {
    const labelMap = {
      like: '点赞',
      comment: '评论',
      follow: '关注',
      system: '系统',
      reply: '回复',
      subscribe: '订阅',
      audit: '审核',
    }
    return labelMap[type] || '通知'
  }

  const formatTime = time => {
    try {
      return formatDistanceToNow(new Date(time), { addSuffix: true, locale: zhCN })
    } catch {
      return time
    }
  }

  const handleClose = () => {
    visible.value = false
  }

  const handleMarkRead = () => {
    emit('mark-read', props.notification)
    handleClose()
  }
</script>

<style scoped>
  .notification-detail-dialog :deep(.el-dialog__body) {
    padding: 0;
  }

  .notification-detail-content {
    padding: 1.5rem;
  }

  .detail-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
    padding-bottom: 1rem;
    border-bottom: 1px solid hsl(var(--border));
  }

  .detail-sender {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .sender-avatar {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    object-fit: cover;
  }

  .sender-info {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .sender-name {
    font-weight: 600;
    color: hsl(var(--foreground));
  }

  .notification-time {
    font-size: 0.75rem;
    color: hsl(var(--muted-foreground));
  }

  .detail-body {
    margin-bottom: 1.5rem;
  }

  .detail-title {
    font-size: 1.125rem;
    font-weight: 600;
    color: hsl(var(--foreground));
    margin-bottom: 0.75rem;
  }

  .detail-text {
    color: hsl(var(--muted-foreground));
    line-height: 1.6;
  }

  .detail-footer {
    display: flex;
    justify-content: flex-end;
    gap: 0.75rem;
    padding-top: 1rem;
    border-top: 1px solid hsl(var(--border));
  }
</style>
