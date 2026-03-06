<template>
  <div class="dynamic-card">
    <!-- 用户信息 -->
    <div class="user-info">
      <UserAvatar :user="dynamic.user"
:size="'md'"
:clickable="true"
@click="goToUserProfile()" />
      <div class="user-details">
        <div class="username" @click="goToUserProfile()">
          {{ dynamic.user.nickname || dynamic.user.username }}
        </div>
        <div class="time">{{ formatTime(dynamic.created_at) }}</div>
      </div>
      <el-dropdown v-if="isOwner" class="more-actions" trigger="click">
        <el-icon class="more-icon"><MoreFilled /></el-icon>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item @click="handleDelete">删除</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
      <el-dropdown v-else class="more-actions" trigger="click">
        <el-icon class="more-icon"><MoreFilled /></el-icon>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item @click="handleReport">举报</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>

    <!-- 举报对话框 -->
    <ReportDialog
      v-model:visible="showReportDialog"
      content-type="dynamic"
      :content-id="dynamic.id"
      @success="handleReportSuccess"
    />

    <!-- 动态内容 -->
    <div class="dynamic-content" @click="goToDetail">
      <!-- 状态动态 -->
      <template v-if="dynamic.type === 'status'">
        <p class="text-content">{{ dynamic.content }}</p>
        <div
          v-if="dynamicImages.length > 0"
          class="image-grid"
          :class="`grid-${dynamicImages.length}`"
          @click.stop
        >
          <OptimizedImage
            v-for="(img, index) in dynamicImages"
            :key="index"
            :src="img"
            :sizes="isMobile ? '(max-width: 768px) 50vw, 300px' : '300px'"
            :lazy-load="index >= 3"
            :fetch-priority="index === 0 ? 'high' : 'auto'"
            :alt="`动态图片${index + 1}`"
            class="grid-image"
            @click="handleImagePreview(index)"
          />
        </div>
      </template>

      <!-- 博客动态 -->
      <template v-else-if="dynamic.type === 'blog' && dynamic.content_object_data">
        <div class="action-text">发布了博客</div>
        <div class="content-card" @click="goToBlog(dynamic.content_object_data)">
          <div class="card-title">{{ dynamic.content_object_data.title }}</div>
          <div class="card-summary">{{ dynamic.content_object_data.summary }}</div>
          <OptimizedImage
            v-if="dynamic.content_object_data.cover_image"
            :src="dynamic.content_object_data.cover_image"
            :sizes="isMobile ? '(max-width: 768px) 100vw, 500px' : '500px'"
            :lazy-load="false"
            :fetch-priority="'high'"
            :alt="dynamic.content_object_data.title"
            class="card-cover"
          />
        </div>
      </template>

      <!-- 关注动态 -->
      <template v-else-if="dynamic.type === 'follow' && dynamic.content_object_data">
        <div class="action-text">
          关注了
          <span
            class="highlight-user"
            @click.stop="goToUserProfile(dynamic.content_object_data.id)"
          >
            {{ dynamic.content_object_data.nickname || dynamic.content_object_data.username }}
          </span>
        </div>
      </template>
    </div>

    <!-- 互动区域 -->
    <div class="actions">
      <InteractionButton
        type="like"
        :is-active="dynamic.is_liked || false"
        :count="dynamic.like_count || 0"
        :loading="likeLoading"
        :icon-size="20"
        :show-count="false"
        @click="handleLike"
      />
      <InteractionButton
        type="comment"
        :count="dynamic.comment_count || 0"
        :icon-size="20"
        @click="showCommentDialog = true"
      />
      <InteractionButton
        type="share"
        :icon-size="20"
        @click="handleShare"
      />
    </div>

    <!-- 评论预览 -->
    <div v-if="dynamic.comments && dynamic.comments.length > 0" class="comments-preview">
      <div v-for="comment in dynamic.comments.slice(0, 3)" :key="comment.id" class="comment-item">
        <span class="comment-user">{{ comment.user.nickname || comment.user.username }}:</span>
        <span class="comment-content">{{ comment.content }}</span>
      </div>
      <div v-if="dynamic.comment_count > 3" class="view-more" @click="showCommentDialog = true">
        查看全部{{ dynamic.comment_count }}条评论
      </div>
    </div>

    <!-- 评论对话框 -->
    <el-dialog v-model="showCommentDialog"
title="评论"
width="600px"
@open="handleDialogOpen">
      <div class="comment-input">
        <el-input
          v-model="commentContent"
          type="textarea"
          :rows="3"
          placeholder="写下你的评论..."
          maxlength="500"
          show-word-limit
        />
        <el-button type="primary" @click="handleComment" :loading="commenting">发表</el-button>
      </div>
      <div class="comment-list">
        <div v-for="comment in allComments" :key="comment.id" class="comment-item-full">
          <UserAvatar
            :user="comment.user"
            :size="'sm'"
            :clickable="true"
            @click="goToUserProfile(comment.user?.id)"
          />
          <div class="comment-content-full">
            <div class="comment-user-full">
              {{ comment.user.nickname || comment.user.username }}
            </div>
            <div class="comment-text">{{ comment.content }}</div>
            <div class="comment-time">{{ formatTime(comment.created_at) }}</div>
          </div>
        </div>
      </div>
    </el-dialog>

    <!-- 图片预览 -->
    <el-image-viewer
      v-if="showImageViewer"
      :url-list="dynamicImages"
      :initial-index="imageViewerIndex"
      @close="closeImageViewer"
    />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ElMessage, ElMessageBox, ElImageViewer } from 'element-plus'
