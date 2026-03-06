<template>
  <div class="notification-bell" role="region" aria-label="通知中心">
    <el-badge :value="unreadCount" :hidden="unreadCount === 0" :max="99">
      <el-button
        circle
        @click="toggleNotifications"
        :class="{ 'has-unread': unreadCount > 0 }"
        :aria-label="`通知${unreadCount > 0 ? `，${unreadCount}条未读` : ''}`"
        aria-haspopup="dialog"
        :aria-expanded="drawerVisible"
      >
        <el-icon>
          <Bell />
        </el-icon>
      </el-button>
    </el-badge>

    <el-drawer
      v-model="drawerVisible"
      title="通知中心"
      direction="rtl"
      :size="drawerSize"
      :with-header="true"
      :modal="true"
      :lock-scroll="true"
      append-to-body
      role="dialog"
      aria-modal="true"
      aria-label="通知列表"
      @open="handleDrawerOpen"
      @close="handleDrawerClose"
    >
      <template #header>
        <div class="drawer-header">
          <div class="header-left">
            <h3 class="drawer-title">通知中心</h3>
            <el-tag v-if="unreadCount > 0"
type="danger"
size="small"
effect="dark">
              {{ unreadCount }} 条未读
            </el-tag>
          </div>
          <div class="header-actions" role="toolbar" aria-label="通知中心操作">
            <el-tooltip content="通知设置" placement="bottom">
              <el-button circle
size="small"
@click="showSettings = true"
aria-label="通知设置">
                <el-icon><Setting /></el-icon>
              </el-button>
            </el-tooltip>
            <el-tooltip content="刷新" placement="bottom">
              <el-button
                circle
                size="small"
                :loading="loading"
                @click="loadNotifications"
                aria-label="刷新通知列表"
              >
                <el-icon><Refresh /></el-icon>
              </el-button>
            </el-tooltip>
          </div>
        </div>
      </template>

      <div class="notification-drawer-content" ref="drawerContent">
        <div class="notification-toolbar" role="toolbar" aria-label="通知操作工具栏">
          <div class="toolbar-left">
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
          <div class="toolbar-right">
            <el-button
              v-if="selectedIds.length > 0"
              type="primary"
              size="small"
              plain
              @click="handleBatchMarkRead"
              :aria-label="`将选中的${selectedIds.length}条通知标记为已读`"
            >
              标记已读 ({{ selectedIds.length }})
            </el-button>
            <el-button
              v-if="selectedIds.length > 0"
              type="danger"
              size="small"
              plain
              @click="handleBatchDelete"
              :aria-label="`删除选中的${selectedIds.length}条通知`"
            >
              删除 ({{ selectedIds.length }})
            </el-button>
            <el-button
              v-if="unreadCount > 0"
              type="primary"
              size="small"
              text
              @click="handleMarkAllRead"
              aria-label="将所有通知标记为已读"
            >
              全部已读
            </el-button>
          </div>
        </div>

        <el-tabs v-model="activeTab"
