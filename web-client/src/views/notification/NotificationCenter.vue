<template>
  <div class="notification-center min-h-screen bg-background pt-16">
    <div class="container-responsive py-8 md:py-10">
      <div class="flex justify-between items-center mb-8">
        <div>
          <h1 class="text-4xl font-bold font-serif text-foreground mb-2">通知中心</h1>
          <p class="text-lg text-muted-foreground">及时了解最新动态</p>
        </div>
        <div class="flex gap-3" role="toolbar" aria-label="通知操作工具栏">
          <el-button
            v-if="selectedIds.length > 0"
            type="primary"
            @click="handleBatchMarkRead"
            :aria-label="`将选中的${selectedIds.length}条通知标记为已读`"
          >
            标记已读 ({{ selectedIds.length }})
          </el-button>
          <el-button
            v-if="selectedIds.length > 0"
            type="danger"
            plain
            @click="handleBatchDelete"
            :aria-label="`删除选中的${selectedIds.length}条通知`"
          >
            删除 ({{ selectedIds.length }})
          </el-button>
          <el-button
            v-if="notifications.length > 0 && unreadCount > 0"
            @click="handleMarkAllRead"
            aria-label="将所有通知标记为已读"
          >
            全部已读
          </el-button>
          <el-button
            v-if="notifications.length > 0"
            type="danger"
            plain
            @click="handleClearAll"
            aria-label="清空所有通知"
          >
            清空通知
          </el-button>
        </div>
      </div>

      <div
        class="bg-card rounded-xl shadow-sm border border-border p-6 mb-6 transition-shadow duration-300 ease-in-out hover:shadow-lg"
      >
        <div class="flex justify-between items-center mb-4">
          <el-tabs v-model="activeTab" @tab-change="handleTabChange" aria-label="通知类型筛选">
            <el-tab-pane label="全部" name="all" />
            <el-tab-pane name="unread">
              <template #label>
                <span>未读 <el-badge v-if="unreadCount > 0" :value="unreadCount" :max="99" /></span>
              </template>
            </el-tab-pane>
            <el-tab-pane label="点赞" name="like" />
            <el-tab-pane label="评论" name="comment" />
            <el-tab-pane label="关注" name="follow" />
            <el-tab-pane label="系统" name="system" />
          </el-tabs>

          <el-checkbox
            v-if="notifications.length > 0"
            v-model="isAllSelected"
            :indeterminate="isIndeterminate"
            @change="handleSelectAll"
            aria-label="全选所有通知"
          >
            全选
          </el-checkbox>
        </div>
      </div>

      <div
        class="notification-list space-y-3"
        ref="notificationListRef"
        role="list"
        aria-label="通知列表"
        tabindex="0"
        @keydown="handleKeydown"
      >
        <div
          v-if="loading && notifications.length === 0"
          class="bg-card rounded-xl shadow-sm border border-border p-8"
        >
          <el-skeleton :rows="5" animated />
        </div>

        <div
          v-else-if="notifications.length === 0"
          class="bg-card rounded-xl shadow-sm border border-border p-12"
        >
          <el-empty description="暂无通知" />
        </div>

        <template v-else>
          <div
            v-for="(notification, index) in notifications"
            :key="notification.id"
            class="notification-card bg-card rounded-xl shadow-sm border transition-all duration-300 ease-in-out cursor-pointer hover:shadow-lg"
            :class="{
              'border-primary bg-primary/5': notification.status === 'unread',
              'border-border hover:border-primary/30': notification.status === 'read',
              'ring-2 ring-primary': selectedIds.includes(notification.id),
            }"
            role="listitem"
            :tabindex="index === focusedIndex ? 0 : -1"
            :aria-selected="selectedIds.includes(notification.id)"
            :aria-label="`${notification.status === 'unread' ? '未读：' : ''}${notification.title}`"
            @click="handleNotificationClick(notification)"
          >
            <div class="flex items-start gap-4 p-5">
              <div class="notification-checkbox flex-shrink-0" @click.stop>
                <el-checkbox
                  v-model="selectedIds"
                  :label="notification.id"
                  :aria-label="`选择通知：${notification.title}`"
                />
              </div>

              <div class="flex-shrink-0">
                <el-avatar
                  v-if="notification.sender"
                  :src="notification.sender.avatar"
                  :size="48"
                  class="ring-2 ring-border"
                >
                  {{ notification.sender.username[0] }}
                </el-avatar>
                <el-avatar v-else :size="48" class="ring-2 ring-border">
                  <el-icon><Bell /></el-icon>
                </el-avatar>
              </div>

              <div class="flex-1 min-w-0">
                <div class="flex items-start justify-between gap-4">
                  <div class="flex-1">
                    <h3 class="text-base font-medium text-foreground mb-1">
                      {{ notification.title }}
                    </h3>
                    <p
                      v-if="notification.content"
                      class="text-sm text-muted-foreground mb-2 line-clamp-2"
                    >
                      {{ notification.content }}
                    </p>
                    <div class="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{{ formatTime(notification.created_at) }}</span>
                      <el-tag
                        :type="getTypeTagType(notification.notification_type)"
                        size="small"
                        effect="plain"
                      >
                        {{ getTypeLabel(notification.notification_type) }}
                      </el-tag>
                      <span
                        v-if="notification.status === 'unread'"
                        class="inline-flex items-center px-2 py-0.5 bg-primary text-primary-foreground rounded-full font-medium"
                      >
                        未读
                      </span>
                    </div>
                  </div>

                  <div class="flex gap-2 flex-shrink-0">
                    <el-button
                      v-if="notification.status === 'unread'"
                      type="success"
                      size="small"
                      plain
                      @click.stop="handleMarkRead(notification)"
                      :aria-label="`将通知'${notification.title}'标记为已读`"
                    >
                      标记已读
                    </el-button>
                    <el-button
                      type="danger"
                      size="small"
                      plain
                      @click.stop="handleDelete(notification.id)"
                      :aria-label="`删除通知'${notification.title}'`"
                    >
                      <el-icon><Delete /></el-icon>
                      删除
                    </el-button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-if="hasMore" class="load-more-container" ref="loadMoreRef">
            <el-button
              v-if="!loadingMore"
              type="primary"
              text
              @click="loadMore"
              aria-label="加载更多通知"
            >
              <el-icon><ArrowDown /></el-icon>
              加载更多
            </el-button>
            <div v-else class="flex items-center justify-center py-4">
              <el-icon class="is-loading text-2xl"><Loading /></el-icon>
              <span class="ml-2 text-muted-foreground">加载中...</span>
            </div>
          </div>

          <div
            v-if="!hasMore && notifications.length > 0"
            class="text-center py-8 text-muted-foreground"
          >
            已加载全部通知 (共 {{ total }} 条)
          </div>
        </template>
      </div>
    </div>

    <NotificationDetailDialog
      v-model="detailDialogVisible"
      :notification="selectedNotification"
      @mark-read="handleDetailMarkRead"
    />
  </div>
