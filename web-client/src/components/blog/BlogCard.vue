<template>
  <div
    class="blog-card"
    @click="handleClick"
  >
    <!-- 响应式封面图 -->
    <div v-if="blog.cover_image" class="cover-container">
      <img
        :src="blog.cover_image"
        :alt="blog.title"
        class="cover-image"
        loading="lazy"
      />
    </div>

    <!-- 响应式内容区域 -->
    <div class="content-wrapper">
      <!-- 响应式标题 -->
      <h3 class="blog-title">
        {{ blog.title }}
      </h3>

      <!-- 响应式摘要 -->
      <p v-if="blog.summary" class="blog-summary">
        {{ blog.summary }}
      </p>

      <!-- 响应式标签 -->
      <div v-if="displayTags.length > 0" class="tags-wrapper">
        <router-link
          v-for="tag in displayTags"
          :key="tag.id"
          :to="{ name: 'SearchResult', query: { q: tag.name } }"
          class="tag-item touch-target no-underline"
          @click.stop
        >
          {{ tag.name }}
        </router-link>
      </div>

      <!-- 响应式底部信息 -->
      <div class="blog-meta">
        <!-- 作者信息 -->
        <div class="author-info">
          <UserInfo
            :user="blog.author"
            avatar-size="sm"
            name-size="sm"
            name-weight="medium"
            name-class="text-card-foreground"
            gap="2"
            custom-class="min-w-0"
          />
        </div>

        <!-- 统计信息和发布时间 -->
        <div class="stats-wrapper">
          <div class="stats-container">
            <span class="stat-item touch-target">
              <el-icon><View /></el-icon>
              <span class="stat-text">{{ formatCount(blog.view_count || 0) }}</span>
            </span>
            <span class="stat-item touch-target">
              <el-icon><ChatDotRound /></el-icon>
              <span class="stat-text">{{ formatCount(blog.comment_count || 0) }}</span>
            </span>
          </div>

          <div class="publish-time">
            {{ formatDate(blog.published_at || blog.created_at) }}
          </div>
        </div>

        <!-- 交互按钮 -->
        <div class="interaction-buttons flex items-center gap-2 mt-3 pt-3 border-t border-border">
          <InteractionButton
            type="like"
            :is-active="blog.is_liked || false"
            :count="blog.like_count || 0"
            :loading="likeLoading"
            :icon-size="18"
            @click.stop="handleLike"
          />
          <InteractionButton
            type="collect"
            :is-active="blog.is_collected || false"
            :count="blog.collection_count || 0"
            :loading="collectLoading"
            :icon-size="18"
            @click.stop="handleCollect"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { View, ChatDotRound } from '@element-plus/icons-vue'
import UserInfo from '@/components/common/UserInfo.vue'
import InteractionButton from '@/components/common/InteractionButton.vue'
import { useEnhancedInteraction } from '@/composables/useEnhancedInteraction'

// Props
const props = defineProps({
  blog: {
    type: Object,
    required: true,
  },
})

// Emits
const emit = defineEmits(['click', 'update'])

// 使用 enhanced interaction
const enhancedInteraction = useEnhancedInteraction()
const likeLoading = ref(false)
const collectLoading = ref(false)

// 处理点赞
const handleLike = async () => {
  if (!props.blog?.id) return
  likeLoading.value = true
  try {
    await enhancedInteraction.like('blog', props.blog.id, {
      is_liked: props.blog.is_liked,
      like_id: props.blog.like_id,
      like_count: props.blog.like_count,
    })
    // 通知父组件更新
    emit('update', props.blog.id, 'like')
  } finally {
    likeLoading.value = false
  }
}

// 处理收藏
const handleCollect = async () => {
  if (!props.blog?.id) return
  collectLoading.value = true
  try {
    await enhancedInteraction.collect('blog', props.blog.id, {
      is_collected: props.blog.is_collected,
      collection_id: props.blog.collection_id,
      collection_count: props.blog.collection_count,
    })
    // 通知父组件更新
    emit('update', props.blog.id, 'collect')
  } finally {
    collectLoading.value = false
  }
}

// 安全获取标签列表
const displayTags = computed(() => {
  if (!props.blog?.tags || !Array.isArray(props.blog.tags)) {
    return []
  }
  return props.blog.tags.slice(0, 3).map((tag, index) => ({
    id: tag?.id || `tag-${index}`,
    name: tag?.name || tag || '',
  }))
})