class="notification-tabs"
@tab-change="handleTabChange"
aria-label="通知类型筛选">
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

        <div class="notification-search">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索通知..."
            :prefix-icon="Search"
            clearable
            size="small"
            @input="handleSearchDebounced"
            aria-label="搜索通知"
          />
        </div>

        <div
          v-if="!useVirtualScroll"
          class="notification-list"
          ref="notificationListRef"
          role="list"
          aria-label="通知列表"
          tabindex="0"
          @keydown="handleKeydown"
        >
          <div v-if="loading && notifications.length === 0" class="loading-state">
            <el-skeleton :rows="5" animated />
          </div>

          <div v-else-if="notifications.length === 0" class="empty-state">
            <el-empty description="暂无通知" :image-size="120" />
          </div>

          <template v-else>
            <div
              v-for="(notification, index) in notifications"
              :key="notification.id"
              class="notification-item"
              :class="{
                unread: notification.status === 'unread',
                selected: selectedIds.includes(notification.id),
              }"
              role="listitem"
              :tabindex="index === focusedIndex ? 0 : -1"
              :aria-selected="selectedIds.includes(notification.id)"
              :aria-label="`${notification.status === 'unread' ? '未读：' : ''}${notification.title}`"
              @click="handleNotificationClick(notification)"
            >
              <div class="notification-checkbox" @click.stop>
                <el-checkbox
                  :checked="isSelected(notification.id)"
                  :label="notification.id"
                  :aria-label="`选择通知：${notification.title}`"
                  @change="toggleSelection(notification.id)"
                />
              </div>

              <div class="notification-icon">
                <el-icon :size="24" :color="getNotificationColor(notification.notification_type)">
                  <component :is="getNotificationIcon(notification.notification_type)" />
                </el-icon>
              </div>

              <div class="notification-content">
                <div class="notification-title">{{ notification.title }}</div>
                <div class="notification-text">{{ notification.content }}</div>
                <div class="notification-meta">
                  <span class="notification-time">{{ formatTime(notification.created_at) }}</span>
                  <el-tag :type="getTypeTagType(notification.notification_type)" size="small">
                    {{ getTypeLabel(notification.notification_type) }}
                  </el-tag>
                </div>
              </div>

              <div class="notification-actions">
                <el-button
                  v-if="notification.status === 'unread'"
                  type="primary"
                  size="small"
                  text
                  @click.stop="handleMarkRead(notification)"
                  aria-label="标记为已读"
                >
                  已读
                </el-button>
                <el-button
                  type="danger"
                  size="small"
                  text
                  @click.stop="handleDelete(notification.id)"
                  aria-label="删除通知"
                >
                  <el-icon><Delete /></el-icon>
                </el-button>
              </div>

              <div
                v-if="notification.status === 'unread'"
                class="unread-dot"
                aria-hidden="true"
              ></div>
            </div>

            <div v-if="hasMore" class="load-more" ref="loadMoreRef">
              <el-button v-if="!loadingMore"
text
@click="loadMore"
aria-label="加载更多通知">加载更多</el-button>
              <el-icon v-else class="is-loading" aria-label="正在加载通知"><Loading /></el-icon>
            </div>
          </template>
        </div>

        <VirtualScroll
          v-else
          ref="virtualScrollRef"
          :items="notifications"
          :item-height="80"
          :container-height="400"
          @scroll-end="handleVirtualScrollEnd"
        >
          <template #default="{ item: notification }">
            <div
              class="notification-item"
              :class="{
                unread: notification.status === 'unread',
                selected: selectedIds.includes(notification.id),
              }"
              role="listitem"
              :aria-selected="selectedIds.includes(notification.id)"
              :aria-label="`${notification.status === 'unread' ? '未读：' : ''}${notification.title}`"
              @click="handleNotificationClick(notification)"
            >
              <div class="notification-checkbox" @click.stop>
                <el-checkbox
                  :checked="isSelected(notification.id)"
                  :label="notification.id"
                  :aria-label="`选择通知：${notification.title}`"
                  @change="toggleSelection(notification.id)"
                />
              </div>

              <div class="notification-icon">
                <el-icon :size="24" :color="getNotificationColor(notification.notification_type)">
                  <component :is="getNotificationIcon(notification.notification_type)" />
                </el-icon>
              </div>

              <div class="notification-content">
                <div class="notification-title">{{ notification.title }}</div>
                <div class="notification-text">{{ notification.content }}</div>
                <div class="notification-meta">
                  <span class="notification-time">{{ formatTime(notification.created_at) }}</span>
                  <el-tag :type="getTypeTagType(notification.notification_type)" size="small">
                    {{ getTypeLabel(notification.notification_type) }}
                  </el-tag>
                </div>
              </div>

              <div class="notification-actions">
                <el-button
                  v-if="notification.status === 'unread'"
                  type="primary"
                  size="small"
                  text
                  @click.stop="handleMarkRead(notification)"
                  aria-label="标记为已读"
                >
                  已读
                </el-button>
                <el-button
                  type="danger"
                  size="small"
                  text
                  :icon="Delete"
                  @click.stop="handleDelete(notification.id)"
                  aria-label="删除通知"
                />
              </div>

              <div
                v-if="notification.status === 'unread'"
                class="unread-dot"
                aria-hidden="true"
              ></div>
            </div>
          </template>
          <template #empty>
            <el-empty description="暂无通知" :image-size="120" />
          </template>
        </VirtualScroll>

        <div class="drawer-footer">
          <el-button text @click="goToNotificationCenter" aria-label="查看全部通知页面">
            <el-icon><List /></el-icon>
            查看全部通知
          </el-button>
          <el-button
            v-if="notifications.length > 0"
            type="danger"
            text
            @click="handleClearAll"
            aria-label="清空所有通知"
          >
            <el-icon><Delete /></el-icon>
            清空通知
          </el-button>
        </div>
      </div>
    </el-drawer>

    <el-dialog v-model="showSettings"
