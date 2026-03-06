<template>
  <div class="dynamic-feed-page min-h-screen bg-background pt-16">
    <div class="container-responsive py-6 md:py-10">
      <PageHeading title="动态广场" subtitle="观心自在，随缘自适" />

      <div class="flex flex-col gap-6 lg:flex-row lg:gap-8">
        <div class="min-w-0 flex-1">
          <section class="feed-toolbar-card mb-6">
            <div class="flex flex-col gap-5">
              <div class="toolbar-header">
                <div class="toolbar-header-content">
                  <p class="toolbar-kicker">动态流</p>
                  <h2 class="toolbar-title">筛选与排序</h2>
                  <p class="toolbar-subtitle">按范围、类型和热度快速切换，移动端也能单手完成操作。</p>
                </div>
                <div class="toolbar-summary">
                  <span class="toolbar-summary-item">{{ activeFilterLabel }}</span>
                  <span class="toolbar-summary-dot" />
                  <span class="toolbar-summary-item">{{ activeTypeLabel }}</span>
                  <span class="toolbar-summary-dot" />
                  <span class="toolbar-summary-item">{{ activeSortLabel }}</span>
                </div>
              </div>

              <div class="toolbar-section">
                <div class="toolbar-section-header">
                  <span class="toolbar-label">范围</span>
                  <span class="toolbar-section-indicator" :class="{ active: filterType !== 'all' }">
                    {{ filterType === 'following' ? '关注' : '全部' }}
                  </span>
                </div>
                <div class="toolbar-pill-group" role="tablist" aria-label="动态范围">
                  <button
                    v-for="option in filterOptions"
                    :key="option.value"
                    type="button"
                    class="toolbar-pill"
                    :class="{ active: filterType === option.value }"
                    @click="handleFilterChange(option.value)"
                  >
                    {{ option.label }}
                  </button>
                </div>
              </div>

              <div class="toolbar-grid">
                <div class="toolbar-section">
                  <div class="toolbar-section-header">
                    <span class="toolbar-label">类型</span>
                    <span v-if="dynamicType" class="toolbar-section-indicator active">
                      {{ dynamicTypeOptions.find(opt => opt.value === dynamicType)?.label }}
                    </span>
                  </div>
                  <div class="toolbar-scroll-row" role="tablist" aria-label="动态类型">
                    <button
                      v-for="option in dynamicTypeOptions"
                      :key="option.value || 'all'"
                      type="button"
                      class="toolbar-chip"
                      :class="{ active: dynamicType === option.value }"
                      @click="handleTypeChange(option.value)"
                    >
                      {{ option.label }}
                    </button>
                  </div>
                </div>

                <div class="toolbar-section">
                  <div class="toolbar-section-header">
                    <span class="toolbar-label">排序</span>
                    <span class="toolbar-section-indicator" :class="{ active: sortBy !== 'time' }">
                      {{ sortOptions.find(opt => opt.value === sortBy)?.label }}
                    </span>
                  </div>
                  <div class="sort-toggle" role="tablist" aria-label="动态排序">
                    <button
                      v-for="option in sortOptions"
                      :key="option.value"
                      type="button"
                      class="sort-toggle-button"
                      :class="{ active: sortBy === option.value }"
                      @click="handleSortChange(option.value)"
                    >
                      <span class="sort-toggle-title">{{ option.label }}</span>
                      <span class="sort-toggle-description">{{ option.description }}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section
            v-if="authStore.isAuthenticated"
            ref="composerSectionRef"
            class="composer-card mb-6"
          >
            <div class="composer-shell">
              <div class="composer-header">
                <div class="flex min-w-0 flex-1 items-start gap-3 md:gap-4">
                  <UserAvatar :user="authStore.user" size="lg" bordered border-color="primary/20" />
                  <div class="min-w-0 flex-1">
                    <div class="composer-header-main">
                      <div>
                        <h2 class="composer-title">发布动态</h2>
                        <p class="composer-subtitle">
                          {{ composerSubtitle }}
                        </p>
                      </div>
                      <div class="composer-metrics">
                        <span class="composer-metric">{{ contentLength }}/500 字</span>
                        <span class="composer-metric">{{ uploadedImages.length }}/9 张图</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="composer-body">
                <el-input
                  v-model="statusContent"
                  type="textarea"
                  :rows="3"
                  placeholder="分享此刻的想法、见闻或一张让你想记录下来的图片"
                  maxlength="500"
                  class="zen-textarea"
                  :class="{ 'has-content': statusContent.trim() }"
                />
              </div>

              <div class="composer-upload-panel">
                <div class="composer-section-head">
                  <div>
                    <h3 class="composer-section-title">配图</h3>
                    <p class="composer-section-copy">
                      支持连续上传和移动端直接追加图片，首屏保持清晰反馈。
                    </p>
                  </div>
                  <div class="composer-upload-status" :class="{ active: uploadState.active }">
                    <template v-if="uploadState.active">
                      <span class="composer-upload-status-text">{{ uploadState.activeUploadCount }} 张上传中</span>
                      <span class="composer-upload-status-percent">{{ uploadState.percentage }}%</span>
                    </template>
                    <template v-else>
                      <span class="composer-upload-status-text">{{ uploadedImages.length }} 张已就绪</span>
                    </template>
                  </div>
                </div>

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

              <div class="composer-footer">
                <div class="composer-visibility-panel">
                  <div class="composer-visibility-header">
                    <span class="composer-label">可见范围</span>
                    <span class="composer-visibility-badge">{{ activeVisibilityLabel }}</span>
                  </div>
                  <div class="visibility-grid" role="tablist" aria-label="动态可见范围">
                    <button
                      v-for="option in visibilityOptions"
                      :key="option.value"
                      type="button"
                      class="visibility-option"
                      :class="{ active: visibility === option.value }"
                      @click="visibility = option.value"
                    >
                      <span class="visibility-title">{{ option.label }}</span>
                      <span class="visibility-description">{{ option.description }}</span>
                    </button>
                  </div>
                </div>

                <div class="composer-actions">
                  <p class="composer-helper-text">
                    {{ publishHelperText }}
                  </p>
                  <el-button
                    type="primary"
                    size="large"
                    class="zen-publish-button"
                    :loading="publishing"
                    :disabled="!canPublish || uploadState.active"
                    @click="publishStatus"
                  >
                    <el-icon v-if="!publishing" class="mr-1"><Promotion /></el-icon>
                    <span>{{ publishing ? '发布中...' : '发布动态' }}</span>
                  </el-button>
                </div>
              </div>
            </div>
          </section>

          <section v-if="publishFeedback.visible" class="publish-feedback-card mb-6">
            <div class="publish-feedback-content">
              <div class="publish-feedback-main">
                <div class="publish-feedback-icon" :class="publishFeedback.reviewing ? 'reviewing' : 'success'">
                  <el-icon v-if="!publishFeedback.reviewing"><Check /></el-icon>
                  <el-icon v-else><Clock /></el-icon>
                </div>
                <span class="publish-feedback-badge" :class="publishFeedback.reviewing ? 'reviewing' : 'success'">
                  {{ publishFeedback.reviewing ? '已提交审核' : '发布成功' }}
                </span>
                <h3 class="publish-feedback-title">{{ publishFeedback.title }}</h3>
                <p class="publish-feedback-description">{{ publishFeedback.description }}</p>
              </div>
              <div class="publish-feedback-actions">
                <el-button
                  v-if="publishFeedback.dynamic"
                  type="primary"
                  plain
                  @click="viewPublishedDynamic"
                >
                  查看动态
                </el-button>
                <el-button text @click="dismissPublishFeedback">
                  继续发布
                </el-button>
              </div>
            </div>
          </section>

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
              class="bg-card rounded-xl shadow-sm border border-border p-8 md:p-16 text-center"
            >
              <el-empty description="暂无动态">
                <template v-if="filterType === 'following' && !authStore.isAuthenticated">
                  <p class="text-muted-foreground mb-4">登录后可以查看关注用户的动态</p>
                  <el-button type="primary" @click="goToLogin">立即登录</el-button>
                </template>
                <template v-else-if="filterType === 'following' && authStore.isAuthenticated">
                  <p class="text-muted-foreground mb-4">关注一些用户，查看他们的动态吧</p>
                  <el-button type="primary" @click="goToDiscoverUsers">发现用户</el-button>
                </template>
                <template v-else>
                  <p class="text-muted-foreground mb-4">还没有人发布动态</p>
                  <el-button
                    v-if="authStore.isAuthenticated"
                    type="primary"
                    @click="focusComposer"
                  >
                    发布第一条动态
                  </el-button>
                </template>
              </el-empty>
            </div>

            <div v-if="hasMore && dynamics.length > 0" class="flex justify-center mt-6">
              <el-button @click="loadMore" :loading="loadingMore">加载更多</el-button>
            </div>
          </div>
        </div>

        <aside class="hidden lg:block w-80">
          <div class="bg-card rounded-xl shadow-sm border border-border p-6 sticky top-24">
            <h3 class="text-lg font-semibold text-foreground mb-4">动态统计</h3>
            <div class="space-y-4">
              <div class="text-center">
                <div class="text-3xl font-bold text-primary">{{ totalDynamics }}</div>
                <div class="text-sm text-muted-foreground mt-1">当前筛选下的动态数</div>
              </div>
              <div class="sidebar-tip-card">
                <p class="sidebar-tip-title">发布建议</p>
                <p class="sidebar-tip-copy">文字和图片组合更容易被关注，公开动态也会直接出现在广场中。</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Promotion, Check, Clock } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import UserAvatar from '@/components/common/UserAvatar.vue'