import { MoreFilled } from '@element-plus/icons-vue'
import { likeDynamic, commentDynamic, deleteDynamic, getDynamicComments } from '@/api/dynamic'
import { isSuccess, getData } from '@/utils/response'
import { getImageUrl } from '@/utils/image'
import ReportDialog from '@/components/common/ReportDialog.vue'
import UserAvatar from '@/components/common/UserAvatar.vue'
import OptimizedImage from '@/components/common/OptimizedImage.vue'
import InteractionButton from '@/components/common/InteractionButton.vue'
import { toBlogDetailLocation, toDynamicDetailLocation } from '@/utils/semantic-url'

const props = defineProps({
  dynamic: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['refresh', 'delete', 'update'])

const router = useRouter()
const authStore = useAuthStore()

const showCommentDialog = ref(false)
const showReportDialog = ref(false)
const commentContent = ref('')
const commenting = ref(false)
const allComments = ref([])
const showImageViewer = ref(false)
const imageViewerIndex = ref(0)
const likeLoading = ref(false)

const isOwner = computed(() => {
  return authStore.user && authStore.user.id === props.dynamic.user.id
})

// 检测移动端
const isMobile = computed(() => {
  if (typeof window === 'undefined') return false
  return window.innerWidth <= 768
})

// 处理图片URL，将相对路径转换为完整URL
const getFullImageUrl = imageUrl => {
  return getImageUrl(imageUrl)
}

// 处理动态图片列表
const dynamicImages = computed(() => {
  if (!props.dynamic.images || !Array.isArray(props.dynamic.images)) {
    return []
  }
  return props.dynamic.images.map(img => getFullImageUrl(img))
})

const formatTime = time => {
  const date = new Date(time)
  const now = new Date()
  const diff = now - date

  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`

  return date.toLocaleDateString()
}

const goToUserProfile = async userId => {
  // 如果传入了userId，使用传入的；否则使用dynamic.user.id
  const id = userId || props.dynamic.user?.id

  // 确保ID存在且有效
  if (!id || isNaN(id)) {
    console.error('Invalid user ID:', id)
    ElMessage.error('用户信息无效')
    return
  }

  try {
    await router.push(`/user/${id}`)
  } catch (error) {
    console.error('导航到用户主页失败:', error)
  }
}

const goToBlog = async blog => {
  try {
    const target = toBlogDetailLocation(blog)
    if (!target) return
    await router.push(target)
  } catch (error) {
    console.error('导航到博客详情失败:', error)
  }
}

const goToDetail = async () => {
  const target = toDynamicDetailLocation(props.dynamic)
  if (!target) return
  try {
    await router.push(target)
  } catch (error) {
    console.error('导航到动态详情失败:', error)
  }
}

const handleLike = async () => {
  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    return
  }

  likeLoading.value = true
  try {
    const response = await likeDynamic(props.dynamic.id)
    if (isSuccess(response)) {
      const data = getData(response)
      emit('update', {
        ...props.dynamic,
        is_liked: data.liked,
        like_count: data.like_count,
      })
    }
  } catch (error) {
    console.error('点赞失败:', error)
    ElMessage.error('操作失败')
  } finally {
    likeLoading.value = false
  }
}

// 处理分享
const handleShare = () => {
  // 可以后续实现分享功能
  ElMessage.info('分享功能开发中')
}

const handleComment = async () => {
  if (!commentContent.value.trim()) {
    ElMessage.warning('请输入评论内容')
    return
  }

  commenting.value = true
  try {
    const response = await commentDynamic(props.dynamic.id, {
      content: commentContent.value,
    })
    if (isSuccess(response)) {
      ElMessage.success('评论成功')
      commentContent.value = ''
      emit('update', {
        ...props.dynamic,
        comment_count: props.dynamic.comment_count + 1,
      })
      loadComments()
    }
  } finally {
    commenting.value = false
  }
}

const loadComments = async () => {
  const response = await getDynamicComments(props.dynamic.id)
  if (isSuccess(response)) {
    const data = getData(response)
    allComments.value = data.items || []
  }
}

const handleDelete = async () => {
  try {
    await ElMessageBox.confirm('确定要删除这条动态吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })

    const response = await deleteDynamic(props.dynamic.id)
    if (isSuccess(response)) {
      ElMessage.success('删除成功')
      emit('delete', props.dynamic.id)
    }
  } catch {
    // 用户取消
  }
}

// 处理举报
const handleReport = () => {
  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    return
  }
  showReportDialog.value = true
}

// 举报成功回调
const handleReportSuccess = () => {
  ElMessage.success('举报提交成功')
}

// 监听对话框打开，加载评论
const handleDialogOpen = () => {
  if (showCommentDialog.value) {
    loadComments()
  }
}

// 处理图片预览
const handleImagePreview = index => {
  imageViewerIndex.value = index
  showImageViewer.value = true
}

// 关闭图片预览
const closeImageViewer = () => {
  showImageViewer.value = false
}
</script>

<style scoped lang="scss" src="./DynamicCard.scss"></style>
