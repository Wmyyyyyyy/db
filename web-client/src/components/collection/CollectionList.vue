<template>
  <div class="collection-list">
    <!-- 加载状态 -->
    <div v-if="loading" class="flex justify-center py-10">
      <el-icon class="is-loading text-2xl text-blue-500">
        <Loading />
      </el-icon>
    </div>

    <!-- 收藏列表 -->
    <div v-else-if="items.length > 0" class="space-y-4">
      <div
        v-for="item in items"
        :key="item.id"
        class="collection-item bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow duration-200"
      >
        <div class="flex items-start justify-between gap-4">
          <div class="flex-1 cursor-pointer" @click="handleClick(item)">
            <!-- 博客收藏 -->
            <template v-if="contentType === 'blog'">
              <h3 class="text-xl font-semibold font-serif text-slate-800 mb-2 hover:text-blue-500">
                {{ item.content?.title || '未知标题' }}
              </h3>
              <p v-if="item.content?.summary" class="text-base text-slate-600 leading-relaxed mb-4">
                {{ item.content.summary }}
              </p>
              <div class="flex items-center gap-4 text-sm text-slate-500">
                <span v-if="item.content?.author">
                  <el-icon class="mr-1"><User /></el-icon>
                  {{ item.content.author.username }}
                </span>
                <span>
                  <el-icon class="mr-1"><View /></el-icon>
                  {{ item.content?.view_count || 0 }}
                </span>
                <span>
                  <el-icon class="mr-1"><ChatDotRound /></el-icon>
                  {{ item.content?.comment_count || 0 }}
                </span>
                <span class="ml-auto">
                  收藏于 {{ formatDate(item.created_at) }}
                </span>
              </div>
            </template>

            <!-- 问答收藏 -->
            <template v-else-if="contentType === 'question'">
              <h3 class="text-xl font-semibold font-serif text-slate-800 mb-2 hover:text-blue-500">
                {{ item.content?.title || '未知标题' }}
              </h3>
              <div class="flex items-center gap-4 text-sm text-slate-500">
                <span v-if="item.content?.author">
                  <el-icon class="mr-1"><User /></el-icon>
                  {{ item.content.author.username }}
                </span>
                <span>
                  <el-icon class="mr-1"><ChatDotRound /></el-icon>
                  {{ item.content?.answer_count || 0 }} 回答
                </span>
                <span v-if="item.content?.has_accepted_answer" class="text-emerald-600">
                  <el-icon class="mr-1"><Check /></el-icon>
                  已解决
                </span>
                <span class="ml-auto">
                  收藏于 {{ formatDate(item.created_at) }}
                </span>
              </div>
            </template>
          </div>

          <!-- 取消收藏按钮 -->
          <div class="flex-shrink-0">
            <el-button
              size="small"
              type="danger"
              @click="handleUncollect(item)"
            >
              <el-icon><Delete /></el-icon>
            </el-button>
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
    <el-empty v-else :description="emptyText" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { User, View, ChatDotRound, Check, Delete, Loading } from '@element-plus/icons-vue'

// Props
const props = defineProps({
  items: {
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
  contentType: {
    type: String,
    required: true,
    validator: (value) => ['blog', 'question'].includes(value),
  },
})

// Emits
const emit = defineEmits(['page-change', 'uncollect', 'click'])

// 计算属性
const emptyText = computed(() => {
  return props.contentType === 'blog' ? '暂无收藏的博客' : '暂无收藏的问答'
})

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
const handleClick = (item) => {
  emit('click', item)
}

// 处理分页
const handlePageChange = (page) => {
  emit('page-change', page)
}

// 处理取消收藏
const handleUncollect = (item) => {
  emit('uncollect', item)
}
</script>

<style scoped>
.collection-item {
  transition: all 0.2s ease;
}

.collection-item:hover {
  transform: translateY(-2px);
}
</style>