import PageHeading from '@/components/common/PageHeading.vue'
import DynamicCard from '@/components/dynamic/DynamicCard.vue'
import ImageUpload from '@/components/upload/ImageUpload.vue'
import { getDynamicFeed, createStatus } from '@/api/dynamic'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'
import { toDynamicDetailLocation } from '@/utils/semantic-url'

const router = useRouter()
const authStore = useAuthStore()

const filterOptions = [
  { label: '全部', value: 'all' },
  { label: '关注', value: 'following' },
]

const dynamicTypeOptions = [
  { label: '全部类型', value: '' },
  { label: '状态', value: 'status' },
  { label: '博客', value: 'blog' },
  { label: '关注', value: 'follow' },
]

const sortOptions = [
  { label: '最新', value: 'time', description: '按发布时间' },
  { label: '最热', value: 'hot', description: '优先热门互动' },
]

const visibilityOptions = [
  { label: '公开', value: 'public', description: '所有人可见' },
  { label: '仅关注者', value: 'followers', description: '关注你的人可见' },
  { label: '私密', value: 'private', description: '仅自己可见' },
]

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

const uploadState = ref({
  active: false,
  activeUploadCount: 0,
  percentage: 0,
})

const publishFeedback = ref({
  visible: false,
  reviewing: false,
  title: '',
  description: '',
  dynamic: null,
})

