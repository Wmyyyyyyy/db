<template>
  <div class="dynamic-detail-page min-h-screen bg-background pt-20">
    <div v-loading="loading" class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- 动态内容 -->
      <div
        v-if="dynamic"
        class="bg-card rounded-xl shadow-sm border border-border p-8 mb-6 transition-shadow duration-300 ease-in-out hover:shadow-lg"
      >
        <!-- 返回按钮 -->
        <div class="mb-4">
          <el-button @click="goBack" text>
            <el-icon><ArrowLeft /></el-icon>
            返回
          </el-button>
        </div>

        <!-- 用户信息 -->
        <div
          class="flex items-center gap-6 text-sm text-muted-foreground mb-6 pb-6 border-b border-border"
        >
          <UserInfo
            :user="dynamic.user"
            avatar-size="md"
            name-size="base"
            name-class="text-card-foreground font-medium"
            gap="3"
          />
          <span>{{ formatDate(dynamic.created_at) }}</span>
        </div>

        <!-- 动态内容 -->
        <div class="prose prose-slate max-w-none mb-6">
          <p class="text-lg text-foreground leading-relaxed whitespace-pre-wrap">
            {{ dynamic.content }}
          </p>
        </div>

        <!-- 动态图片 -->
        <div v-if="dynamicImages.length > 0" class="mb-6">
          <div
            class="grid gap-2"
            :class="{
              'grid-cols-1 max-w-md': dynamicImages.length === 1,
              'grid-cols-2 max-w-lg': dynamicImages.length === 2,
              'grid-cols-3 max-w-xl': dynamicImages.length >= 3,
            }"
          >
            <div
              v-for="(image, index) in dynamicImages"
              :key="index"
              class="relative aspect-square overflow-hidden rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
              @click="handleImagePreview(index)"
            >
              <OptimizedImage
                :src="image"
                :alt="`图片${index + 1}`"
                image-class="w-full h-full object-cover"
                :lazy-load="true"
                :fetch-priority="index === 0 ? 'high' : 'low'"
              />
            </div>
          </div>
        </div>

        <!-- 操作按钮 -->
        <div class="flex items-center justify-between pt-4 border-t border-border">
          <div class="flex items-center gap-4">
            <el-button
              :type="dynamic.is_liked ? 'primary' : 'default'"
              size="large"
              @click="handleLike"
            >
              <el-icon>
                <component :is="dynamic.is_liked ? StarFilled : Star" />
              </el-icon>
              {{ dynamic.is_liked ? '已点赞' : '点赞' }}
              <span v-if="dynamic.like_count > 0" class="ml-1 text-xs opacity-75">
                ({{ dynamic.like_count }})
              </span>
            </el-button>

            <el-button
              v-if="isAuthor"
              type="danger"
              plain
              size="large"
              @click="handleDeleteDynamic"
            >
              删除
            </el-button>

            <!-- 举报按钮 -->
            <ReportButton
              v-if="dynamic"
              :content-type="'dynamic'"
              :content-id="dynamic.id"
              :author-id="dynamic.user?.id"
            />
          </div>

          <!-- 分享按钮 -->
          <ShareButton
            v-if="dynamic"
            :content-type="'dynamic'"
            :content-id="dynamic.id"
            :slug-text="dynamic.content"
          />
        </div>
      </div>

      <!-- 评论区 -->
      <div
        v-if="dynamic"
        class="bg-card rounded-xl shadow-sm border border-border p-8 transition-shadow duration-300 ease-in-out hover:shadow-lg"
      >
        <DynamicCommentList
          :dynamic-id="dynamic.id"
          @comment-added="handleCommentAdded"
          @comment-deleted="handleCommentDeleted"
        />
      </div>

      <!-- 加载中 -->
      <div v-if="loading" class="bg-card rounded-xl shadow-sm border border-border p-8">
        <el-skeleton :rows="10" animated />
      </div>

      <!-- 未找到 -->
      <div
        v-if="!loading && !dynamic"
        class="bg-card rounded-xl shadow-sm border border-border p-16 text-center"
      >
        <el-empty description="动态不存在或已被删除">
          <el-button type="primary" @click="goToDynamics">返回动态广场</el-button>
        </el-empty>
      </div>
    </div>

    <!-- 图片预览 -->
    <el-image-viewer
      v-if="showImageViewer"
      :url-list="dynamicImages"
      :initial-index="currentImageIndex"
      :hide-on-click-modal="true"
      @close="closeImageViewer"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft, Star, StarFilled } from '@element-plus/icons-vue'
import UserInfo from '@/components/common/UserInfo.vue'
import ShareButton from '@/components/common/ShareButton.vue'
import ReportButton from '@/components/common/ReportButton.vue'
import DynamicCommentList from '@/components/dynamic/DynamicCommentList.vue'
import OptimizedImage from '@/components/common/OptimizedImage.vue'
import { getDynamicDetail, deleteDynamic } from '@/api/dynamic'
import { likeDynamic } from '@/api/interaction'
import { isSuccess, getData } from '@/utils/response'
import { getImageUrl } from '@/utils/image'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const dynamic = ref(null)
const loading = ref(false)
const likeLoading = ref(false)
const deleteLoading = ref(false)

