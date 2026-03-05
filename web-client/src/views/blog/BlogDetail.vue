<template>
  <div class="blog-detail-page min-h-screen bg-background pt-20">
    <!-- 加载状态：文章骨架屏 -->
    <SkeletonArticle v-if="loading" />

    <!-- 错误状态 -->
    <div v-else-if="loadError" class="flex flex-col items-center justify-center min-h-[60vh] px-4">
      <ErrorState
        title="加载失败"
        description="网络不太稳定，请检查网络后重试"
        retry-text="重新加载"
        :show-back-home="true"
        :show-back="true"
        @retry="handleRetry"
      />
    </div>

    <!-- 博客内容 -->
    <div v-else-if="blog" class="max-w-5xl mx-auto px-4 py-8" ref="mainContentRef">
      <!-- 组合导航栏 -->
      <nav class="flex items-center justify-between mb-6 text-sm">
        <div class="flex items-center gap-2">
          <button
            @click="goBack"
            class="flex items-center gap-1 px-3 py-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-md transition-all duration-200"
          >
            <el-icon><ArrowLeft /></el-icon>
            <span>返回</span>
          </button>
          <span class="text-border">/</span>
        </div>
        <div class="flex items-center gap-1 text-muted-foreground">
          <router-link to="/" class="hover:text-primary transition-colors">首页</router-link>
          <span class="mx-1">/</span>
          <span class="text-foreground">{{ blog.title }}</span>
        </div>
      </nav>

      <!-- 文章头部 -->
      <article
        class="bg-card rounded-xl shadow-sm border border-border overflow-hidden mb-6 transition-shadow duration-300 ease-in-out hover:shadow-lg"
      >
        <!-- 封面图 -->
        <div v-if="blog.cover_image" class="aspect-[21/9] overflow-hidden">
          <OptimizedImage
            :src="blog.cover_image"
            sizes="(max-width: 768px) 100vw, 1200px"
            :lazy-load="false"
            :alt="blog.title"
            class="w-full h-full object-cover"
          />
        </div>

        <!-- 文章信息 -->
        <div class="p-8 md:p-12">
          <!-- 标题 -->
          <h1
            class="text-3xl md:text-4xl lg:text-5xl font-bold font-serif text-foreground mb-8 leading-tight"
          >
            {{ blog.title }}
          </h1>

          <!-- 作者信息区域 -->
          <UserInfo
            :user="blog.author"
            avatar-size="lg"
            avatar-bordered
            border-color="border"
            name-size="lg"
            name-weight="semibold"
            gap="4"
            clickable
            custom-class="mb-8"
            @click="goToUserProfile(blog.author?.id)"
          >
            <template #extra>
              <div class="flex items-center gap-3 text-sm text-muted-foreground">
                <span>{{ formatDate(blog.published_at || blog.created_at) }}</span>
                <span class="text-border">·</span>
                <span class="flex items-center gap-1">
                  <el-icon><View /></el-icon>
                  {{ blog.view_count || 0 }} 阅读
                </span>
                <span class="text-border">·</span>
                <span class="flex items-center gap-1">
                  <el-icon><ChatDotRound /></el-icon>
                  {{ blog.comment_count || 0 }} 评论
                </span>
              </div>
            </template>
          </UserInfo>

          <!-- 标签 -->
          <div v-if="blog.tags && blog.tags.length > 0" class="flex flex-wrap gap-2 mb-8">
            <router-link
              v-for="tag in blog.tags"
              :key="tag.id || tag.name || tag"
              :to="{ name: 'SearchResult', query: { q: tag.name || tag } }"
              class="inline-flex items-center px-3 py-1.5 bg-secondary text-secondary-foreground rounded-full text-sm font-medium hover:bg-primary hover:text-primary-foreground transition-all duration-300 ease-in-out cursor-pointer transform hover:scale-105 no-underline"
            >
              {{ tag.name || tag }}
            </router-link>
          </div>

          <!-- 操作按钮区域 -->
          <div class="flex items-center justify-between pb-8 mb-8 border-b border-border">
            <div class="flex items-center gap-3 flex-wrap">
              <!-- 点赞按钮 -->
              <InteractionButton
                ref="likeButtonRef"
                type="like"
                :is-active="blog.is_liked"
                :count="blog.like_count"
                :loading="likeLoading"
                :is-animating="likeAnimating"
                show-text
                :aria-label="blog.is_liked ? '取消点赞' : '点赞'"
                :aria-pressed="blog.is_liked"
                role="button"
                :tabindex="0"
                @click="handleLike"
                @keydown.enter="handleLike"
                @keydown.space.prevent="handleLike"
              />

              <!-- 收藏按钮 -->
              <InteractionButton
                ref="collectButtonRef"
                type="collect"
                :is-active="blog.is_collected"
                :count="blog.collection_count"
                :loading="collectLoading"
                :is-animating="collectAnimating"
                show-text
                :aria-label="blog.is_collected ? '取消收藏' : '收藏'"
                :aria-pressed="blog.is_collected"
                role="button"
                :tabindex="0"
                @click="handleCollect"
                @keydown.enter="handleCollect"
                @keydown.space.prevent="handleCollect"
              />

              <!-- 分享按钮组件 -->
              <InteractionButton type="share" @click="onShare" />

              <!-- 举报按钮 -->
              <InteractionButton v-if="!isOwnContent" type="report" @click="onReport" />

              <ReportDialog
                v-model:visible="showReportDialog"
                content-type="blog"
                :content-id="blog.id"
              />
            </div>
          </div>

          <!-- 文章内容 -->
          <SafeHtmlContent
            :html="sanitizedContent"
            :sanitize="false"
            content-class="prose prose-slate max-w-none"
            :add-link-safety="true"
            :lazy-image="true"
          />

          <!-- 专栏信息 -->
          <div
            v-if="blog.column || blog.column_name"
            class="mt-8 p-4 bg-secondary rounded-lg border border-border transition-all duration-300 ease-in-out hover:shadow-md"
          >
            <div class="flex items-center gap-3">
              <el-icon class="text-2xl text-primary"><Collection /></el-icon>
              <div class="flex-1">
                <div class="text-sm text-muted-foreground">本文收录于专栏</div>
                <div
                  class="font-medium text-primary cursor-pointer hover:text-primary/90 transition-colors duration-300 ease-in-out"
                  @click="goToColumn(blog.column?.id || blog.column)"
                >
                  {{ blog.column_name || blog.column?.name || '未知专栏' }}
                </div>
              </div>
              <el-icon class="text-muted-foreground"><ArrowRight /></el-icon>
            </div>
          </div>
        </div>
      </article>

      <!-- 评论区 -->
      <div
        class="bg-card rounded-xl shadow-sm border border-border p-8 transition-shadow duration-300 ease-in-out hover:shadow-lg"
      >
        <CommentList
          ref="commentListRef"
          content-type="blog"
          :content-id="blog.id"
          @comment-added="handleCommentAdded"
          @comment-deleted="handleCommentDeleted"
        />
      </div>
    </div>

    <!-- 404：内容不存在 -->
    <div v-else class="flex flex-col items-center justify-center min-h-screen">
      <el-empty description="文章不存在或已被删除">
        <el-button type="primary" @click="goBack">返回</el-button>
      </el-empty>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { View, ChatDotRound, Collection, ArrowRight, ArrowLeft } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import CommentList from '@/components/comment/CommentList.vue'