const composerSectionRef = ref(null)
const isPageActive = ref(true)
const requestVersion = ref(0)

const contentLength = computed(() => statusContent.value.trim().length)
const canPublish = computed(() => Boolean(statusContent.value.trim() || uploadedImages.value.length))
const activeFilterLabel = computed(
  () => filterOptions.find(option => option.value === filterType.value)?.label || '全部',
)
const activeTypeLabel = computed(
  () => dynamicTypeOptions.find(option => option.value === dynamicType.value)?.label || '全部类型',
)
const activeSortLabel = computed(
  () => sortOptions.find(option => option.value === sortBy.value)?.label || '最新',
)
const activeVisibilityLabel = computed(
  () => visibilityOptions.find(option => option.value === visibility.value)?.label || '公开',
)
const composerSubtitle = computed(() => {
  if (uploadState.value.active) {
    return `正在上传 ${uploadState.value.activeUploadCount} 张图片，完成后即可发布`
  }

  if (uploadedImages.value.length > 0) {
    return `当前选择 ${activeVisibilityLabel.value}，已准备 ${uploadedImages.value.length} 张图片`
  }

  return `当前选择 ${activeVisibilityLabel.value}，支持纯文字或图文动态`
})
const publishHelperText = computed(() => {
  if (uploadState.value.active) return '图片还在上传中，完成后再发布会更稳妥。'
  if (!canPublish.value) return '输入文字或添加图片后即可发布。'
  return '发布后会根据可见范围展示给对应用户。'
})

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