const showImageViewer = ref(false)
const currentImageIndex = ref(0)

const isPageActive = ref(true)
const loadRequestVersion = ref(0)

const isRequestActive = version => {
  return isPageActive.value && loadRequestVersion.value === version
}

const safePush = async target => {
  try {
    await router.push(target)
  } catch (error) {
    const message = String(error?.message || '')
    if (
      error?.name === 'NavigationDuplicated'
      || message.includes('Avoided redundant navigation')
    ) {
      return
    }
    console.error('route navigation failed:', error)
  }
}

const isAuthor = computed(() => {
  return authStore.user && dynamic.value && authStore.user.id === dynamic.value.user?.id
})

const dynamicImages = computed(() => {
  if (!dynamic.value || !dynamic.value.images) return []
  return dynamic.value.images.map(img => getImageUrl(img))
})

const loadDynamic = async () => {
  const dynamicId = Number(route.params.id)
  if (!Number.isFinite(dynamicId) || dynamicId <= 0) {
    dynamic.value = null
    loading.value = false
    return
  }

  const version = ++loadRequestVersion.value
  loading.value = true

  try {
    const response = await getDynamicDetail(dynamicId)
    if (!isRequestActive(version)) return

    if (isSuccess(response)) {
      dynamic.value = getData(response)
    } else {
      dynamic.value = null
      ElMessage.error('动态不存在')
    }
  } catch (error) {
    if (!isRequestActive(version)) return
    dynamic.value = null
    console.error('load dynamic failed:', error)
    ElMessage.error('加载失败')
  } finally {
    if (isRequestActive(version)) {
      loading.value = false
    }
  }
}

watch(
  () => route.params.id,
  () => {
    showImageViewer.value = false
    currentImageIndex.value = 0
    loadDynamic()
  },
  { immediate: true },
)

const handleCommentAdded = () => {
  if (!dynamic.value) return
  dynamic.value.comment_count = (dynamic.value.comment_count || 0) + 1
}

const handleCommentDeleted = () => {
  if (!dynamic.value || dynamic.value.comment_count <= 0) return
  dynamic.value.comment_count -= 1
}

const handleLike = async () => {
  if (likeLoading.value || !dynamic.value) return

  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    await safePush('/login')
    return
  }

  likeLoading.value = true

  try {
    const response = await likeDynamic(dynamic.value.id)
    if (!isPageActive.value) return

    if (isSuccess(response)) {
      const data = getData(response) || {}
      const liked = Boolean(data.liked)
      dynamic.value.is_liked = liked

      const currentCount = Number(dynamic.value.like_count) || 0
      dynamic.value.like_count = liked ? currentCount + 1 : Math.max(0, currentCount - 1)

      ElMessage.success(liked ? '点赞成功' : '已取消点赞')
    }
  } catch (error) {
    if (!isPageActive.value) return
    console.error('like dynamic failed:', error)
    ElMessage.error('操作失败')
  } finally {
    if (isPageActive.value) {
      likeLoading.value = false
    }
  }
}

const handleDeleteDynamic = async () => {
  if (!dynamic.value || deleteLoading.value) return

  try {
    await ElMessageBox.confirm('确定要删除这条动态吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })

    deleteLoading.value = true
    const response = await deleteDynamic(dynamic.value.id)

    if (!isPageActive.value) return

    if (isSuccess(response)) {
      ElMessage.success('删除成功')
      await safePush('/dynamics')
    }
  } catch (error) {
    const reason = String(error || '')
    if (reason !== 'cancel' && reason !== 'close') {
      console.error('delete dynamic failed:', error)
      ElMessage.error('删除失败')
    }
  } finally {
    if (isPageActive.value) {
      deleteLoading.value = false
    }
  }
}

const handleImagePreview = index => {
  currentImageIndex.value = index
  showImageViewer.value = true
}

const closeImageViewer = () => {
  showImageViewer.value = false
}

const goBack = () => {
  if (typeof window !== 'undefined' && window.history.length > 1) {
    router.back()
    return
  }
  safePush('/dynamics')
}

const goToDynamics = () => {
  safePush('/dynamics')
}

const formatDate = dateString => {
  if (!dateString) return ''
  const date = new Date(dateString)
  const now = new Date()
  const diff = now - date

  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`

  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

onUnmounted(() => {
  isPageActive.value = false
  loadRequestVersion.value += 1
})
</script>

<style scoped>
  /* Prose样式 */
  .prose {
    color: var(--foreground);
    line-height: 1.8;
  }

  .prose :deep(p) {
    margin-bottom: 1em;
  }

  .prose :deep(a) {
    color: var(--primary);
    text-decoration: none;
    transition: opacity 0.3s ease-in-out;
  }

  .prose :deep(a:hover) {
    opacity: 0.8;
    text-decoration: underline;
  }

  .prose :deep(img) {
    max-width: 100%;
    height: auto;
    border-radius: var(--radius-md);
  }
</style>
