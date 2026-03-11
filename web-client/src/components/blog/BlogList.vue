<template>
  <div class="blog-list">
    <!-- 加载状态 -->
    <div v-if="loading" class="flex justify-center py-10">
      <el-icon class="is-loading text-2xl text-blue-500">
        <Loading />
      </el-icon>
    </div>

    <!-- 博客列表 -->
    <div v-else-if="blogs.length > 0" class="space-y-4">
      <div
        v-for="blog in blogs"
        :key="blog.id"
        class="blog-item bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow duration-200"
      >
        <div class="flex items-start justify-between gap-4">
          <div class="flex-1 cursor-pointer" @click="handleClick(blog)">
            <h3 class="text-xl font-semibold font-serif text-slate-800 mb-2 hover:text-blue-500">
              {{ blog.title }}
            </h3>
            <p v-if="blog.summary" class="text-base text-slate-600 leading-relaxed mb-4">
              {{ blog.summary }}
            </p>
            <div class="flex items-center gap-4 text-sm text-slate-500">
              <span v-if="isDraft" class="px-2 py-1 bg-amber-100 text-amber-700 rounded text-xs">
                草稿
              </span>
              <span
                v-else-if="isPending"
                class="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs"
              >
                待审核
              </span>
              <span v-else>
                <el-icon class="mr-1"><View /></el-icon>
                {{ blog.view_count || 0 }}
              </span>
              <span>
                <el-icon class="mr-1"><ChatDotRound /></el-icon>
                {{ blog.comment_count || 0 }}
              </span>
              <span>
                <el-icon class="mr-1"><Star /></el-icon>
                {{ blog.collection_count || 0 }}
              </span>
              <span class="ml-auto">
                {{ formatDate(blog.published_at || blog.created_at) }}
              </span>
            </div>
          </div>

          <!-- 操作按钮 -->
          <div v-if="showActions" class="flex-shrink-0 flex gap-2">
            <el-button size="small" @click="handleEdit(blog)">
              <el-icon><Edit /></el-icon>
            </el-button>
            <el-button v-if="isDraft" size="small" type="primary" @click="handlePublish(blog)">
              发布
            </el-button>
            <el-button size="small" type="danger" @click="handleDelete(blog)">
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
    <el-empty
      v-else
      :description="isDraft ? '暂无草稿' : isPending ? '暂无待审核文章' : '暂无文章'"
    />
  </div>
</template>

<script setup>
  import { View, ChatDotRound, Star, Edit, Delete, Loading } from '@element-plus/icons-vue'

  // Props
  defineProps({
    blogs: {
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
    showActions: {
      type: Boolean,
      default: false,
    },
    isDraft: {
      type: Boolean,
      default: false,
    },
    isPending: {
      type: Boolean,
      default: false,
    },
  })

  // Emits
  const emit = defineEmits(['page-change', 'edit', 'delete', 'publish', 'click'])

  // 格式化日期
  const formatDate = dateString => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  // 处理点击
  const handleClick = blog => {
    emit('click', blog)
  }

  // 处理分页
  const handlePageChange = page => {
    emit('page-change', page)
  }

  // 处理编辑
  const handleEdit = blog => {
    emit('edit', blog)
  }

  // 处理删除
  const handleDelete = blog => {
    emit('delete', blog)
  }

  // 处理发布
  const handlePublish = blog => {
    emit('publish', blog)
  }
</script>

<style scoped>
  .blog-item {
    transition: all 0.2s ease;
  }

  .blog-item:hover {
    transform: translateY(-2px);
  }
</style>