title="通知设置"
width="400px"
append-to-body>
      <el-form label-width="100px">
        <el-form-item label="通知类型">
          <el-checkbox-group
            v-model="notificationSettings.types"
            aria-label="通知类型设置"
          >
            <el-checkbox label="like">点赞通知</el-checkbox>
            <el-checkbox label="comment">评论通知</el-checkbox>
            <el-checkbox label="follow">关注通知</el-checkbox>
            <el-checkbox label="system">系统通知</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item label="声音提示">
          <el-switch
            v-model="notificationSettings.sound"
            aria-label="声音提示开关"
          />
        </el-form-item>
        <el-form-item label="桌面通知">
          <el-switch
            v-model="notificationSettings.desktop"
            aria-label="桌面通知开关"
          />
        </el-form-item>
        <el-form-item label="通知频率">
          <el-radio-group
            v-model="notificationSettings.frequency"
            aria-label="通知频率设置"
          >
            <el-radio label="realtime">实时</el-radio>
            <el-radio label="hourly">每小时汇总</el-radio>
            <el-radio label="daily">每日汇总</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showSettings = false" aria-label="取消设置">取消</el-button>
        <el-button type="primary" @click="saveSettings" aria-label="保存通知设置">保存设置</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { Bell, Delete, Setting, Refresh, List, Loading, Search } from '@element-plus/icons-vue'
import VirtualScroll from './VirtualScroll.vue'
import { useNotificationBell } from '@/composables/useNotificationBell'
import { computed } from 'vue'

const {
  drawerVisible,
  notifications,
  unreadCount,
  loading,
  loadingMore,
  activeTab,
  hasMore,
  useVirtualScroll,
  virtualScrollRef,
  selectedIds,
  focusedIndex,
  notificationListRef,
  loadMoreRef,
  drawerContent,
  searchKeyword,
  showSettings,
  notificationSettings,
  isAllSelected,
  isIndeterminate,
  loadUnreadCount,
  loadNotifications,
  loadMore,
  handleVirtualScrollEnd,
  toggleNotifications,
  handleDrawerOpen,
  handleDrawerClose,
  handleTabChange,
  handleSearchDebounced,
  handleSelectAll,
  isSelected,
  toggleSelection,
  handleNotificationClick,
  handleMarkRead,
  handleMarkAllRead,
  handleBatchMarkRead,
  handleDelete,
  handleBatchDelete,
  handleClearAll,
  handleKeydown,
  goToNotificationCenter,
  getNotificationIcon,
  getNotificationColor,
  getTypeTagType,
  getTypeLabel,
  formatTime,
  saveSettings,
} = useNotificationBell()

// 响应式抽屉尺寸
const drawerSize = computed(() => {
  if (typeof window === 'undefined') return '420px'
  const width = window.innerWidth
  if (width < 480) return '100%'
  if (width < 640) return '90%'
  if (width < 768) return '85%'
  if (width < 1024) return '75%'
  return '420px'
})

defineExpose({
  refresh: loadUnreadCount,
})
</script>

<style scoped lang="scss" src="./NotificationBell.scss"></style>

