<template>
  <div
    class="column-subscription-card bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-all duration-200 overflow-hidden cursor-pointer"
    @click="handleClick"
  >
    <div class="p-6">
      <!-- 专栏封面和基本信息 -->
      <div class="flex items-start gap-4 mb-4">
        <!-- 封面图 -->
        <img
          :src="getColumnCoverUrl(column)"
          :alt="column.name"
          class="w-20 h-20 rounded-lg border border-slate-200 flex-shrink-0 object-cover"
          @error="handleImageError"
        />

        <!-- 专栏信息 -->
        <div class="flex-1 min-w-0">
          <!-- 专栏名称 -->
          <h3 class="text-lg font-semibold font-serif text-slate-800 mb-1 truncate">
            {{ column.name }}
          </h3>

          <!-- 作者信息 -->
          <UserInfo
            :user="column.author"
            avatar-size="xs"
            name-size="sm"
            name-class="text-slate-600"
            gap="2"
            custom-class="mb-2"
          />

          <!-- 专栏简介 -->
          <p v-if="column.description" class="text-sm text-slate-600 leading-normal line-clamp-2">
            {{ column.description }}
          </p>
        </div>
      </div>

      <!-- 统计信息 -->
      <div class="grid grid-cols-3 gap-4 pt-4 border-t border-slate-100">
        <div class="text-center">
          <div class="text-lg font-semibold text-slate-800">
            {{ column.stats?.post_count || 0 }}
          </div>
          <div class="text-xs text-slate-500">文章</div>
        </div>
        <div class="text-center">
          <div class="text-lg font-semibold text-slate-800">
            {{ column.stats?.subscriber_count || 0 }}
          </div>
          <div class="text-xs text-slate-500">订阅</div>
        </div>
        <div class="text-center">
          <div class="text-lg font-semibold text-slate-800">
            {{ column.stats?.view_count || 0 }}
          </div>
          <div class="text-xs text-slate-500">阅读</div>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div v-if="showActions" class="mt-4 pt-4 border-t border-slate-100">
        <el-button
          :type="isSubscribed ? 'default' : 'primary'"
          size="small"
          class="w-full"
          @click.stop="handleSubscribeToggle"
        >
          {{ isSubscribed ? '已订阅' : '订阅' }}
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { getImageUrl, getDefaultAvatar } from '@/utils/image.js'
import UserInfo from '@/components/common/UserInfo.vue'

// Props
const props = defineProps({
  column: {
    type: Object,
    required: true,
  },
  showActions: {
    type: Boolean,
    default: false,
  },
  isSubscribed: {
    type: Boolean,
    default: false,
  },
})

// Emits
const emit = defineEmits(['click', 'subscribe', 'unsubscribe'])

// 获取专栏封面URL
const getColumnCoverUrl = column => {
  if (!column) {
    return getDefaultColumnCover()
  }

  if (column.cover_image) {
    return getImageUrl(column.cover_image)
  }

  return getDefaultColumnCover()
}

// 获取默认专栏封面
const getDefaultColumnCover = () => {
  const svg = `
    <svg width="100" height="100" xmlns="http://www.w3.org/2000/svg">
      <rect width="100" height="100" fill="#f1f5f9"/>
      <text 
        x="50%" 
        y="50%" 
        font-size="30" 
        fill="#94a3b8" 
        text-anchor="middle" 
        dominant-baseline="middle"
        font-family="sans-serif"
      >专栏</text>
    </svg>
  `
  const base64 = btoa(
    encodeURIComponent(svg).replace(/%([0-9A-F]{2})/g, (match, p1) => {
      return String.fromCharCode('0x' + p1)
    }),
  )
  return `data:image/svg+xml;base64,${base64}`
}

// 处理点击
const handleClick = () => {
  emit('click', props.column)
}

// 处理订阅/取消订阅
const handleSubscribeToggle = () => {
  if (props.isSubscribed) {
    emit('unsubscribe', props.column)
  } else {
    emit('subscribe', props.column)
  }
}

// 处理图片加载失败
const handleImageError = event => {
  event.target.src = getDefaultColumnCover()
  event.target.onerror = null // 防止无限循环
}
</script>

<style scoped>
  .column-subscription-card {
    transition: all 0.2s ease;
  }

  .column-subscription-card:hover {
    transform: translateY(-4px);
  }

  .line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
</style>
