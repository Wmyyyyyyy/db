<template>
  <div class="notification-item" :class="{ unread: notification.status === 'unread' }">
    <!-- 通知图标 -->
    <div class="notification-icon">
      <el-icon :size="24" :color="getNotificationColor(notification.notification_type)">
        <component :is="getNotificationIcon(notification.notification_type)" />
      </el-icon>
    </div>

    <!-- 通知内容 -->
    <div class="notification-content">
      <div class="notification-title">{{ notification.title }}</div>
      <div class="notification-message">{{ notification.content }}</div>
      <div class="notification-meta">
        <span class="notification-time">{{ formatTime(notification.created_at) }}</span>
        <el-tag :type="getTypeTagType(notification.notification_type)" size="small">
          {{ getTypeLabel(notification.notification_type) }}
        </el-tag>
      </div>
    </div>

    <!-- 操作按钮 -->
    <div class="notification-actions">
      <el-button
        v-if="notification.status === 'unread'"
        type="primary"
        size="small"
        text
        @click="handleMarkRead"
      >
        标记已读
      </el-button>
      <el-button type="danger" size="small" text @click="handleDelete"> 删除 </el-button>
    </div>
  </div>
</template>

<script setup>
  import { defineProps, defineEmits } from 'vue'
  import { Bell, ChatDotRound, Star, User, Document, Warning } from '@element-plus/icons-vue'

  // Props
  const props = defineProps({
    notification: {
      type: Object,
      required: true,
    },
  })

  // Emits
  const emit = defineEmits(['mark-read', 'delete'])

  // 标记已读
  function handleMarkRead() {
    emit('mark-read', props.notification.id)
  }

  // 删除
  function handleDelete() {
    emit('delete', props.notification.id)
  }

  // 获取通知图标
  function getNotificationIcon(type) {
    const iconMap = {
      like: Star,
      comment: ChatDotRound,
      follow: User,
      system: Bell,
      reply: ChatDotRound,
      subscribe: Bell,
      audit: Warning,
    }
    return iconMap[type] || Document
  }

  // 获取通知颜色
  function getNotificationColor(type) {
    const colorMap = {
      like: '#f56c6c',
      comment: '#409eff',
      follow: '#67c23a',
      system: '#909399',
      reply: '#409eff',
      subscribe: '#e6a23c',
      audit: '#f56c6c',
    }
    return colorMap[type] || '#909399'
  }

  // 获取类型标签类型
  function getTypeTagType(type) {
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

  // 获取类型标签文本
  function getTypeLabel(type) {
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

  // 格式化时间
  function formatTime(time) {
    if (!time) {
      return ''
    }

    const date = new Date(time)
    const now = new Date()
    const diff = now - date

    // 1分钟内
    if (diff < 60 * 1000) {
      return '刚刚'
    }

    // 1小时内
    if (diff < 60 * 60 * 1000) {
      return `${Math.floor(diff / (60 * 1000))}分钟前`
    }

    // 24小时内
    if (diff < 24 * 60 * 60 * 1000) {
      return `${Math.floor(diff / (60 * 60 * 1000))}小时前`
    }

    // 7天内
    if (diff < 7 * 24 * 60 * 60 * 1000) {
      return `${Math.floor(diff / (24 * 60 * 60 * 1000))}天前`
    }

    // 超过7天，显示具体日期
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }
</script>

<style scoped>
  .notification-item {
    display: flex;
    align-items: flex-start;
    padding: 16px;
    background: #f5f7fa;
    border-radius: 8px;
    transition: all 0.3s ease;
  }

  .notification-item:hover {
    background: #e8edf3;
    transform: translateY(-2px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  .notification-item.unread {
    background: #ecf5ff;
    border-left: 3px solid #409eff;
  }

  .notification-item.unread:hover {
    background: #d9ecff;
  }

  .notification-icon {
    flex-shrink: 0;
    margin-right: 16px;
    margin-top: 4px;
  }

  .notification-content {
    flex: 1;
    min-width: 0;
  }

  .notification-title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 8px;
  }

  .notification-message {
    font-size: 14px;
    color: #606266;
    margin-bottom: 8px;
    line-height: 1.6;
  }

  .notification-meta {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .notification-time {
    font-size: 12px;
    color: #909399;
  }

  .notification-actions {
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-left: 16px;
  }
</style>
