<template>
  <div
    class="column-card bg-card rounded-xl shadow-sm border border-border hover:shadow-lg transition-all duration-300 ease-in-out overflow-hidden cursor-pointer group tap-highlight-transparent"
    @click="handleClick"
  >
    <!-- 响应式封面图 -->
    <div class="cover-wrapper">
      <img
        v-if="column.cover_image"
        :src="getImageUrl(column.cover_image)"
        :alt="column.name"
        class="cover-image"
        loading="lazy"
        @error="handleImageError"
      />
      <div v-else class="cover-placeholder">
        <svg class="placeholder-icon"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
          />
        </svg>
      </div>
      <!-- 响应式推荐标签 -->
      <div
        v-if="column.is_recommended"
        class="recommend-badge"
      >
        推荐
      </div>
    </div>
    
    <!-- 响应式内容区 -->
    <div class="content-wrapper">
      <!-- 响应式专栏名称 -->
      <h3 class="column-title">
        {{ column.name }}
      </h3>
      
      <!-- 响应式专栏描述 -->
      <p class="column-description">
        {{ column.description || '暂无描述' }}
      </p>
      
      <!-- 响应式作者信息 -->
      <div v-if="column.author" class="author-section">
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
      
      <!-- 响应式统计信息 -->
      <div class="stats-container">
        <div class="stat-item touch-target">
          <svg class="stat-icon text-primary"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <div class="stat-content">
            <span class="stat-number">{{ column.post_count || 0 }}</span>
            <span class="stat-label">篇</span>
          </div>
        </div>
        <div class="stat-item touch-target">
          <svg class="stat-icon text-destructive"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
          <div class="stat-content">
            <span class="stat-number">{{ column.subscriber_count || 0 }}</span>
            <span class="stat-label">订阅</span>
          </div>
        </div>
      </div>

      <!-- 交互按钮 -->
      <div class="interaction-buttons flex items-center gap-2 mt-3 pt-3 border-t border-border">
        <InteractionButton
          type="subscribe"
          :is-active="column.is_subscribed || false"
          :count="column.subscriber_count || 0"
          :loading="subscribeLoading"
          :icon-size="18"
          @click.stop="handleSubscribe"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { getImageUrl } from '@/utils/image'
import UserInfo from '@/components/common/UserInfo.vue'
import InteractionButton from '@/components/common/InteractionButton.vue'
import { useEnhancedInteraction } from '@/composables/useEnhancedInteraction'

const props = defineProps({
  column: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['click', 'update'])

// 使用 enhanced interaction
const enhancedInteraction = useEnhancedInteraction()
const subscribeLoading = ref(false)

// 处理订阅
const handleSubscribe = async () => {
  if (!props.column?.id) return
  subscribeLoading.value = true
  try {
    await enhancedInteraction.subscribe('column', props.column.id)
    // 通知父组件更新
    emit('update', props.column.id, 'subscribe')
  } finally {
    subscribeLoading.value = false
  }
}

const handleClick = () => {
  emit('click', props.column)
}

// 处理封面图加载失败
const handleImageError = event => {
  event.target.style.display = 'none'
}
</script>

<style scoped>
  .column-card {
    transition: all 0.3s ease-in-out;
  }

  /* 响应式封面图 */
  .cover-wrapper {
    position: relative;
    aspect-ratio: 16 / 9;
    overflow: hidden;
    background: linear-gradient(135deg, hsl(var(--secondary)), hsl(var(--muted)));
  }

  .cover-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.3s ease;
  }

  .column-card:hover .cover-image {
    transform: scale(1.05);
  }

  .cover-placeholder {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: hsl(var(--muted-foreground));
  }

  .placeholder-icon {
    width: 4rem;
    height: 4rem;
  }

  .recommend-badge {
    position: absolute;
    top: 0.75rem;
    right: 0.75rem;
    padding: 0.5rem 1rem;
    background: hsl(var(--destructive));
    color: hsl(var(--destructive-foreground));
    border-radius: 9999px;
    font-size: 0.75rem;
    font-weight: 500;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    z-index: 10;
  }

  /* 响应式内容区 */
  .content-wrapper {
    padding: 1.25rem;
  }

  /* 响应式专栏名称 */
  .column-title {
    font-size: 1.25rem;
    font-weight: 600;
    font-family: "Noto Serif TC", serif;
    color: hsl(var(--foreground));
    margin: 0 0 0.75rem 0;
    line-height: 1.3;
    transition: color 0.3s ease;
    display: -webkit-box;
    -webkit-line-clamp: 1;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .column-card:hover .column-title {
    color: hsl(var(--primary));
  }

  /* 响应式专栏描述 */
  .column-description {
    font-size: 0.875rem;
    color: hsl(var(--muted-foreground));
    line-height: 1.5;
    margin: 0 0 1.25rem 0;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    min-height: 2.5rem;
  }

  /* 响应式作者信息 */
  .author-section {
    margin: 0 0 1.25rem 0;
    padding: 0 0 1rem 0;
    border-bottom: 1px solid hsl(var(--border));
  }

  /* 响应式统计信息 */
  .stats-container {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.875rem;
  }

  .stat-item {
    display: flex;
    align-items: center;
    min-height: 2.75rem;
    padding: 0.5rem;
    border-radius: 0.375rem;
    transition: all 0.2s ease;
  }

  .stat-item:hover {
    background: hsl(var(--muted));
  }

  .stat-icon {
    width: 1rem;
    height: 1rem;
    margin-right: 0.25rem;
  }

  .stat-content {
    display: flex;
    align-items: baseline;
    gap: 0.25rem;
  }

  .stat-number {
    font-weight: 500;
    color: hsl(var(--foreground));
  }

  .stat-label {
    font-size: 0.75rem;
    color: hsl(var(--muted-foreground));
  }

  /* 平板端优化 (768px-1024px) */
  @media (min-width: 768px) {
    .content-wrapper {
      padding: 1.5rem;
    }

    .column-title {
      font-size: 1.5rem;
      margin-bottom: 1rem;
    }

    .column-description {
      font-size: 1rem;
      margin-bottom: 1.5rem;
    }

    .author-section {
      margin-bottom: 1.5rem;
      padding-bottom: 1.25rem;
    }

    .stats-container {
      font-size: 1rem;
    }

    .stat-item {
      min-height: 3rem;
    }

    .stat-icon {
      width: 1.25rem;
      height: 1.25rem;
      margin-right: 0.5rem;
    }

    .stat-content {
      gap: 0.5rem;
    }

    .column-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 10px 25px rgba(90, 125, 110, 0.15);
    }
  }

  /* 桌面端优化 (1024px+) */
  @media (min-width: 1024px) {
    .content-wrapper {
      padding: 1.75rem;
    }

    .column-title {
      font-size: 1.75rem;
      margin-bottom: 1.25rem;
    }

    .column-description {
      font-size: 1.125rem;
      margin-bottom: 1.75rem;
    }

    .author-section {
      margin-bottom: 1.75rem;
      padding-bottom: 1.5rem;
    }

    .stat-item {
      padding: 0.75rem;
    }

    .stat-content {
      gap: 0.75rem;
    }

    .stat-label {
      font-size: 0.875rem;
    }
  }

  /* 移动端点击效果 */
  @media (max-width: 767px) {
    .column-card:active {
      transform: scale(0.98);
    }
  }

  /* 触摸目标最小尺寸 */
  .touch-target {
    min-width: 2.75rem;
    min-height: 2.75rem;
    display: flex;
    align-items: center;
    justify-content: center;
  }
</style>