import UserInfo from '@/components/common/UserInfo.vue'
import InteractionButton from '@/components/common/InteractionButton.vue'
import ReportDialog from '@/components/common/ReportDialog.vue'
import OptimizedImage from '@/components/common/OptimizedImage.vue'
import SkeletonArticle from '@/components/common/SkeletonArticle.vue'
import ErrorState from '@/components/common/ErrorState.vue'
import SafeHtmlContent from '@/components/common/SafeHtmlContent.vue'
import { useBlogDetailPage } from '@/composables/useBlogDetailPage'
import { useEnhancedInteraction } from '@/composables/useEnhancedInteraction'
import { useUserStore } from '@/stores/user'
import { useAuthStore } from '@/stores/auth'

const mainContentRef = ref(null)
const commentListRef = ref(null)
const authStore = useAuthStore()
const userStore = useUserStore()
const { handleShare } = useEnhancedInteraction()
const showReportDialog = ref(false)

// 使用 enhanced interaction
const enhancedInteraction = useEnhancedInteraction()

const {
  blog,
  loading,
  loadError,
  likeLoading,
  likeAnimating,
  collectLoading,
  collectAnimating,
  sanitizedContent,
  handleRetry,
  toggleLike,
  toggleCollection,
  handleCommentAdded,
  handleCommentDeleted,
  formatDate,
  goToUserProfile,
  goToColumn,
  goBack,
} = useBlogDetailPage({ commentListRef })

// 重写点赞方法，使用 enhanced interaction
const handleLike = async () => {
  if (!blog.value?.id) return
  await enhancedInteraction.like('blog', blog.value.id)
}

// 重写收藏方法，使用 enhanced interaction
const handleCollect = async () => {
  if (!blog.value?.id) return
  await enhancedInteraction.collect('blog', blog.value.id)
}

// 实时同步
onMounted(() => {
  if (userStore.isLoggedIn) {
    enhancedInteraction.setupRealtimeSync()
    
    // 预加载文章的交互状态
    if (blog.value?.id) {
      enhancedInteraction.prefetchInteractions([
        { content_type: 'blog', content_id: blog.value.id },
      ])
    }
  }
})

onUnmounted(() => {
  // 清理实时同步
  enhancedInteraction.cleanupRealtimeSync?.()
})

const onShare = () => {
  handleShare({
    url: window.location.href,
    title: blog.value?.title,
    text: blog.value?.summary,
  })
}

const onReport = () => {
  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    return
  }
  showReportDialog.value = true
}

const isOwnContent = computed(() => {
  if (!authStore.isAuthenticated || !blog.value?.author?.id) {
    return false
  }
  return authStore.user?.id === blog.value.author.id
})
</script>

<style scoped src="./BlogDetail.prose.css"></style>
