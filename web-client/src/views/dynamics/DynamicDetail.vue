<template>
  <div class="dynamic-detail-page min-h-screen bg-slate-50">
    <div v-loading="loading" class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- 动态内容 -->
      <div v-if="dynamic" class="bg-white rounded-xl shadow-sm border border-slate-200 p-8 mb-6">
        <!-- 返回按钮 -->
        <div class="mb-4">
          <el-button @click="goBack" text>
            <el-icon><ArrowLeft /></el-icon>
            返回
          </el-button>
        </div>

        <!-- 用户信息 -->
        <div class="flex items-center gap-6 text-sm text-slate-500 mb-6 pb-6 border-b border-slate-200">
          <UserInfo 
            :user="dynamic.user" 
            avatar-size="md"
            name-size="base"
            name-class="text-slate-700 font-medium"
            gap="3"
          />
          <span>{{ formatDate(dynamic.created_at) }}</span>
        </div>

        <!-- 动态内容 -->
        <div class="prose prose-slate max-w-none mb-6">
          <p class="text-lg text-slate-800 leading-relaxed whitespace-pre-wrap">{{ dynamic.content }}</p>
        </div>

        <!-- 动态图片 -->
        <div v-if="dynamicImages.length > 0" class="mb-6">
          <div 
            class="grid gap-2"
            :class="{
              'grid-cols-1 max-w-md': dynamicImages.length === 1,
              'grid-cols-2 max-w-lg': dynamicImages.length === 2,
              'grid-cols-3 max-w-xl': dynamicImages.length >= 3
            }"
          >
            <div 
              v-for="(image, index) in dynamicImages" 
              :key="index"
              class="relative aspect-square overflow-hidden rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
              @click="handleImagePreview(index)"
            >
              <img 
                :src="image" 
                :alt="`图片${index + 1}`"
                class="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        <!-- 操作按钮 -->
        <div class="flex items-center justify-between pt-4 border-t border-slate-200">
          <div class="flex items-center gap-4">
            <el-button
              :type="dynamic.is_liked ? 'primary' : 'default'"
              plain
              size="small"
              :icon="dynamic.is_liked ? StarFilled : Star"
              @click="handleLike"
            >
              {{ dynamic.is_liked ? '已点赞' : '点赞' }} ({{ dynamic.like_count || 0 }})
            </el-button>
            
            <el-button
              v-if="isAuthor"
              type="danger"
              plain
              size="small"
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
          />
        </div>
      </div>

      <!-- 评论区 -->
      <div v-if="dynamic" class="mb-6">
        <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-4">
          <h2 class="text-2xl font-semibold font-serif text-slate-800 mb-4">
            {{ comments.length }} 条评论
          </h2>
        </div>

        <!-- 评论项 -->
        <div v-for="comment in comments" :key="comment.id" class="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-4">
          <div class="flex gap-4">
            <UserAvatar :user="comment.user" size="md" />
            <div class="flex-1">
              <div class="flex items-center justify-between mb-2">
                <div class="flex items-center gap-3">
                  <span class="font-medium text-slate-800">{{ comment.user.nickname || comment.user.username }}</span>
                  <span class="text-sm text-slate-500">{{ formatDate(comment.created_at) }}</span>
                </div>
                <div class="flex items-center gap-2">
                  <el-button
                    v-if="isCommentAuthor(comment)"
                    type="danger"
                    plain
                    size="small"
                    @click="handleDeleteComment(comment.id)"
                  >
                    删除
                  </el-button>
                  
                  <!-- 举报按钮 -->
                  <ReportButton
                    content-type="comment"
                    :content-id="comment.id"
                    :author-id="comment.user?.id"
                  />
                </div>
              </div>
              <div class="text-slate-700 leading-relaxed whitespace-pre-wrap">{{ comment.content }}</div>
            </div>
          </div>
        </div>

        <!-- 空状态 -->
        <el-empty
          v-if="comments.length === 0 && !loadingComments"
          description="暂无评论"
          :image-size="150"
        />
        
        <!-- 加载更多 -->
        <div v-if="hasMoreComments" class="text-center mb-4">
          <el-button @click="loadMoreComments" :loading="loadingMoreComments">加载更多评论</el-button>
        </div>
      </div>

      <!-- 评论输入框 -->
      <div v-if="dynamic && authStore.isAuthenticated" class="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 class="text-xl font-semibold font-serif text-slate-800 mb-4">
          发表评论
        </h3>
        
        <el-input
          v-model="commentContent"
          type="textarea"
          :rows="4"
          placeholder="写下你的评论..."
          maxlength="500"
          show-word-limit
          class="mb-4"
        />

        <div class="flex items-center gap-4">
          <el-button
            type="primary"
            :loading="commenting"
            @click="handleComment"
          >
            提交评论
          </el-button>
        </div>
      </div>

      <!-- 未登录提示 -->
      <div v-else-if="dynamic" class="bg-white rounded-xl shadow-sm border border-slate-200 p-6 text-center">
        <p class="text-slate-600 mb-4">登录后即可发表评论</p>
        <el-button type="primary" @click="router.push('/login')">
          立即登录
        </el-button>
      </div>
      
      <!-- 加载中 -->
      <div v-if="loading" class="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <el-skeleton :rows="10" animated />
      </div>
      
      <!-- 未找到 -->
      <div v-if="!loading && !dynamic" class="bg-white rounded-xl shadow-sm border border-slate-200 p-16 text-center">
        <el-empty description="动态不存在或已被删除">
          <el-button type="primary" @click="router.push('/dynamics')">返回动态广场</el-button>
        </el-empty>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ElMessage, ElMessageBox, ElImageViewer } from 'element-plus'
