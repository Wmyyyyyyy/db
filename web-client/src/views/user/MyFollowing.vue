<template>
  <div class="my-following-page min-h-screen bg-background pt-16">
    <div class="container-responsive py-6 md:py-8">
      <!-- 页面标题 -->
      <div class="mb-6">
        <h1 class="text-3xl font-semibold font-serif text-slate-800">
          {{ isCurrentUser ? '我的关注' : `${username}的关注` }}
        </h1>
      </div>

      <!-- 标签页 -->
      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <!-- 关注列表 -->
        <el-tab-pane :label="`关注 (${followingTotal})`" name="following">
          <UserList
            :users="followingList"
            :loading="loading"
            :total="followingTotal"
            :current-page="followingPage"
            :page-size="pageSize"
            :show-follow-button="isCurrentUser"
            @page-change="handleFollowingPageChange"
            @unfollow="handleUnfollow"
            @click="handleUserClick"
          />
        </el-tab-pane>

        <!-- 粉丝列表 -->
        <el-tab-pane :label="`粉丝 (${followersTotal})`" name="followers">
          <UserList
            :users="followersList"
            :loading="loading"
            :total="followersTotal"
            :current-page="followersPage"
            :page-size="pageSize"
            :show-follow-button="true"
            @page-change="handleFollowersPageChange"
            @follow="handleFollow"
            @unfollow="handleUnfollow"
            @click="handleUserClick"
          />
        </el-tab-pane>
        <!-- 专栏订阅列表 -->
        <el-tab-pane :label="`专栏订阅 (${subscriptionsTotal})`" name="subscriptions">
          <!-- 加载状态 -->
          <div v-if="loading" class="flex justify-center items-center py-12">
            <el-icon class="is-loading" :size="32">
              <Loading />
            </el-icon>
          </div>

          <!-- 专栏列表 -->
          <div v-else-if="subscriptionsList.length > 0" class="space-y-4">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ColumnSubscriptionCard
                v-for="column in subscriptionsList"
                :key="column.id"
                :column="column"
                :show-actions="true"
                :is-subscribed="true"
                @click="handleColumnClick"
                @unsubscribe="handleUnsubscribeColumn"
              />
            </div>

            <!-- 分页 -->
            <div class="flex justify-center mt-8">
              <el-pagination
                :current-page="subscriptionsPage"
                :page-size="pageSize"
                :total="subscriptionsTotal"
                layout="prev, pager, next"
                @current-change="handleSubscriptionsPageChange"
              />
            </div>
          </div>

          <!-- 空状态 -->
          <div v-else class="text-center py-12">
            <p class="text-slate-500">暂无订阅的专栏</p>
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script setup>
  import { ref, computed, onMounted } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { Loading } from '@element-plus/icons-vue'
  import { userApi } from '@/api/user'
  import { interactionApi } from '@/api/interaction'
  import { columnApi } from '@/api/column'
  import { useAuthStore } from '@/stores/auth'
  import { getErrorMessage } from '@/utils/response'
  import request from '@/utils/request'
  import UserList from '@/components/user/UserList.vue'
  import ColumnSubscriptionCard from '@/components/column/ColumnSubscriptionCard.vue'

  // ==================== 初始化 ====================
  const route = useRoute()
  const router = useRouter()
  const authStore = useAuthStore()

  // ==================== 响应式状态 ====================
  // 基础状态
  const activeTab = ref(route.query.tab || 'following')
  const loading = ref(false)
  const pageSize = ref(20)
  const username = ref('')

  // 关注列表状态
  const followingList = ref([])
  const followingPage = ref(1)
  const followingTotal = ref(0)

  // 粉丝列表状态
  const followersList = ref([])
  const followersPage = ref(1)
  const followersTotal = ref(0)

  // 专栏订阅列表状态
  const subscriptionsList = ref([])
  const subscriptionsPage = ref(1)
  const subscriptionsTotal = ref(0)

  // ==================== 计算属性 ====================
  /**
   * 获取用户ID
   * 如果路由有 id 参数，使用路由参数（查看其他用户）
   * 否则使用当前登录用户的 id（查看自己）
   */
  const userId = computed(() => {
    if (route.params.id) {
      return parseInt(route.params.id)
    }
    return authStore.user?.id
  })

  /**
   * 判断是否是当前用户
   */
  const isCurrentUser = computed(() => {
    return authStore.user && authStore.user.id === userId.value
  })

  // ==================== 数据加载 ====================
  /**
   * 加载关注列表
   */
  const loadFollowingList = async () => {
    try {
      loading.value = true
      const response = await userApi.getFollowing(userId.value, {
        page: followingPage.value,
        page_size: pageSize.value,
      })
      followingList.value = response.data.items
      followingTotal.value = response.data.total
    } catch (error) {
      console.error('加载关注列表失败:', error)
      ElMessage.error('加载关注列表失败')
    } finally {
      loading.value = false
    }
  }

  /**
   * 加载粉丝列表
   */
  const loadFollowersList = async () => {
    try {
      loading.value = true
      const response = await userApi.getFollowers(userId.value, {
        page: followersPage.value,
        page_size: pageSize.value,
      })
      followersList.value = response.data.items
      followersTotal.value = response.data.total
    } catch (error) {
      console.error('加载粉丝列表失败:', error)
      ElMessage.error('加载粉丝列表失败')
    } finally {
      loading.value = false
    }
  }

  /**
   * 加载用户信息（获取用户名）
   */
  const loadUserInfo = async () => {
    try {
      const response = await userApi.getUserProfile(userId.value)
      username.value = response.data.username
    } catch (error) {
      console.error('加载用户信息失败:', error)
    }
  }

  /**
   * 加载专栏订阅列表
   */
  const loadSubscriptionsList = async () => {
    try {
      loading.value = true
      const response = await userApi.getColumnSubscriptions(userId.value, {
        page: subscriptionsPage.value,
        page_size: pageSize.value,
      })
      subscriptionsList.value = response.data.items
      subscriptionsTotal.value = response.data.total
    } catch (error) {
      console.error('加载专栏订阅列表失败:', error)
      ElMessage.error('加载专栏订阅列表失败')
    } finally {
      loading.value = false
    }
  }

  // ==================== 事件处理 ====================
  /**
   * 标签页切换
   */
  const handleTabChange = tab => {
    // 更新URL查询参数
    router.replace({ query: { tab } })

    // 懒加载：只在切换到对应标签页且数据为空时加载
    if (tab === 'following' && followingList.value.length === 0) {
      loadFollowingList()
    } else if (tab === 'followers' && followersList.value.length === 0) {
      loadFollowersList()
    } else if (tab === 'subscriptions' && subscriptionsList.value.length === 0) {
      loadSubscriptionsList()
    }
  }

  /**
   * 关注列表分页
   */
  const handleFollowingPageChange = page => {
    followingPage.value = page
    loadFollowingList()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  /**
   * 粉丝列表分页
   */
  const handleFollowersPageChange = page => {
    followersPage.value = page
    loadFollowersList()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  /**
   * 专栏订阅列表分页
   */
  const handleSubscriptionsPageChange = page => {
    subscriptionsPage.value = page
    loadSubscriptionsList()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  /**
   * 关注用户
   */
  const handleFollow = async user => {
    // 检查登录状态
    if (!authStore.isAuthenticated) {
      ElMessage.warning('请先登录')
      router.push({ name: 'Login', query: { redirect: route.fullPath } })
      return
    }

    try {
      await interactionApi.followUser({ following_id: user.id })
      ElMessage.success('关注成功')

      // 更新用户的关注状态
      user.is_following = true
    } catch (error) {
      console.error('关注失败:', error)
      ElMessage.error(getErrorMessage(error) || '关注失败')
    }
  }

  /**
   * 取消关注
   */
  const handleUnfollow = async user => {
    try {
      await ElMessageBox.confirm(`确定要取消关注 ${user.username} 吗？`, '确认取消', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      // 使用 interactionApi 的 unfollowUser 方法
      // 注意：需要传入 follow_id，如果 user 对象中没有 follow_id，可以使用 following_id 取消关注
      if (user.follow_id) {
        await interactionApi.unfollowUser(user.follow_id)
      } else {
        // 如果没有 follow_id，使用 following_id 进行取消关注
        // 这种方式需要后端支持通过 following_id 删除
        await request({
          url: `/interactions/follows/${user.id}/`,
          method: 'delete',
        })
      }

      // 更新用户的关注状态
      user.is_following = false

      ElMessage.success('取消关注成功')

      // 重新加载列表
      if (activeTab.value === 'following') {
        loadFollowingList()
      } else {
        loadFollowersList()
      }
    } catch (error) {
      // 用户取消操作
      if (error === 'cancel') {
        return
      }
      console.error('取消关注失败:', error)
      ElMessage.error(getErrorMessage(error) || '取消关注失败')
    }
  }

  /**
   * 点击用户卡片，跳转到用户主页
   */
  const handleUserClick = user => {
    router.push({ name: 'Profile', params: { id: user.id } })
  }

  /**
   * 点击专栏卡片，跳转到专栏详情页
   */
  const handleColumnClick = column => {
    router.push({ name: 'ColumnDetail', params: { id: column.id } })
  }

  /**
   * 取消订阅专栏
   */
  const handleUnsubscribeColumn = async column => {
    try {
      await ElMessageBox.confirm(`确定要取消订阅专栏《${column.name}》吗？`, '确认取消', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      await columnApi.unsubscribeColumn(column.id)
      ElMessage.success('取消订阅成功')

      // 重新加载专栏订阅列表
      loadSubscriptionsList()
    } catch (error) {
      // 用户取消操作
      if (error === 'cancel') {
        return
      }
      console.error('取消订阅失败:', error)
      ElMessage.error(getErrorMessage(error) || '取消订阅失败')
    }
  }

  // ==================== 生命周期 ====================
  /**
   * 组件挂载时初始化数据
   */
  onMounted(async () => {
    // 确保用户信息已加载
    if (authStore.isAuthenticated && !authStore.user) {
      await authStore.fetchCurrentUser()
    }

    // 如果不是当前用户，加载用户信息（获取用户名）
    if (!isCurrentUser.value) {
      loadUserInfo()
    }

    // 根据当前标签页加载对应数据
    if (activeTab.value === 'following') {
      loadFollowingList()
    } else if (activeTab.value === 'followers') {
      loadFollowersList()
    } else if (activeTab.value === 'subscriptions') {
      loadSubscriptionsList()
    }
  })
</script>

<style scoped>
  /* 标签页样式 */
  :deep(.el-tabs__nav-wrap::after) {
    display: none;
  }

  :deep(.el-tabs__item) {
    font-size: 16px;
    font-weight: 500;
    color: #64748b;
    transition: all 0.3s ease;
  }

  :deep(.el-tabs__item.is-active) {
    color: var(--color-primary);
  }

  :deep(.el-tabs__active-bar) {
    background-color: var(--color-primary);
  }

  :deep(.el-tabs__item:hover) {
    color: var(--color-primary);
  }
</style>
