<template>
  <div
    class="bg-card rounded-xl shadow-sm border border-border hover:shadow-lg transition-all duration-300 ease-in-out overflow-hidden cursor-pointer group"
    @click="handleClick"
  >
    <!-- 封面图 -->
    <div class="relative h-48 bg-gradient-to-br from-secondary to-muted overflow-hidden">
      <img
        v-if="column.cover_image"
        :src="getImageUrl(column.cover_image)"
        :alt="column.name"
        class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        loading="lazy"
        @error="handleImageError"
      />
      <div
        v-else
        class="w-full h-full flex items-center justify-center text-muted-foreground"
      >
        <svg
          class="w-16 h-16"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
          />
        </svg>
      </div>
      <!-- 推荐标签 -->
      <div
        v-if="column.is_recommended"
        class="absolute top-3 right-3 px-3 py-1 bg-destructive text-destructive-foreground rounded-full text-xs font-medium shadow-lg"
      >
        推荐
      </div>
    </div>

    <!-- 内容区 -->
    <div class="p-5">
      <!-- 专栏名称 -->
      <h3
        class="text-xl font-semibold font-serif text-foreground mb-2 line-clamp-1 group-hover:text-primary transition-colors duration-300"
      >
        {{ column.name }}
      </h3>

      <!-- 专栏描述 -->
      <p class="text-sm text-muted-foreground leading-relaxed mb-4 line-clamp-2 min-h-[2.5rem]">
        {{ column.description || '暂无描述' }}
      </p>

      <!-- 作者信息 -->
      <div v-if="column.author" class="mb-4 pb-4 border-b border-border">
        <UserInfo 
          :user="column.author" 
          avatar-size="xs"
          avatar-bordered
          border-color="border"
          name-size="sm"
          name-class="text-card-foreground"
          gap="2"
        />
      </div>

      <!-- 统计信息 -->
      <div class="flex items-center justify-between text-sm">
        <div class="flex items-center text-muted-foreground">
          <svg
            class="w-4 h-4 mr-1 text-primary"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <span class="font-medium">{{ column.post_count || 0 }}</span>
          <span class="ml-1">篇</span>
        </div>
        <div class="flex items-center text-muted-foreground">
          <svg
            class="w-4 h-4 mr-1 text-destructive"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
          <span class="font-medium">{{ column.subscriber_count || 0 }}</span>
          <span class="ml-1">订阅</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { getUserAvatarUrl, getImageUrl, getDefaultAvatar } from '@/utils/image'
import UserInfo from '@/components/common/UserInfo.vue'

const props = defineProps({
  column: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['click'])

const handleClick = () => {
  emit('click', props.column)
}

// 处理封面图加载失败
const handleImageError = (event) => {
  event.target.style.display = 'none'
}
</script>

<style scoped>
.line-clamp-1 {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