import { ArrowLeft, Star, StarFilled } from '@element-plus/icons-vue'
import UserAvatar from '@/components/common/UserAvatar.vue'
import UserInfo from '@/components/common/UserInfo.vue'
import ShareButton from '@/components/common/ShareButton.vue'
import ReportButton from '@/components/common/ReportButton.vue'
import { getDynamicDetail, getDynamicComments, commentDynamic, deleteComment, deleteDynamic } from '@/api/dynamic'
import { likeDynamic } from '@/api/interaction'
import { followUser } from '@/api/user'
import { isSuccess, getData } from '@/utils/response'
import { getImageUrl } from '@/utils/image'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const dynamic = ref(null)
const comments = ref([])
const loading = ref(false)
const loadingComments = ref(false)
const loadingMoreComments = ref(false)
const commenting = ref(false)

const commentContent = ref('')
const commentPage = ref(1)
const commentPageSize = ref(20)
const totalComments = ref(0)

// 计算属性
const hasMoreComments = computed(() => {
  return comments.value.length < totalComments.value
})

const isAuthor = computed(() => {
  return authStore.user && dynamic.value && authStore.user.id === dynamic.value.user?.id
})

const isCommentAuthor = (comment) => {
  return authStore.user && comment && authStore.user.id === comment.user?.id
}

const dynamicImages = computed(() => {
  if (!dynamic.value || !dynamic.value.images) return []
  return dynamic.value.images.map(img => getImageUrl(img))
})

onMounted(() => {
  loadDynamic()
  loadComments()
})

const loadDynamic = async () => {
  loading.value = true
  try {
    const response = await getDynamicDetail(route.params.id)
    if (isSuccess(response)) {
      dynamic.value = getData(response)
    } else {
      ElMessage.error('动态不存在')
    }
  } catch (error) {
    console.error('加载动态失败:', error)
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

const loadComments = async () => {
  loadingComments.value = true
  try {
    const response = await getDynamicComments(route.params.id, {
      page: commentPage.value,
      page_size: commentPageSize.value
    })
    if (isSuccess(response)) {
      const data = getData(response)
      comments.value = data.items || []
      totalComments.value = data.total || 0
    }
  } catch (error) {
    console.error('加载评论失败:', error)
  } finally {
    loadingComments.value = false
  }
}

const loadMoreComments = async () => {
  loadingMoreComments.value = true
  commentPage.value++
  try {
    const response = await getDynamicComments(route.params.id, {
      page: commentPage.value,
      page_size: commentPageSize.value
    })
    if (isSuccess(response)) {
      const data = getData(response)
      comments.value.push(...(data.items || []))
    }
  } catch (error) {
    console.error('加载更多评论失败:', error)
  } finally {
    loadingMoreComments.value = false
  }
}

const handleComment = async () => {
  if (!commentContent.value.trim()) {
    ElMessage.warning('请输入评论内容')
    return
  }
  
  commenting.value = true
  try {
    const response = await commentDynamic(route.params.id, {
      content: commentContent.value
    })
    if (isSuccess(response)) {
      ElMessage.success('评论成功')
      commentContent.value = ''
      // 重新加载评论
      commentPage.value = 1
      loadComments()
      // 更新动态的评论数
      if (dynamic.value) {
        dynamic.value.comment_count++
      }
    }
  } catch (error) {
    console.error('评论失败:', error)
    ElMessage.error('评论失败')
  } finally {
    commenting.value = false
  }
}

const handleDeleteComment = async (commentId) => {
  try {
    await ElMessageBox.confirm('确定要删除这条评论吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    const response = await deleteComment(commentId)
    if (isSuccess(response)) {
      ElMessage.success('删除成功')
      comments.value = comments.value.filter(c => c.id !== commentId)
      totalComments.value--
      if (dynamic.value) {
        dynamic.value.comment_count--
      }
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除评论失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

const handleLike = async () => {
  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }

  try {
    const response = await likeDynamic(dynamic.value.id)
    if (isSuccess(response)) {
      const data = getData(response)
      dynamic.value.is_liked = data.liked
      if (data.liked) {
        dynamic.value.like_count++
        ElMessage.success('点赞成功')
      } else {
        dynamic.value.like_count--
        ElMessage.success('取消点赞')
      }
    }
  } catch (error) {
    console.error('点赞失败:', error)
    ElMessage.error('操作失败')
  }
}

const handleDeleteDynamic = async () => {
  try {
    await ElMessageBox.confirm('确定要删除这条动态吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const response = await deleteDynamic(dynamic.value.id)
    if (isSuccess(response)) {
      ElMessage.success('删除成功')
      router.push('/dynamics')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除动态失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

const handleImagePreview = (index) => {
  // 使用Element Plus的图片预览
  const viewer = ElImageViewer({
    urlList: dynamicImages.value,
    initialIndex: index,
    hideOnClickModal: true
  })
}

const goBack = () => {
  router.back()
}

const formatDate = (dateString) => {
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
</script>

<style scoped>
/* Prose样式 */
.prose {
  color: #1e293b;
  line-height: 1.8;
}

.prose :deep(p) {
  margin-bottom: 1em;
}

.prose :deep(a) {
  color: #3b82f6;
  text-decoration: none;
}

.prose :deep(a:hover) {
  text-decoration: underline;
}

.prose :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 0.5rem;
}
</style>