const focusComposer = async () => {
  await nextTick()
  composerSectionRef.value?.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
  })
}

const resetComposer = () => {
  statusContent.value = ''
  uploadedImages.value = []
  visibility.value = 'public'
  uploadState.value = {
    active: false,
    activeUploadCount: 0,
    percentage: 0,
  }
}

const updatePublishFeedback = ({ reviewing, dynamic, message, imageCount }) => {
  publishFeedback.value = {
    visible: true,
    reviewing,
    dynamic,
    title: reviewing ? '内容已提交，等待审核通过后展示' : '你的动态已经准备好了',
    description: reviewing
      ? message || '审核通过后会自动展示到对应范围。'
      : `已按“${activeVisibilityLabel.value}”发布${imageCount > 0 ? `，包含 ${imageCount} 张图片` : ''}。`,
  }
}

const dismissPublishFeedback = async () => {
  publishFeedback.value.visible = false
  await focusComposer()
}

const viewPublishedDynamic = async () => {
  const target = toDynamicDetailLocation(publishFeedback.value.dynamic)
  if (!target) return
  await safePush(target)
}

const matchesCurrentFeed = dynamic => {
  if (!dynamic || dynamic.type !== 'status') return false
  if (dynamicType.value && dynamic.type !== dynamicType.value) return false

  if (filterType.value === 'following') {
    return ['public', 'followers'].includes(dynamic.visibility)
  }

  return dynamic.visibility === 'public'
}

const prependDynamicToFeed = dynamic => {
  const exists = dynamics.value.some(item => item.id === dynamic.id)
  dynamics.value = [dynamic, ...dynamics.value.filter(item => item.id !== dynamic.id)]
  if (!exists) {
    totalDynamics.value += 1
  }
  hasMore.value = dynamics.value.length < totalDynamics.value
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
  if (value === filterType.value) return

  if (value === 'following' && !authStore.isAuthenticated) {
    ElMessage.warning('请先登录后查看关注的动态')
    return
  }

  filterType.value = value
  page.value = 1
  hasMore.value = true
  loadDynamics()
}

const handleTypeChange = value => {
  if ((value || '') === dynamicType.value) return
  dynamicType.value = value || ''
  page.value = 1
  hasMore.value = true
  loadDynamics()
}

