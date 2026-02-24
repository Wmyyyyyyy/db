<template>
  <div class="dynamic-feed-page min-h-screen bg-background pt-16">
    <div class="container-responsive py-8 md:py-10">
      <!-- 页面标题 -->
      <div class="mb-8">
        <h1 class="text-4xl font-bold font-serif text-foreground mb-2">动态广场</h1>
        <p class="text-lg text-muted-foreground">观心自在，随缘自适</p>
      </div>

      <div class="flex gap-8">
        <!-- 左侧内容区 -->
        <div class="flex-1">
          <!-- 筛选和排序 -->
          <div class="bg-card rounded-xl shadow-sm border border-border p-6 mb-6">
            <div
              class="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between"
            >
              <!-- 筛选标签 -->
              <div class="flex gap-2">
                <el-radio-group v-model="filterType" @change="handleFilterChange">
                  <el-radio-button value="all">全部</el-radio-button>
                  <el-radio-button value="following">关注</el-radio-button>
                </el-radio-group>
              </div>

              <!-- 筛选控件 -->
              <div class="flex gap-2">
                <el-select
                  v-model="dynamicType"
                  placeholder="动态类型"
                  clearable
                  @change="handleTypeChange"
                  style="width: 120px"
                >
                  <el-option label="全部类型" value="" />
                  <el-option label="状态" value="status" />
                  <el-option label="博客" value="blog" />
                  <el-option label="关注" value="follow" />
                </el-select>

                <el-select v-model="sortBy" @change="handleSortChange" style="width: 100px">
                  <el-option label="最新" value="time" />
                  <el-option label="最热" value="hot" />
                </el-select>
              </div>
            </div>
          </div>

          <!-- 发布动态 -->
          <div
            v-if="authStore.isAuthenticated"
            class="bg-card rounded-xl shadow-sm border border-border overflow-hidden mb-6 transition-all duration-300 hover:shadow-md"
          >
            <!-- 输入区域 -->
            <div class="p-6">
              <div class="flex gap-4">
                <UserAvatar :user="authStore.user"
