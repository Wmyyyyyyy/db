<template>
  <div
    class="question-card bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-all duration-200 overflow-hidden cursor-pointer"
    @click="handleClick"
  >
    <div class="p-6">
      <!-- 标题 -->
      <h3 class="text-xl font-semibold font-serif text-slate-800 mb-3 hover:text-blue-500 transition-colors line-clamp-2">
        {{ question.title }}
      </h3>

      <!-- 内容摘要 -->
      <div v-if="question.content_html" class="text-base text-slate-600 leading-relaxed mb-4 line-clamp-3" v-html="sanitizeHTML(getTextContent(question.content_html))"></div>

      <!-- 标签 -->
      <div v-if="question.tags && question.tags.length > 0" class="flex flex-wrap gap-2 mb-4">
        <span
          v-for="tag in question.tags.slice(0, 5)"
          :key="tag.id || tag.name || tag"
          class="inline-flex items-center px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-xs font-medium hover:bg-blue-100 transition-colors"
        >
          {{ tag.name || tag }}
        </span>
      </div>

      <!-- 底部信息 -->
      <div class="flex items-center justify-between text-sm text-slate-500">
        <!-- 作者信息 -->
        <div v-if="question.author" class="flex items-center gap-2">
          <UserInfo 
            :user="question.author" 
            avatar-size="sm"
            name-size="sm"
            name-class="text-slate-700"
            gap="2"
          />
        </div>

        <!-- 统计信息 -->
        <div class="flex items-center gap-4">
          <span class="flex items-center gap-1">
            <el-icon><View /></el-icon>
            {{ question.view_count || 0 }}
          </span>
          <span class="flex items-center gap-1" :class="{ 'text-emerald-600 font-medium': question.has_accepted_answer }">
            <el-icon><ChatDotRound /></el-icon>
            {{ question.answer_count || 0 }}
            <span v-if="question.has_accepted_answer" class="text-emerald-600">✓</span>
          </span>
          <span class="flex items-center gap-1">
            <el-icon><Star /></el-icon>
            {{ question.collection_count || 0 }}
          </span>
        </div>
      </div>

      <!-- 发布时间 -->
      <div class="mt-3 text-xs text-slate-400">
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
  transition: all 0.2s ease;
}

.question-card:hover {
  transform: translateY(-4px);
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
</style>
