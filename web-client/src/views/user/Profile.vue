<template>
  <div class="profile-page min-h-screen bg-background pt-16">
    <div class="container-responsive py-6 md:py-8">
      <!-- 加载状态 -->
      <div v-if="loading" class="flex justify-center items-center py-20">
        <el-icon class="is-loading text-4xl text-primary">
          <Loading />
        </el-icon>
      </div>

      <!-- 用户信息 -->
      <div v-else-if="userProfile" class="space-y-6">
        <!-- 用户头部信息 -->
        <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8">
          <div class="flex flex-col md:flex-row items-start md:items-center gap-6">
            <!-- 头像 -->
            <UserAvatar
              :user="userProfile"
              size="2xl"
              bordered
              border-color="slate-100"
              :clickable="false"
            />

            <!-- 用户信息 -->
            <div class="flex-1">
              <div class="flex items-center gap-3 mb-2">
                <h1 class="text-3xl font-semibold font-serif text-slate-800">
                  {{ userProfile.nickname || userProfile.username }}
                </h1>
                <span class="text-sm text-slate-500">@{{ userProfile.username }}</span>
              </div>

              <p v-if="userProfile.bio" class="text-base text-slate-600 leading-relaxed mb-4">
                {{ userProfile.bio }}
              </p>

              <div class="flex items-center gap-6 text-sm text-slate-500">
                <span>
                  <el-icon class="mr-1"><Calendar /></el-icon>
                  加入于 {{ formatDate(userProfile.created_at) }}
                </span>
              </div>
            </div>

            <!-- 关注按钮（如果不是当前用户） -->
            <div v-if="!isCurrentUser" class="flex-shrink-0">
              <el-button
                v-if="!isFollowing"
                type="primary"
                @click="handleFollow"
                :loading="followLoading"
              >
                关注
              </el-button>
              <el-button v-else @click="handleUnfollow" :loading="followLoading"> 已关注 </el-button>
            </div>

            <!-- 编辑按钮（如果是当前用户） -->
            <div v-else class="flex-shrink-0">
              <el-button @click="goToSettings">
                <el-icon class="mr-1"><Edit /></el-icon>
                编辑资料
              </el-button>
            </div>
          </div>

          <!-- 统计信息 -->
          <div class="flex gap-8 mt-6 pt-6 border-t border-slate-200">
            <div class="text-center">
              <div class="text-2xl font-semibold text-slate-800">
                {{ userProfile.stats?.post_count || 0 }}
              </div>
              <div class="text-sm text-slate-500 mt-1">文章</div>
            </div>
            <div class="text-center cursor-pointer hover:text-primary" @click="showFollowers">
              <div class="text-2xl font-semibold text-slate-800">
                {{ userProfile.stats?.follower_count || 0 }}
              </div>
              <div class="text-sm text-slate-500 mt-1">粉丝</div>
            </div>
            <div class="text-center cursor-pointer hover:text-primary" @click="showFollowing">
              <div class="text-2xl font-semibold text-slate-800">
                {{ userProfile.stats?.following_count || 0 }}
              </div>
              <div class="text-sm text-slate-500 mt-1">关注</div>
            </div>
          </div>
        </div>

        <!-- 标签页 -->
        <el-tabs v-model="activeTab" class="profile-tabs">
          <el-tab-pane label="文章" name="blogs">
            <!-- 博客列表 -->
            <div v-if="blogsLoading" class="flex justify-center py-10">
              <el-icon class="is-loading text-2xl text-primary">
                <Loading />
              </el-icon>
            </div>

            <div v-else-if="blogs.length > 0" class="space-y-4">
              <div
                v-for="blog in blogs"
                :key="blog.id"
                class="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow duration-200 cursor-pointer"
                @click="goToBlog(blog.id)"
              >
                <h3 class="text-xl font-semibold font-serif text-slate-800 mb-2 hover:text-primary">
                  {{ blog.title }}
                </h3>
                <p v-if="blog.summary" class="text-base text-slate-600 leading-relaxed mb-4">
                  {{ blog.summary }}
                </p>
                <div class="flex items-center gap-4 text-sm text-slate-500">
                  <span>
                    <el-icon class="mr-1"><View /></el-icon>
                    {{ blog.view_count }}
                  </span>
                  <span>
                    <el-icon class="mr-1"><ChatDotRound /></el-icon>
                    {{ blog.comment_count }}
                  </span>
                  <span>
                    <el-icon class="mr-1"><Star /></el-icon>
                    {{ blog.collection_count }}
                  </span>
                  <span class="ml-auto">{{ formatDate(blog.published_at) }}</span>
                </div>
              </div>

              <!-- 分页 -->
              <div class="flex justify-center mt-6">
                <el-pagination
                  v-model:current-page="currentPage"
                  :page-size="pageSize"
                  :total="totalBlogs"
                  layout="prev, pager, next"
                  @current-change="handlePageChange"
                />
              </div>
            </div>

            <el-empty v-else description="暂无文章" />
          </el-tab-pane>

          <el-tab-pane label="动态" name="dynamics">
            <!-- 动态列表 -->
            <div v-if="dynamicsLoading" class="flex justify-center py-10">
              <el-icon class="is-loading text-2xl text-primary">
                <Loading />
              </el-icon>
            </div>

            <div v-else-if="dynamics.length > 0" class="space-y-4">
              <DynamicCard
                v-for="dynamic in dynamics"
                :key="dynamic.id"
                :dynamic="dynamic"
                @delete="handleDynamicDelete"
                @refresh="loadUserDynamics"
              />

              <div v-if="hasMoreDynamics" class="text-center py-4">
                <el-button @click="loadMoreDynamics" :loading="loadingMoreDynamics">
                  加载更多
                </el-button>
              </div>
            </div>

            <el-empty v-else description="暂无动态" />
          </el-tab-pane>
        </el-tabs>
      </div>

      <!-- 错误状态 -->
      <div v-else class="text-center py-20">
        <el-empty description="用户不存在" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Calendar, Edit, View, ChatDotRound, Star, Loading } from '@element-plus/icons-vue'
