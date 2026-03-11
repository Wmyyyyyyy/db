<template>
  <div class="notification-list">
    <!-- 空状态 -->
    <el-empty v-if="notifications.length === 0" description="暂无通知" />

    <!-- 通知列表 -->
    <div v-else class="notification-items">
      <notification-item
        v-for="notification in notifications"
        :key="notification.id"
        :notification="notification"
        @mark-read="handleMarkRead"
        @delete="handleDelete"
      />
    </div>
  </div>
</template>

<script setup>
  import { defineProps, defineEmits } from 'vue'
  import NotificationItem from './NotificationItem.vue'

  // Props
  // eslint-disable-next-line no-unused-vars
  const props = defineProps({
    notifications: {
      type: Array,
      required: true,
      default: () => [],
    },
  })

  // Emits
  const emit = defineEmits(['mark-read', 'delete'])

  // 标记已读
  function handleMarkRead(notificationId) {
    emit('mark-read', notificationId)
  }

  // 删除通知
  function handleDelete(notificationId) {
    emit('delete', notificationId)
  }
</script>

<style scoped>
  .notification-list {
    min-height: 200px;
  }

  .notification-items {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
</style>
