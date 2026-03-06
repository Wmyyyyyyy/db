<template>
  <div class="user-list">
    <!-- 加载状态 -->
    <div v-if="loading" class="flex justify-center py-10">
      <el-icon class="is-loading text-2xl text-blue-500">
        <Loading />
      </el-icon>
    </div>

    <!-- 用户列表 -->
    <div v-else-if="users.length > 0" class="space-y-4">
      <div
        v-for="user in users"
        :key="user.id"
        class="user-item bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow duration-200"
      >
        <div class="flex items-center justify-between gap-4">
          <div class="flex items-center gap-4 flex-1 cursor-pointer" @click="handleClick(user)">
            <!-- 头像 -->
            <img
              :src="getUserAvatarUrl(user)"
              :alt="user.username"
              class="w-16 h-16 rounded-full object-cover border-2 border-slate-100"
              @error="handleAvatarError($event, user)"
            />

            <!-- 用户信息 -->
            <div class="flex-1">
              <div class="flex items-center gap-2 mb-1">
                <h3 class="text-lg font-semibold text-slate-800 hover:text-blue-500">
                  {{ user.nickname || user.username }}
                </h3>
                <span class="text-sm text-slate-500">@{{ user.username }}</span>
              </div>
              <p v-if="user.bio" class="text-sm text-slate-600 line-clamp-2">
                {{ user.bio }}
              </p>
              <div class="flex items-center gap-4 text-xs text-slate-500 mt-2">
                <span>文章 {{ user.stats?.post_count || 0 }}</span>
                <span>粉丝 {{ user.stats?.follower_count || 0 }}</span>
                <span>关注 {{ user.stats?.following_count || 0 }}</span>
              </div>
            </div>
          </div>

          <!-- 关注按钮 -->
          <div v-if="showFollowButton" class="flex-shrink-0">
            <InteractionButton
              type="follow"
              :is-active="user.is_following || false"
              :count="user.stats?.follower_count || 0"
              :loading="followLoading === user.id"
              show-text
              @click="handleFollowToggle(user)"
            />
          </div>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="total > pageSize" class="flex justify-center mt-6">
        <el-pagination
          :current-page="currentPage"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next"
          @current-change="handlePageChange"
        />
      </div>
    </div>

    <!-- 空状态 -->
    <el-empty v-else description="暂无用户" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { Loading } from '@element-plus/icons-vue'
import { getUserAvatarUrl, getDefaultAvatar } from '@/utils/image.js'
import InteractionButton from '@/components/common/InteractionButton.vue'

// Props
defineProps({
  users: {
    type: Array,
    default: () => [],
  },
  loading: {
    type: Boolean,
    default: false,
  },
  total: {
    type: Number,
    default: 0,
  },
  currentPage: {
    type: Number,
    default: 1,
  },
  pageSize: {
    type: Number,
    default: 20,
  },
  showFollowButton: {
    type: Boolean,
    default: false,
  },
})

// Emits
const emit = defineEmits(['page-change', 'follow', 'unfollow', 'click', 'update:user'])

const followLoading = ref(null)

// 处理点击
const handleClick = user => {
  emit('click', user)
}

// 处理分页
const handlePageChange = page => {
  emit('page-change', page)
}

// 处理关注/取消关注
const handleFollowToggle = async user => {
  if (followLoading.value) return
  
  followLoading.value = user.id
  try {
    if (user.is_following) {
      emit('unfollow', user)
    } else {
      emit('follow', user)
    }
  } finally {
    followLoading.value = null
  }
}

// 处理头像加载失败
const handleAvatarError = (event, user) => {
  const fallbackText = user?.username ? user.username.charAt(0).toUpperCase() : '用'
  event.target.src = getDefaultAvatar(fallbackText)
  event.target.onerror = null
}
</script>

<style scoped>
  .user-item {
    transition: all 0.2s ease;
  }

  .user-item:hover {
    transform: translateY(-2px);
  }

  .line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
</style>