size="lg"
bordered
border-color="primary/20" />
                <div class="flex-1">
                  <el-input
                    v-model="statusContent"
                    type="textarea"
                    :rows="3"
                    placeholder="分享新鲜事..."
                    maxlength="500"
                    show-word-limit
                    class="zen-textarea"
                    :class="{ 'has-content': statusContent.trim() }"
                  />
                </div>
              </div>
            </div>

            <!-- 图片上传组件 -->
            <div class="px-6 pb-4">
              <ImageUpload
                v-model="uploadedImages"
                :max-count="9"
                :max-size="20"
                :compress="true"
                :compress-options="{
                  maxWidth: 2000,
                  maxHeight: 2000,
                  quality: 0.8
                }"
                @upload-progress="handleUploadProgress"
                @upload-success="handleUploadSuccess"
                @upload-error="handleUploadError"
              />
            </div>

            <!-- 操作栏 -->
            <div class="px-6 py-4 bg-muted/20 border-t border-border">
              <div class="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                <!-- 左侧工具栏 -->
                <div class="flex gap-2 items-center flex-wrap">
                  <!-- 可见性选择 -->
                  <div class="flex items-center gap-2">
                    <el-icon class="text-muted-foreground"><View /></el-icon>
                    <el-select
                      v-model="visibility"
                      placeholder="可见性"
                      size="default"
                      style="width: 130px"
                      class="zen-select"
                    >
                      <el-option label="🌍 公开" value="public" />
                      <el-option label="👥 仅关注者" value="followers" />
                      <el-option label="🔒 私密" value="private" />
                    </el-select>
                  </div>
                </div>

                <!-- 右侧发布按钮 -->
                <el-button
                  type="primary"
                  size="large"
                  @click="publishStatus"
                  :loading="publishing"
                  :disabled="!statusContent.trim() && uploadedImages.length === 0"
                  class="zen-publish-button w-full sm:w-auto"
                >
                  <el-icon v-if="!publishing" class="mr-1"><Promotion /></el-icon>
                  <span v-if="publishing">发布中...</span>
                  <span v-else>发布动态</span>
                </el-button>
              </div>
            </div>
          </div>

          <!-- 动态列表 -->
          <div v-loading="loading">
            <DynamicCard
              v-for="dynamic in dynamics"
              :key="dynamic.id"
              :dynamic="dynamic"
              @delete="handleDelete"
              @refresh="loadDynamics"
            />

            <div
              v-if="!loading && dynamics.length === 0"
              class="bg-card rounded-xl shadow-sm border border-border p-16 text-center"
            >
              <el-empty description="暂无动态">
                <template v-if="filterType === 'following' && !authStore.isAuthenticated">
                  <p class="text-slate-500 mb-4">登录后可以查看关注用户的动态</p>
                  <el-button type="primary" @click="goToLogin">立即登录</el-button>
                </template>
                <template v-else-if="filterType === 'following' && authStore.isAuthenticated">
                  <p class="text-slate-500 mb-4">关注一些用户，查看他们的动态吧</p>
                  <el-button type="primary" @click="goToDiscoverUsers">发现用户</el-button>
                </template>
                <template v-else>
                  <p class="text-slate-500 mb-4">还没有人发布动态</p>
                  <el-button
                    v-if="authStore.isAuthenticated"
                    type="primary"
                    @click="statusContent = ''"
                    >发布第一条动态</el-button
                  >
                </template>
              </el-empty>
            </div>

            <div v-if="hasMore && dynamics.length > 0" class="flex justify-center mt-6">
              <el-button @click="loadMore" :loading="loadingMore">加载更多</el-button>
            </div>
          </div>
        </div>

        <!-- 侧边栏 -->
        <div class="hidden lg:block w-80">
          <div class="bg-card rounded-xl shadow-sm border border-border p-6 sticky top-24">
            <h3 class="text-lg font-semibold text-foreground mb-4">动态统计</h3>
            <div class="space-y-4">
              <div class="text-center">
                <div class="text-3xl font-bold text-blue-500">{{ totalDynamics }}</div>
                <div class="text-sm text-slate-500 mt-1">动态总数</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { View, Promotion } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import UserAvatar from '@/components/common/UserAvatar.vue'
import DynamicCard from '@/components/dynamic/DynamicCard.vue'
import ImageUpload from '@/components/upload/ImageUpload.vue'
import { getDynamicFeed, createStatus } from '@/api/dynamic'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'

const router = useRouter()
const authStore = useAuthStore()

const dynamics = ref([])
const loading = ref(false)
const loadingMore = ref(false)
const page = ref(1)
const pageSize = ref(20)
const totalDynamics = ref(0)
const hasMore = ref(true)

const statusContent = ref('')
const uploadedImages = ref([])
const visibility = ref('public')
const publishing = ref(false)

const filterType = ref('all')
const dynamicType = ref('')
const sortBy = ref('time')

const isPageActive = ref(true)
const requestVersion = ref(0)