// 格式化日期
const formatDate = dateString => {
  if (!dateString) return ''
  const date = new Date(dateString)
  const now = new Date()
  const diff = now - date
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (days === 0) return '今天'
  if (days === 1) return '昨天'
  if (days < 7) return `${days}天前`

  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

// 格式化数字（移动端简化显示）
const formatCount = count => {
  if (count >= 10000) {
    return `${(count / 10000).toFixed(1)}w`
  }
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}k`
  }
  return count
}

// 处理点击
const handleClick = (event) => {
  event.stopPropagation()
  event.preventDefault()
  emit('click', props.blog)
}
</script>

<style scoped>
  .blog-card {
    background: hsl(var(--card));
    border-radius: 0.75rem;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
    border: 1px solid hsl(var(--border));
    transition: all 0.3s ease-in-out;
    overflow: hidden;
    cursor: pointer;
    -webkit-tap-highlight-color: rgba(0, 0, 0, 0.05);
    tap-highlight-color: rgba(0, 0, 0, 0.05);
  }

  .blog-card:active {
    transform: scale(0.98);
  }

  /* 响应式封面图容器 */
  .cover-container {
    aspect-ratio: 3 / 2;
    overflow: hidden;
    width: 100%;
  }

  .cover-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.3s ease;
  }

  .blog-card:hover .cover-image {
    transform: scale(1.05);
  }

  /* 响应式内容区域 */
  .content-wrapper {
    padding: 1rem;
  }

  /* 响应式标题 */
  .blog-title {
    font-size: 1.125rem;
    font-weight: 600;
    font-family: "Noto Serif TC", serif;
    color: hsl(var(--foreground));
    margin: 0 0 0.75rem 0;
    line-height: 1.4;
    transition: color 0.3s ease;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .blog-card:hover .blog-title {
    color: hsl(var(--primary));
  }

  /* 响应式摘要 */
  .blog-summary {
    font-size: 0.875rem;
    color: hsl(var(--muted-foreground));
    line-height: 1.5;
    margin: 0 0 1rem 0;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  /* 响应式标签 */
  .tags-wrapper {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin: 0 0 1rem 0;
  }

  .tag-item {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0.25rem 0.75rem;
    background: hsl(var(--secondary));
    color: hsl(var(--primary));
    border-radius: 9999px;
    font-size: 0.75rem;
    font-weight: 500;
    transition: all 0.3s ease-in-out;
    min-height: 2rem; /* 32px */
    min-width: 2rem;
    -webkit-tap-highlight-color: rgba(0, 0, 0, 0.05);
    tap-highlight-color: rgba(0, 0, 0, 0.05);
  }

  .tag-item:active {
    background: hsl(var(--accent));
    transform: scale(0.95);
  }

  .tag-item:hover {
    background: hsl(var(--accent));
    transform: scale(1.05);
  }

  /* 响应式底部信息 */
  .blog-meta {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    font-size: 0.875rem;
    color: hsl(var(--muted-foreground));
  }

  .author-info {
    display: flex;
    align-items: center;
  }

  .stats-wrapper {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .stats-container {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .stat-item {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
    min-height: 2.5rem; /* 40px */
    min-width: 2.5rem;
    padding: 0.25rem;
    border-radius: 0.25rem;
    transition: all 0.2s ease;
  }

  .stat-item:hover {
    background: hsl(var(--muted));
  }

  .stat-item:active {
    background: hsl(var(--muted) / 0.8);
    transform: scale(0.95);
  }

  .stat-text {
    font-size: 0.75rem;
  }

  .publish-time {
    font-size: 0.75rem;
    color: hsl(var(--muted-foreground) / 0.7);
    flex-shrink: 0;
  }

  /* 平板端优化 (768px-1024px) */
  @media (min-width: 768px) {
    .cover-container {
      aspect-ratio: 16 / 9;
    }

    .content-wrapper {
      padding: 1.5rem;
    }

    .blog-title {
      font-size: 1.25rem;
      margin-bottom: 1rem;
    }

    .blog-summary {
      font-size: 1rem;
      margin-bottom: 1.25rem;
      -webkit-line-clamp: 3;
    }

    .tags-wrapper {
      margin-bottom: 1.25rem;
    }

    .stats-container {
      gap: 1.25rem;
    }

    .stat-text {
      font-size: 0.875rem;
    }

    .blog-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 10px 25px rgba(90, 125, 110, 0.15);
    }

    .blog-card:active {
      transform: translateY(-2px) scale(0.98);
    }
  }

  /* 桌面端优化 (1024px+) */
  @media (min-width: 1024px) {
    .content-wrapper {
      padding: 1.5rem;
    }

    .blog-title {
      font-size: 1.5rem;
      margin-bottom: 1.25rem;
    }

    .blog-summary {
      font-size: 1.125rem;
      margin-bottom: 1.5rem;
    }

    .tags-wrapper {
      margin-bottom: 1.5rem;
    }

    .tag-item {
      padding: 0.5rem 1rem;
      font-size: 0.875rem;
      min-height: 2.25rem;
    }

    .stats {
      font-size: 1rem;
    }

    .stat-item {
      gap: 0.5rem;
    }

    .blog-card:active {
      transform: translateY(-2px) scale(0.99);
    }
  }

  /* 移动端点击效果优化 */
  @media (max-width: 767px) {
    .blog-card {
      border-radius: 0.75rem;
    }

    .blog-card:active {
      transform: scale(0.98);
      box-shadow: 0 4px 12px rgba(90, 125, 110, 0.1);
    }

    .blog-card:hover {
      transform: none; /* 移动端禁用 hover 效果 */
      box: none;
    }

    .tag-item:active {
      background: hsl(var(--primary));
      color: hsl(var(--primary-foreground));
    }
  }

  /* 触摸目标最小尺寸 */
  .touch-target {
    min-width: 2.75rem; /* 44px */
    min-height: 2.75rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  /* 移除链接下划线 */
  .no-underline {
    text-decoration: none;
  }

  .no-underline:hover {
    text-decoration: none;
  }
</style>