</template>

<script setup>
import { Bell, Delete, ArrowDown, Loading } from '@element-plus/icons-vue'
import NotificationDetailDialog from '@/components/notification/NotificationDetailDialog.vue'
import { useNotificationCenterPage } from '@/composables/useNotificationCenterPage'

const {
  activeTab,
  notifications,
  loading,
  loadingMore,
  total,
  unreadCount,
  selectedIds,
  focusedIndex,
  notificationListRef,
  loadMoreRef,
  hasMore,
  isAllSelected,
  isIndeterminate,
  detailDialogVisible,
  selectedNotification,
  handleBatchMarkRead,
  handleBatchDelete,
  handleMarkAllRead,
  handleClearAll,
  handleTabChange,
  handleSelectAll,
  handleNotificationClick,
  handleMarkRead,
  handleDelete,
  loadMore,
  handleKeydown,
  getTypeTagType,
  getTypeLabel,
  formatTime,
  handleDetailMarkRead,
} = useNotificationCenterPage()
</script>

<style scoped>
  .notification-card {
    transition: all 0.3s ease;
  }

  .notification-card:hover {
    transform: translateY(-2px);
  }

  .notification-checkbox {
    padding-top: 12px;
  }

  .load-more-container {
    display: flex;
    justify-content: center;
    padding: 24px 0;
  }

  @media (max-width: 768px) {
    .notification-card .flex {
      flex-direction: column;
    }

    .notification-card .notification-actions {
      width: 100%;
      justify-content: flex-end;
    }
  }

  /* 触摸目标优化 - 确保最小44×44px触摸区域 */
  @media (max-width: 768px) {
    .notification-actions .el-button {
      min-width: 44px;
      min-height: 44px;
      padding: 8px 12px;
    }

    .notification-checkbox {
      min-width: 44px;
      min-height: 44px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    :deep(.el-checkbox__inner) {
      width: 20px;
      height: 20px;
    }

    :deep(.el-checkbox__inner::after) {
      height: 10px;
      left: 7px;
      top: 3px;
    }
  }

  @media (max-width: 640px) {
    .flex.justify-between.items-center.mb-8 {
      flex-direction: column;
      align-items: flex-start;
      gap: 16px;
    }

    .flex.gap-3[role="toolbar"] {
      width: 100%;
      flex-wrap: wrap;
      gap: 8px;
    }

    .flex.gap-3[role="toolbar"] .el-button {
      flex: 1;
      min-width: calc(50% - 4px);
      min-height: 44px;
    }

    h1.text-4xl {
      font-size: 1.875rem; /* text-3xl */
      line-height: 2.25rem;
    }

    p.text-lg {
      font-size: 1rem; /* text-base */
      line-height: 1.5rem;
    }
  }

  @media (max-width: 480px) {
    .notification-card {
      padding: 12px !important;
    }

    .notification-card .flex.items-start.gap-4 {
      gap: 12px;
    }

    .el-avatar[style*="width: 48px"] {
      width: 40px !important;
      height: 40px !important;
    }

    .notification-actions .el-button {
      font-size: 0.875rem; /* text-sm */
      padding: 10px 12px;
    }
  }
</style>
