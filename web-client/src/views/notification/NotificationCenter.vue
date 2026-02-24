<template>
  <div class="notification-center min-h-screen bg-background pt-16">
    <div class="container-responsive py-8 md:py-10">
      <div class="flex justify-between items-center mb-8">
        <div>
          <h1 class="text-4xl font-bold font-serif text-foreground mb-2">通知中心</h1>
          <p class="text-lg text-muted-foreground">及时了解最新动态</p>
        </div>
        <div class="flex gap-3">
          <el-button v-if="selectedIds.length > 0" type="primary" @click="handleBatchMarkRead">
            标记已读 ({{ selectedIds.length }})
          </el-button>
          <el-button v-if="selectedIds.length > 0" type="danger" plain @click="handleBatchDelete">
            删除 ({{ selectedIds.length }})
          </el-button>
          <el-button v-if="notifications.length > 0 && unreadCount > 0" @click="handleMarkAllRead">
            全部已读
          </el-button>
          <el-button v-if="notifications.length > 0" type="danger" plain @click="handleClearAll">
            清空通知
          </el-button>
        </div>
      </div>

      <div
        class="bg-card rounded-xl shadow-sm border border-border p-6 mb-6 transition-shadow duration-300 ease-in-out hover:shadow-lg"
      >
        <div class="flex justify-between items-center mb-4">
          <el-tabs v-model="activeTab" @tab-change="handleTabChange">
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
                      type="primary"
                      size="small"
                      plain
                      @click.stop="handleMarkRead(notification)"
                    >
                      标记已读
                    </el-button>
                    <el-button
                      type="danger"
                      size="small"
                      plain
                      @click.stop="handleDelete(notification.id)"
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
            <el-button v-if="!loadingMore" type="primary" text @click="loadMore">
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
  </div>
</template>

<script setup>
  import { Bell, Delete, ArrowDown, Loading } from '@element-plus/icons-vue'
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
</style>