import { userApi } from '@/api/user'
import { interactionApi } from '@/api/interaction'
import { useAuthStore } from '@/stores/auth'
import UserAvatar from '@/components/common/UserAvatar.vue'
import DynamicCard from '@/components/dynamic/DynamicCard.vue'
import { getUserDynamics } from '@/api/dynamic'
import { isSuccess, getData } from '@/utils/response'
import request from '@/utils/request'
import { useEnhancedInteraction } from '@/composables/useEnhancedInteraction'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const enhancedInteraction = useEnhancedInteraction()

// 状态
const loading = ref(true)
const userProfile = ref(null)
const activeTab = ref('blogs')
const blogs = ref([])
const blogsLoading = ref(false)
const currentPage = ref(1)
const pageSize = ref(20)
const totalBlogs = ref(0)
const followLoading = ref(false)
const isFollowing = ref(false)

// 根据用户信息更新页面标题
watch(
  userProfile,
  newUser => {
    const baseTitle = '静心启慧'
    const username = newUser?.username || '用户'
    document.title = `${username}的主页 - ${baseTitle}`
  },
  { immediate: true },
)

// 动态相关状态
const dynamics = ref([])
const dynamicsLoading = ref(false)
const dynamicsPage = ref(1)
const dynamicsPageSize = ref(20)
const totalDynamics = ref(0)
const hasMoreDynamics = ref(true)
const loadingMoreDynamics = ref(false)

// 计算属性
const userId = computed(() => parseInt(route.params.id))
const isCurrentUser = computed(() => {
  return authStore.user && authStore.user.id === userId.value
})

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

// 加载用户信息
const loadUserProfile = async () => {
  try {
    loading.value = true
    const response = await userApi.getUserProfile(userId.value)

    userProfile.value = response.data
    // 从后端响应中获取关注状态
    isFollowing.value = response.data.is_following || false
  } catch (error) {
    console.error('[Profile] 加载用户信息失败:', error)
    ElMessage.error('加载用户信息失败')
  } finally {
    loading.value = false
  }
}

// 加载用户博客
const loadUserBlogs = async () => {
  try {
    blogsLoading.value = true
    const response = await userApi.getUserBlogs(userId.value, {
      page: currentPage.value,
      page_size: pageSize.value,
    })
    blogs.value = response.data.items
    totalBlogs.value = response.data.total
  } catch (error) {
    console.error('加载博客列表失败:', error)
    ElMessage.error('加载博客列表失败')
  } finally {
    blogsLoading.value = false
  }
}

