import { ref, computed, watch, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { columnApi } from '@/api/column'
import { useAuthStore } from '@/stores/auth'
import { isSuccess, getData, getPaginatedData } from '@/utils/response'
import { getUserAvatarUrl, getImageUrl, getDefaultAvatar } from '@/utils/image'
import { toBlogDetailLocation } from '@/utils/semantic-url'

export function useColumnDetailPage() {
  const route = useRoute()
  const router = useRouter()
  const authStore = useAuthStore()

  const column = ref(null)
  const blogs = ref([])
  const loading = ref(false)
  const loadingBlogs = ref(false)
  const isSubscribed = ref(false)
  const subscribing = ref(false)
  const blogCount = ref(0)
  const coverError = ref(false)
  const isPageActive = ref(true)

  const requestVersion = {
    detail: 0,
    blogs: 0,
  }

  const isAuthenticated = computed(() => authStore.isAuthenticated)
  const columnId = computed(() => Number.parseInt(route.params.id, 10) || 0)
  const isAuthor = computed(() => {
    return (
      authStore.isAuthenticated
      && column.value
      && authStore.user
      && column.value.author?.id === authStore.user.id
    )
  })

  watch(
    column,
    newColumn => {
      if (typeof document === 'undefined') return
      const baseTitle = '静心启慧'
      const name = newColumn?.name || '专栏'
      document.title = `${name} - ${baseTitle}`
    },
    { immediate: true },
  )

  const isRequestActive = (key, version) => {
    return isPageActive.value && requestVersion[key] === version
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

  const formatDate = dateString => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const fetchColumnBlogs = async () => {
    if (!columnId.value) {
      blogs.value = []
      blogCount.value = 0
      loadingBlogs.value = false
      return
    }

    const version = ++requestVersion.blogs
    loadingBlogs.value = true

    try {
      const response = await columnApi.getColumnBlogs(columnId.value, {
        page: 1,
        page_size: 20,
      })

      if (!isRequestActive('blogs', version)) return

      if (isSuccess(response)) {
        const { items, total } = getPaginatedData(response)
        blogs.value = Array.isArray(items) ? items : []
        blogCount.value = Number.isFinite(Number(total)) ? Number(total) : 0
      } else {
        blogs.value = []
        blogCount.value = 0
      }
    } catch (error) {
      if (!isRequestActive('blogs', version)) return
      console.error('fetch column blogs failed:', error)
      blogs.value = []
      blogCount.value = 0
    } finally {
      if (isRequestActive('blogs', version)) {
        loadingBlogs.value = false
      }
    }
  }

  const fetchColumnDetail = async () => {
    if (!columnId.value) {
      column.value = null
      blogs.value = []
      blogCount.value = 0
      loading.value = false
      return
    }

    const version = ++requestVersion.detail
    loading.value = true
    coverError.value = false

    try {
      const response = await columnApi.getColumnDetail(columnId.value)

      if (!isRequestActive('detail', version)) return

      if (isSuccess(response)) {
        const detail = getData(response)
        column.value = detail
        isSubscribed.value = Boolean(detail?.is_subscribed)
        await fetchColumnBlogs()
      } else {
        column.value = null
        blogs.value = []
        blogCount.value = 0
        ElMessage.error('获取专栏详情失败')
      }
    } catch (error) {
      if (!isRequestActive('detail', version)) return
      console.error('fetch column detail failed:', error)
      column.value = null
      blogs.value = []
      blogCount.value = 0
      ElMessage.error('获取专栏详情失败')
    } finally {
      if (isRequestActive('detail', version)) {
        loading.value = false
      }
    }
  }

  watch(
    () => route.params.id,
    () => {
      fetchColumnDetail()
    },
    { immediate: true },
  )

  const handleAvatarError = event => {
    const firstChar = column.value?.author?.username
      ? column.value.author.username.charAt(0).toUpperCase()
      : 'U'
    event.target.src = getDefaultAvatar(firstChar)
    event.target.onerror = null
  }

  const handleSubscribe = async () => {
    if (!isAuthenticated.value || subscribing.value) return

    subscribing.value = true
    try {
      const response = await columnApi.subscribeColumn(columnId.value)
      if (!isPageActive.value) return

      if (isSuccess(response)) {
        isSubscribed.value = true
        if (column.value) {
          column.value.subscriber_count = (column.value.subscriber_count || 0) + 1
        }
        ElMessage.success('订阅成功')
      }
    } catch (error) {
      if (!isPageActive.value) return
      console.error('subscribe failed:', error)
      ElMessage.error('订阅失败')
    } finally {
      if (isPageActive.value) {
        subscribing.value = false
      }
    }
  }

  const handleUnsubscribe = async () => {
    if (!isAuthenticated.value || subscribing.value) return

    subscribing.value = true
    try {
      const response = await columnApi.unsubscribeColumn(columnId.value)
      if (!isPageActive.value) return

      if (isSuccess(response)) {
        isSubscribed.value = false
        if (column.value) {
          column.value.subscriber_count = Math.max(0, (column.value.subscriber_count || 0) - 1)
        }
        ElMessage.success('已取消订阅')
      }
    } catch (error) {
      if (!isPageActive.value) return
      console.error('unsubscribe failed:', error)
      ElMessage.error('取消订阅失败')
    } finally {
      if (isPageActive.value) {
        subscribing.value = false
      }
    }
  }

  const handleBlogClick = blogItem => {
    const target = toBlogDetailLocation(blogItem)
    if (!target) return
    safePush(target)
  }

  const goBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back()
      return
    }
    safePush('/columns')
  }

  const handleLogin = () => {
    safePush({
      path: '/login',
      query: { redirect: route.fullPath },
    })
  }

  const handleEdit = () => {
    safePush(`/columns/${columnId.value}/edit`)
  }

  onUnmounted(() => {
    isPageActive.value = false
    requestVersion.detail += 1
    requestVersion.blogs += 1
    if (typeof document !== 'undefined') {
      document.title = '静心启慧'
    }
  })

  return {
    column,
    blogs,
    loading,
    loadingBlogs,
    isSubscribed,
    subscribing,
    blogCount,
    coverError,
    isAuthenticated,
    isAuthor,
    getUserAvatarUrl,
    getImageUrl,
    formatDate,
    handleAvatarError,
    handleSubscribe,
    handleUnsubscribe,
    handleBlogClick,
    goBack,
    handleLogin,
    handleEdit,
  }
}
