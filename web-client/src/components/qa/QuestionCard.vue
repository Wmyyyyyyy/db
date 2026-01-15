<template>
  <div
    class="question-card bg-card rounded-xl shadow-sm border border-border hover:shadow-lg transition-all duration-300 ease-in-out overflow-hidden cursor-pointer"
    @click="handleClick"
  >
    <div class="p-6">
      <!-- 标题 -->
      <h3 class="text-xl font-semibold font-serif text-foreground mb-3 hover:text-primary transition-colors duration-300 line-clamp-2">
        {{ question.title }}
      </h3>

      <!-- 内容摘要 -->
      <div v-if="question.content_html" class="text-base text-muted-foreground leading-relaxed mb-4 line-clamp-3" v-html="sanitizeHTML(getTextContent(question.content_html))"></div>

      <!-- 标签 -->
      <div v-if="question.tags && question.tags.length > 0" class="flex flex-wrap gap-2 mb-4">
        <router-link
          v-for="tag in question.tags.slice(0, 5)"
          :key="tag.id || tag.name || tag"
          :to="{ name: 'SearchResult', query: { q: tag.name || tag } }"
          class="inline-flex items-center px-3 py-1 bg-secondary text-primary rounded-full text-xs font-medium hover:bg-accent transition-all duration-300 ease-in-out transform hover:scale-105 no-underline"
          @click.stop
        >
          {{ tag.name || tag }}
        </router-link>
      </div>

      <!-- 底部信息 -->
      <div class="flex items-center justify-between text-sm text-muted-foreground">
        <!-- 作者信息 -->
        <div v-if="question.author" class="flex items-center gap-2">
          <UserInfo 
            :user="question.author" 
            avatar-size="sm"
            name-size="sm"
            name-class="text-card-foreground"
            gap="2"
          />
        </div>

        <!-- 统计信息 -->
        <div class="flex items-center gap-4">
          <span class="flex items-center gap-1">
            <el-icon><View /></el-icon>
            {{ question.view_count || 0 }}
          </span>
          <span class="flex items-center gap-1">
            <el-icon><ChatDotRound /></el-icon>
            评论（{{ question.comment_count || 0 }}）
          </span>
          <span class="flex items-center gap-1">
            <el-icon><Star /></el-icon>
            {{ question.collection_count || 0 }}
          </span>
        </div>
      </div>

      <!-- 发布时间 -->
      <div class="mt-3 text-xs text-muted-foreground/70">
        {{ formatDate(question.created_at) }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { View, ChatDotRound, Star } from '@element-plus/icons-vue'
import { sanitizeHTML } from '@/utils/sanitize'
import UserInfo from '@/components/common/UserInfo.vue'

// Props
const props = defineProps({
  question: {
    type: Object,
    required: true,
  },
})

// Emits
const emit = defineEmits(['click'])

// 获取纯文本内容（用于摘要）
const getTextContent = (html) => {
  const div = document.createElement('div')
  div.innerHTML = html
  return div.textContent || div.innerText || ''
}

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

// 处理点击
const handleClick = () => {
  emit('click', props.question)
}
</script>

<style scoped>
.question-card {
  transition: all 0.3s ease-in-out;
}

.question-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 10px 25px rgba(90, 125, 110, 0.15);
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

/* 移除链接下划线 */
.no-underline {
  text-decoration: none;
}

/* 标签链接悬停效果 */
.no-underline:hover {
  text-decoration: none;
}
</style>