// 处理分页
const handlePageChange = page => {
  currentPage.value = page
  loadUserBlogs()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// 关注用户
const handleFollow = async () => {
  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    router.push({ name: 'Login', query: { redirect: route.fullPath } })
    return
  }

  try {
    followLoading.value = true
    await enhancedInteraction.follow(userId.value, {
      is_following: isFollowing.value,
      follow_id: userProfile.value?.follow_id || null,
    })
    isFollowing.value = true
    if (userProfile.value.stats) {
      userProfile.value.stats.follower_count++
    }
    ElMessage.success('关注成功')
  } catch (error) {
    console.error('关注失败:', error)
    ElMessage.error(error.response?.data?.message || '关注失败')
  } finally {
    followLoading.value = false
  }
}

// 取消关注
const handleUnfollow = async () => {
  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    return
  }

  try {
    followLoading.value = true
    await enhancedInteraction.unfollow(userId.value, {
      is_following: isFollowing.value,
      follow_id: userProfile.value?.follow_id || null,
    })
    isFollowing.value = false
    if (userProfile.value.stats) {
      userProfile.value.stats.follower_count--
    }
    ElMessage.success('取消关注成功')
  } catch (error) {
    console.error('取消关注失败:', error)
    ElMessage.error('取消关注失败')
  } finally {
    followLoading.value = false
  }
}

// 跳转到设置页面
const goToSettings = () => {
  router.push({ name: 'Settings' })
}

// 跳转到博客详情
const goToBlog = blogId => {
  router.push({ name: 'BlogDetail', params: { id: blogId } })
}

// 加载用户动态
const loadUserDynamics = async (isLoadMore = false) => {
  if (isLoadMore) {
    loadingMoreDynamics.value = true
  } else {
    dynamicsLoading.value = true
    dynamicsPage.value = 1
  }

  try {
    const response = await getUserDynamics(userId.value, {
      page: dynamicsPage.value,
      page_size: dynamicsPageSize.value,
    })

    if (isSuccess(response)) {
      const data = getData(response)

      if (isLoadMore) {
        dynamics.value.push(...data.items)
      } else {
        dynamics.value = data.items
      }

      totalDynamics.value = data.total
      hasMoreDynamics.value = dynamics.value.length < data.total
    }
  } catch (error) {
    console.error('加载动态失败:', error)
  } finally {
    dynamicsLoading.value = false
    loadingMoreDynamics.value = false
  }
}

// 加载更多动态
const loadMoreDynamics = () => {
  dynamicsPage.value++
  loadUserDynamics(true)
}

// 处理动态删除
const handleDynamicDelete = dynamicId => {
  dynamics.value = dynamics.value.filter(d => d.id !== dynamicId)
  totalDynamics.value--
}

// 显示粉丝列表
const showFollowers = () => {
  router.push({
    name: 'UserFollowing',
    params: { id: userId.value },
    query: { tab: 'followers' },
  })
}

// 显示关注列表
const showFollowing = () => {
  router.push({
    name: 'UserFollowing',
    params: { id: userId.value },
    query: { tab: 'following' },
  })
}

// 监听标签页切换
watch(activeTab, newTab => {
  if (newTab === 'blogs' && blogs.value.length === 0) {
    loadUserBlogs()
  } else if (newTab === 'dynamics' && dynamics.value.length === 0) {
    loadUserDynamics()
  }
})

// 组件挂载
onMounted(async () => {
  // 确保用户信息已加载
  if (!authStore.user && authStore.token) {
    await authStore.fetchCurrentUser()
  }

  loadUserProfile()
  loadUserBlogs()
})
</script>

<style scoped>
.profile-tabs :deep(.el-tabs__nav-wrap::after) {
  display: none;
}

.profile-tabs :deep(.el-tabs__item) {
  font-size: 16px;
  font-weight: 500;
  color: #64748b;
  transition: all 0.3s ease;
}

.profile-tabs :deep(.el-tabs__item.is-active) {
  color: var(--color-primary);
}

.profile-tabs :deep(.el-tabs__active-bar) {
  background-color: var(--color-primary);
}

.profile-tabs :deep(.el-tabs__item:hover) {
  color: var(--color-primary);
}
</style>