const handleSortChange = value => {
  if ((value || 'time') === sortBy.value) return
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

  if (uploadState.value.active) {
    ElMessage.warning('图片仍在上传，请稍后再发布')
    return
  }

  if (!statusContent.value.trim() && uploadedImages.value.length === 0) {
    ElMessage.warning('请输入内容或上传图片')
    return
  }

  publishing.value = true
  const imageCount = uploadedImages.value.length

  try {
    const response = await createStatus({
      content: statusContent.value,
      images: uploadedImages.value,
      visibility: visibility.value,
    })

    if (!isPageActive.value) return

    if (isSuccess(response)) {
      const createdDynamic = getData(response)
      const reviewing = String(response?.message || '').includes('审核')

      if (createdDynamic && matchesCurrentFeed(createdDynamic)) {
        if (sortBy.value === 'time') {
          prependDynamicToFeed(createdDynamic)
        } else {
          await loadDynamics()
        }
      }

      updatePublishFeedback({
        reviewing,
        dynamic: createdDynamic,
        message: response?.message,
        imageCount,
      })
      resetComposer()
      await focusComposer()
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
  uploadState.value = {
    active: Boolean(progress?.active),
    activeUploadCount: Number(progress?.activeUploadCount || 0),
    percentage: Number(progress?.percentage || 0),
  }
}

const handleUploadSuccess = () => {
  uploadState.value = {
    active: false,
    activeUploadCount: 0,
    percentage: 100,
  }
}

const handleUploadError = error => {
  console.error('upload failed:', error)
  uploadState.value = {
    active: false,
    activeUploadCount: 0,
    percentage: 0,
  }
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
.feed-toolbar-card,
.composer-card,
.publish-feedback-card {
  border: 1px solid hsl(var(--border));
  border-radius: 24px;
  background:
    radial-gradient(circle at top right, hsl(var(--primary) / 0.08), transparent 32%),
    linear-gradient(180deg, hsl(var(--card)), hsl(var(--card)));
  box-shadow: 0 20px 45px hsl(var(--foreground) / 0.06);
}

.feed-toolbar-card {
  padding: 1.25rem;
}

.toolbar-kicker {
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: hsl(var(--primary));
}

.toolbar-title {
  margin-top: 0.35rem;
  font-size: 1.25rem;
  font-weight: 700;
  color: hsl(var(--foreground));
}

.toolbar-subtitle {
  margin-top: 0.35rem;
  color: hsl(var(--muted-foreground));
  font-size: 0.9375rem;
  line-height: 1.6;
}

.toolbar-header {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.toolbar-header-content {
  flex: 1;
}

.toolbar-summary {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  border-radius: 999px;
  background: hsl(var(--muted) / 0.65);
  color: hsl(var(--muted-foreground));
  font-size: 0.875rem;
  font-weight: 600;
}

.toolbar-summary-item {
  font-weight: 600;
}

.toolbar-summary-dot {
  width: 4px;
  height: 4px;
  border-radius: 999px;
  background: hsl(var(--primary) / 0.5);
  flex-shrink: 0;
}

.toolbar-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.toolbar-section-indicator {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 0.625rem;
  border-radius: 999px;
  background: hsl(var(--muted) / 0.5);
  color: hsl(var(--muted-foreground));
  font-size: 0.75rem;
  font-weight: 600;
  transition: all 0.2s ease;
}

.toolbar-section-indicator.active {
  background: hsl(var(--primary) / 0.15);
  color: hsl(var(--primary));
}

.toolbar-grid {
  display: grid;
  gap: 1rem;
}

.toolbar-section {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.toolbar-label,
.composer-label {
  font-size: 0.875rem;
  font-weight: 600;
  color: hsl(var(--foreground));
}

.toolbar-pill-group,
.toolbar-scroll-row {
  display: flex;
  gap: 0.625rem;
}

.toolbar-scroll-row {
  overflow-x: auto;
  padding-bottom: 0.25rem;
  scrollbar-width: none;
}

.toolbar-scroll-row::-webkit-scrollbar {
  display: none;
}

.toolbar-pill,
.toolbar-chip,
.sort-toggle-button,
.visibility-option {
  border: 1px solid hsl(var(--border));
  color: hsl(var(--muted-foreground));
  background: hsl(var(--card));
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    color 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease;
}

.toolbar-pill,
.toolbar-chip {
  min-height: 44px;
  padding: 0.75rem 1rem;
  border-radius: 999px;
  font-size: 0.9375rem;
  font-weight: 600;
  white-space: nowrap;
}

.toolbar-pill.active,
.toolbar-chip.active,
.sort-toggle-button.active,
.visibility-option.active {
  border-color: hsl(var(--primary));
  background: hsl(var(--primary) / 0.12);
  color: hsl(var(--primary));
  box-shadow: 0 10px 24px hsl(var(--primary) / 0.12);
}

.sort-toggle {
  display: grid;
  gap: 0.75rem;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.sort-toggle-button,
.visibility-option {
  min-height: 72px;
  padding: 0.875rem 1rem;
  border-radius: 18px;
  text-align: left;
}

.sort-toggle-title,
.visibility-title {
  display: block;
  font-size: 0.9375rem;
  font-weight: 700;
  color: hsl(var(--foreground));
}

.sort-toggle-description,
.visibility-description {
  display: block;
  margin-top: 0.25rem;
  font-size: 0.8125rem;
  line-height: 1.45;
  color: hsl(var(--muted-foreground));
}

.composer-shell {
  padding: 1.25rem;
}

.composer-header,
.composer-body,
.composer-upload-panel {
  padding-bottom: 1.25rem;
  margin-bottom: 1.25rem;
  border-bottom: 1px solid hsl(var(--border));
}

.composer-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: hsl(var(--foreground));
}

.composer-subtitle {
  margin-top: 0.35rem;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: hsl(var(--muted-foreground));
}

.composer-header-main {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.composer-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.composer-metric {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
  padding: 0 0.75rem;
  border-radius: 999px;
  background: hsl(var(--muted) / 0.8);
  color: hsl(var(--muted-foreground));
  font-size: 0.75rem;
  font-weight: 600;
}

.composer-section-head {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.composer-section-title {
  font-size: 1rem;
  font-weight: 700;
  color: hsl(var(--foreground));
}

.composer-section-copy {
  margin-top: 0.25rem;
  color: hsl(var(--muted-foreground));
  font-size: 0.875rem;
  line-height: 1.6;
}

.composer-upload-status {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  min-height: 40px;
  padding: 0 0.875rem;
  border-radius: 999px;
  background: hsl(var(--muted) / 0.7);
  color: hsl(var(--muted-foreground));
  font-size: 0.8125rem;
  font-weight: 600;
}

.composer-upload-status.active {
  background: hsl(var(--primary) / 0.12);
  color: hsl(var(--primary));
}

.composer-upload-status-text {
  font-weight: 600;
}

.composer-upload-status-percent {
  font-weight: 700;
  color: hsl(var(--primary));
}

.composer-visibility-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.composer-visibility-badge {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 0.625rem;
  border-radius: 999px;
  background: hsl(var(--primary) / 0.15);
  color: hsl(var(--primary));
  font-size: 0.75rem;
  font-weight: 600;
}

.composer-footer {
  display: grid;
  gap: 1.25rem;
}

.visibility-grid {
  display: grid;
  gap: 0.75rem;
  margin-top: 0.75rem;
}

.composer-actions {
  display: grid;
  gap: 0.875rem;
  align-items: center;
}

.composer-helper-text {
  color: hsl(var(--muted-foreground));
  font-size: 0.875rem;
  line-height: 1.6;
}

.publish-feedback-card {
  padding: 1.125rem 1.25rem;
}

.publish-feedback-content {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.publish-feedback-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 999px;
  font-size: 1.5rem;
}

.publish-feedback-icon.success {
  background: hsl(var(--success) / 0.15);
  color: hsl(var(--success));
}

.publish-feedback-icon.reviewing {
  background: hsl(var(--warning) / 0.15);
  color: hsl(var(--warning));
}

.publish-feedback-badge {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
  padding: 0 0.875rem;
  border-radius: 999px;
  font-size: 0.8125rem;
  font-weight: 700;
}

.publish-feedback-badge.success {
  background: hsl(var(--success) / 0.12);
  color: hsl(var(--success));
}

.publish-feedback-badge.reviewing {
  background: hsl(var(--warning) / 0.12);
  color: hsl(var(--warning));
}

.publish-feedback-title {
  margin-top: 0.875rem;
  font-size: 1.0625rem;
  font-weight: 700;
  color: hsl(var(--foreground));
}

.publish-feedback-description {
  margin-top: 0.4rem;
  color: hsl(var(--muted-foreground));
  line-height: 1.6;
}

.publish-feedback-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.sidebar-tip-card {
  padding: 1rem;
  border-radius: 18px;
  background: hsl(var(--muted) / 0.55);
}

.sidebar-tip-title {
  font-size: 0.9375rem;
  font-weight: 700;
  color: hsl(var(--foreground));
}

.sidebar-tip-copy {
  margin-top: 0.45rem;
  font-size: 0.875rem;
  line-height: 1.6;
  color: hsl(var(--muted-foreground));
}

.zen-textarea :deep(.el-textarea__inner) {
  min-height: 132px;
  border: 2px solid transparent;
  border-radius: 18px;
  background: hsl(var(--muted) / 0.3);
  transition: all 0.25s ease;
  font-size: 1rem;
  line-height: 1.7;
  padding: 1rem 1rem 2.25rem;
}

.zen-textarea :deep(.el-textarea__inner):focus {
  outline: none;
  border-color: hsl(var(--primary));
  background: hsl(var(--card));
  box-shadow: 0 0 0 4px hsl(var(--primary) / 0.1);
}

.zen-textarea.has-content :deep(.el-textarea__inner) {
  background: hsl(var(--card));
}

.zen-publish-button {
  width: 100%;
  min-height: 48px;
  font-weight: 600;
  border-radius: 16px;
  box-shadow: 0 10px 24px hsl(var(--primary) / 0.18);
}

.toolbar-pill:hover,
.toolbar-chip:hover,
.sort-toggle-button:hover,
.visibility-option:hover,
.zen-publish-button:hover {
  transform: translateY(-1px);
}

.toolbar-pill:focus-visible,
.toolbar-chip:focus-visible,
.sort-toggle-button:focus-visible,
.visibility-option:focus-visible {
  outline: 2px solid hsl(var(--primary));
  outline-offset: 2px;
}

@media (min-width: 768px) {
  .feed-toolbar-card,
  .composer-shell,
  .publish-feedback-card {
    padding: 1.5rem;
  }

  .toolbar-header {
    flex-direction: row;
    align-items: flex-start;
    justify-content: space-between;
  }

  .toolbar-grid,
  .composer-footer,
  .visibility-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .composer-section-head,
  .publish-feedback-content {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }

  .composer-actions {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .zen-publish-button {
    width: auto;
    min-width: 144px;
  }

  .composer-header-main {
    flex-direction: row;
    align-items: flex-start;
    justify-content: space-between;
  }

  .composer-visibility-header {
    margin-bottom: 0.5rem;
  }
}

@media (max-width: 767px) {
  .feed-toolbar-card,
  .composer-shell,
  .publish-feedback-card {
    border-radius: 20px;
    padding: 1rem;
  }

  .toolbar-header {
    gap: 0.75rem;
  }

  .toolbar-summary {
    width: 100%;
    justify-content: center;
  }

  .toolbar-pill-group {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .composer-metrics {
    justify-content: flex-start;
  }

  .publish-feedback-actions :deep(.el-button),
  .composer-actions :deep(.el-button) {
    width: 100%;
    min-height: 48px;
    font-size: 1rem;
    font-weight: 600;
  }

  .visibility-grid {
    grid-template-columns: 1fr;
  }

  .visibility-option {
    min-height: 64px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .toolbar-pill,
  .toolbar-chip,
  .sort-toggle-button,
  .visibility-option,
  .zen-publish-button,
  .zen-textarea :deep(.el-textarea__inner) {
    transition: none;
  }
}
</style>
