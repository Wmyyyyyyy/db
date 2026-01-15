<template>
  <div
    class="blog-card bg-card rounded-xl shadow-sm border border-border hover:shadow-lg transition-all duration-300 ease-in-out overflow-hidden cursor-pointer tap-highlight-transparent"
    @click="handleClick"
  >
    <!-- 封面图 -->
    <div v-if="blog.cover_image" class="aspect-[3/2] md:aspect-[16/9] overflow-hidden">
      <img
        :src="blog.cover_image"
        :alt="blog.title"
        class="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
        loading="lazy"
      />
    </div>

    <!-- 内容 -->
    <div class="p-4 md:p-6">
      <!-- 标题 -->
      <h3 class="text-lg md:text-xl font-semibold font-serif text-foreground mb-2 hover:text-primary transition-colors duration-300 line-clamp-2">
        {{ blog.title }}
      </h3>

      <!-- 摘要 -->
      <p v-if="blog.summary" class="text-sm md:text-base text-muted-foreground leading-relaxed mb-3 md:mb-4 line-clamp-2 md:line-clamp-3">
        {{ blog.summary }}
      </p>

      <!-- 标签 -->
      <div v-if="blog.tags && blog.tags.length > 0" class="flex flex-wrap gap-2 mb-3 md:mb-4">
        <router-link
          v-for="tag in blog.tags.slice(0, 3)"
          :key="tag.id || tag.name || tag"
          :to="{ name: 'SearchResult', query: { q: tag.name || tag } }"
          class="inline-flex items-center px-2 md:px-3 py-1 bg-secondary text-primary rounded-full text-xs font-medium hover:bg-accent transition-all duration-300 ease-in-out transform hover:scale-105 touch-target no-underline"
          @click.stop
        >
          {{ tag.name || tag }}
        </router-link>
      </div>

      <!-- 底部信息 -->
      <div class="flex flex-col gap-2 text-sm text-muted-foreground">
        <!-- 作者信息 -->
        <div class="flex items-center">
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
        <div class="flex items-center justify-between text-xs md:text-sm">
          <!-- 统计信息 - 紧凑间距 -->
          <div class="flex items-center gap-2 md:gap-2.5">
            <span class="flex items-center gap-1 touch-target">
              <el-icon><View /></el-icon>
              <span class="hidden sm:inline">{{ blog.view_count || 0 }}</span>
              <span class="sm:hidden">{{ formatCount(blog.view_count || 0) }}</span>
            </span>
            <span class="flex items-center gap-1 touch-target">
              <el-icon><ChatDotRound /></el-icon>
              <span class="hidden sm:inline">{{ blog.comment_count || 0 }}</span>
              <span class="sm:hidden">{{ formatCount(blog.comment_count || 0) }}</span>
            </span>
            <span class="flex items-center gap-1 touch-target">
              <el-icon><Star /></el-icon>
              <span class="hidden sm:inline">{{ blog.collection_count || 0 }}</span>
              <span class="sm:hidden">{{ formatCount(blog.collection_count || 0) }}</span>
            </span>
          </div>

          <!-- 发布时间 - 靠右 -->
          <div class="text-xs text-muted-foreground/70 flex-shrink-0">
            {{ formatDate(blog.published_at || blog.created_at) }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { View, ChatDotRound, Star } from '@element-plus/icons-vue'
import UserInfo from '@/components/common/UserInfo.vue'

// Props
const props = defineProps({
  blog: {
    type: Object,
    required: true,
  },
})

// Emits
const emit = defineEmits(['click'])

// 格式化日期
const formatDate = (dateString) => {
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
const formatCount = (count) => {
  if (count >= 10000) {
    return `${(count / 10000).toFixed(1)}w`
  }
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}k`
  }
  return count
}

// 处理点击
const handleClick = () => {
  emit('click', props.blog)
}
</script>

<style scoped>
.blog-card {
  transition: all 0.3s ease-in-out;
}

/* 桌面端悬停效果 */
@media (min-width: 768px) {
  .blog-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 10px 25px rgba(90, 125, 110, 0.15);
  }
}

/* 移动端点击效果 */
@media (max-width: 767px) {
  .blog-card:active {
    transform: scale(0.98);
  }
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.line-clamp-3 {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* 触摸目标最小尺寸 */
.touch-target {
  min-height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

/* 移除链接下划线 */
.no-underline {
  text-decoration: none;
}

/* 标签链接悬停效果 */
.no-underline:hover {
  text-decoration: none;
}
</style>