const isRequestActive = version => {
  return isPageActive.value && requestVersion.value === version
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

const normalizeDynamicItems = items => {
  return Array.isArray(items) ? items : []
}

const loadDynamics = async (isLoadMore = false) => {
  if (isLoadMore) {
    if (loadingMore.value || loading.value || !hasMore.value) return
  } else if (loading.value) {
    return
  }

  const version = ++requestVersion.value

  if (isLoadMore) {
    loadingMore.value = true
  } else {
    loading.value = true
    page.value = 1
  }

  const currentPage = page.value

  try {
    const response = await getDynamicFeed({
      page: currentPage,
      page_size: pageSize.value,
      filter: filterType.value,
      type: dynamicType.value,
      sort: sortBy.value,
    })

    if (!isRequestActive(version)) return

    if (isSuccess(response)) {
      const data = getData(response) || {}
      const incomingItems = normalizeDynamicItems(data.items)

      if (isLoadMore) {
        dynamics.value = [...dynamics.value, ...incomingItems]
      } else {
        dynamics.value = incomingItems
      }

      const total = Number(data.total)
      totalDynamics.value = Number.isFinite(total) && total >= 0 ? total : dynamics.value.length
      hasMore.value = dynamics.value.length < totalDynamics.value
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    if (!isRequestActive(version)) return
    console.error('load dynamics failed:', error)
    ElMessage.error('加载动态失败')
  } finally {
    if (isRequestActive(version)) {
      loading.value = false
      loadingMore.value = false
    }
  }
}

const handleFilterChange = value => {
  if (value === 'following' && !authStore.isAuthenticated) {
    ElMessage.warning('请先登录后查看关注的动态')
    filterType.value = 'all'
    return
  }

  filterType.value = value
  page.value = 1
  hasMore.value = true
  loadDynamics()
}

const handleTypeChange = value => {
  dynamicType.value = value || ''
  page.value = 1
  hasMore.value = true
  loadDynamics()
}

const handleSortChange = value => {
  sortBy.value = value || 'time'
  page.value = 1
  hasMore.value = true
  loadDynamics()
}

const loadMore = () => {
  if (!hasMore.value || loadingMore.value) return
  page.value += 1
  loadDynamics(true)
}

const publishStatus = async () => {
  if (publishing.value) return

  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    await safePush('/login')
    return
  }

  if (!statusContent.value.trim() && uploadedImages.value.length === 0) {
    ElMessage.warning('请输入内容或上传图片')
    return
  }

  publishing.value = true

  try {
    const response = await createStatus({
      content: statusContent.value,
      images: uploadedImages.value,
      visibility: visibility.value,
    })

    if (!isPageActive.value) return

    if (isSuccess(response)) {
      ElMessage.success('发布成功')
      statusContent.value = ''
      uploadedImages.value = []
      visibility.value = 'public'
      page.value = 1
      hasMore.value = true
      await loadDynamics()
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    if (!isPageActive.value) return
    console.error('publish status failed:', error)
    ElMessage.error('发布失败，请重试')
  } finally {
    if (isPageActive.value) {
      publishing.value = false
    }
  }
}

const handleUploadProgress = progress => {
  console.log('upload progress:', progress)
}

const handleUploadSuccess = urls => {
  console.log('upload success:', urls)
  ElMessage.success(`成功上传 ${urls.length} 张图片`)
}

const handleUploadError = error => {
  console.error('upload failed:', error)
  ElMessage.error('图片上传失败，请重试')
}

const handleDelete = dynamicId => {
  dynamics.value = dynamics.value.filter(item => item.id !== dynamicId)
  totalDynamics.value = Math.max(0, totalDynamics.value - 1)
  hasMore.value = dynamics.value.length < totalDynamics.value
}

const goToLogin = () => {
  safePush('/login')
}

const goToDiscoverUsers = () => {
  safePush('/my-following')
}

onMounted(() => {
  loadDynamics()
})

onUnmounted(() => {
  isPageActive.value = false
  requestVersion.value += 1
})
</script>

<style scoped>
/* 禅意文本框 */
.zen-textarea :deep(.el-textarea__inner) {
  border: 2px solid transparent;
  background: hsl(var(--muted) / 0.3);
  transition: all 0.3s ease;
  font-size: 15px;
  line-height: 1.6;
}

.zen-textarea :deep(.el-textarea__inner):focus {
  outline: none;
  border-color: hsl(var(--primary));
  background: hsl(var(--card));
  box-shadow: 0 0 0 3px hsl(var(--primary) / 0.1);
}

.zen-textarea.has-content :deep(.el-textarea__inner) {
  background: hsl(var(--card));
}

/* 禅意选择器 */
.zen-select :deep(.el-input__wrapper) {
  border: 2px solid hsl(var(--border));
  transition: all 0.3s ease;
}

.zen-select :deep(.el-input__wrapper):hover {
  border-color: hsl(var(--primary) / 0.5);
}

/* 发布按钮 */
.zen-publish-button {
  font-weight: 500;
  padding: 12px 32px;
  border-radius: 12px;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px hsl(var(--primary) / 0.2);
}

.zen-publish-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px hsl(var(--primary) / 0.3);
}

.zen-publish-button:active {
  transform: translateY(0);
}
</style>
