<template>
  <div
    class="user-card bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-all duration-200 overflow-hidden cursor-pointer"
    @click="handleClick"
  >
    <div class="p-6">
      <!-- 用户头像和基本信息 -->
      <div class="mb-4">
        <UserInfo
          :user="user"
          avatar-size="xl"
          name-size="lg"
          name-weight="semibold"
          name-display-type="both"
          gap="4"
        >
          <template #extra v-if="user.bio">
            <p class="text-sm text-slate-600 leading-normal line-clamp-2 mt-2">
              {{ user.bio }}
            </p>
          </template>
        </UserInfo>
      </div>

      <!-- 统计信息 -->
      <div class="grid grid-cols-3 gap-4 pt-4 border-t border-slate-100">
        <div class="text-center">
          <div class="text-lg font-semibold text-slate-800">
            {{ user.stats?.post_count || 0 }}
          </div>
          <div class="text-xs text-slate-500">文章</div>
        </div>
        <div class="text-center">
          <div class="text-lg font-semibold text-slate-800">
            {{ user.stats?.follower_count || 0 }}
          </div>
          <div class="text-xs text-slate-500">粉丝</div>
        </div>
        <div class="text-center">
          <div class="text-lg font-semibold text-slate-800">
            {{ user.stats?.following_count || 0 }}
          </div>
          <div class="text-xs text-slate-500">关注</div>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div v-if="showActions" class="mt-4 pt-4 border-t border-slate-100">
        <el-button
          v-if="!isCurrentUser"
          :type="isFollowing ? 'default' : 'primary'"
          size="small"
          class="w-full"
          @click.stop="handleFollowToggle"
        >
          {{ isFollowing ? '已关注' : '关注' }}
        </el-button>
        <el-button
          v-else
          type="default"
          size="small"
          class="w-full"
          @click.stop="handleEditProfile"
        >
          编辑资料
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import UserInfo from '@/components/common/UserInfo.vue'

// Props
const props = defineProps({
  user: {
    type: Object,
    required: true,
  },
  showActions: {
    type: Boolean,
    default: false,
  },
  isFollowing: {
    type: Boolean,
    default: false,
  },
})

// Emits
const emit = defineEmits(['click', 'follow', 'unfollow'])

const router = useRouter()
const authStore = useAuthStore()

// 计算属性
const isCurrentUser = computed(() => {
  return authStore.user?.id === props.user.id
})

// 处理点击
const handleClick = () => {
  emit('click', props.user)
}

// 处理关注/取消关注
const handleFollowToggle = () => {
  if (props.isFollowing) {
    emit('unfollow', props.user)
  } else {
    emit('follow', props.user)
  }
}

// 处理编辑资料
const handleEditProfile = () => {
  router.push('/settings')
}
</script>

<style scoped>
  .user-card {
    transition: all 0.2s ease;
  }

  .user-card:hover {
    transform: translateY(-4px);
  }

  .line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
</style>
