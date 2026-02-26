import { ref, computed, watch, onUnmounted, unref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { blogApi } from '@/api/blog'
import { interactionApi } from '@/api/interaction'
import { sanitizeHtmlWithLinks } from '@/utils/sanitize'
import { getCachedBlogDetail, setCachedBlogDetail } from '@/utils/blogDetailCache'
import websocket from '@/utils/websocket'
import { toColumnDetailLocation } from '@/utils/semantic-url'

const WS_EVENT_TYPES = [
  'interaction.like',
  'interaction.comment',
  'interaction.view',
  'interaction.collect',
]

const parseBlogId = rawId => {
  const blogId = Number.parseInt(rawId, 10)
  return Number.isFinite(blogId) && blogId > 0 ? blogId : null
}

const resolveBlogResponse = response => {
  if (response?.code === 200 && response.data) {
    return { status: 'ok', data: response.data }
  }
  if (response?.code === 404) {
    return { status: 'not_found' }
  }
  return { status: 'error' }
}

const isNotFoundError = error => {
  return Number(error?.response?.status) === 404
}

export function useBlogDetailPage(options = {}) {
  const { commentListRef = null } = options

  const router = useRouter()
  const route = useRoute()
  const authStore = useAuthStore()

  const blog = ref(null)
  const loading = ref(false)
  const loadError = ref(false)
  const likeLoading = ref(false)
  const likeAnimating = ref(false)
  const collectLoading = ref(false)
  const collectAnimating = ref(false)

  const isPageActive = ref(true)
  const loadRequestVersion = ref(0)
  const currentEndpoint = ref('')
  const animationTimers = new Set()

  const isAuthenticated = computed(() => authStore.isAuthenticated)

  const sanitizedContent = computed(() => {
    if (!blog.value?.content_html) return ''
    return sanitizeHtmlWithLinks(blog.value.content_html)
  })

  watch(
    blog,
    newBlog => {
      if (typeof document === 'undefined') return
      const baseTitle = '静心启慧'
      const title = newBlog?.title
        ? `${newBlog.title} - ${baseTitle}`
        : `博客文章 - ${baseTitle}`
      document.title = title
    },
    { immediate: true },
  )

  const isLoadRequestActive = version => {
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

  const scheduleAnimationReset = animationRef => {
    const timer = setTimeout(() => {
      if (isPageActive.value) {
        animationRef.value = false
      }
      animationTimers.delete(timer)
    }, 300)
    animationTimers.add(timer)
  }

  const clearAnimationTimers = () => {
    animationTimers.forEach(timer => clearTimeout(timer))
    animationTimers.clear()
  }

  const syncBlogCache = () => {
    if (!blog.value?.id) return
    setCachedBlogDetail(blog.value.id, blog.value)
  }

  const loadFreshBlogData = async (blogId, version) => {
    try {
      const response = await blogApi.getBlogDetail(blogId)
      if (!isLoadRequestActive(version)) return

      const resolved = resolveBlogResponse(response)
      if (resolved.status === 'ok') {
        blog.value = resolved.data
        setCachedBlogDetail(blogId, resolved.data)
      }
    } catch (error) {
      if (isLoadRequestActive(version)) {
        console.error('Failed to refresh blog detail:', error)
      }
    }
  }

  const loadBlogDetail = async () => {
    const blogId = parseBlogId(route.params.id)
    const version = ++loadRequestVersion.value

    loading.value = true
    loadError.value = false

    if (!blogId) {
      blog.value = null
      loadError.value = true
      loading.value = false
      return
    }

    const cachedBlog = getCachedBlogDetail(blogId)
    if (cachedBlog) {
      blog.value = cachedBlog
      loading.value = false
      loadFreshBlogData(blogId, version)
      return
    }

    try {
      const response = await blogApi.getBlogDetail(blogId)
      if (!isLoadRequestActive(version)) return

      const resolved = resolveBlogResponse(response)
      if (resolved.status === 'ok') {
        blog.value = resolved.data
        setCachedBlogDetail(blogId, resolved.data)
      } else if (resolved.status === 'not_found') {
        blog.value = null
      } else {
        blog.value = null
        loadError.value = true
      }
    } catch (error) {
      if (!isLoadRequestActive(version)) return
      blog.value = null
      loadError.value = !isNotFoundError(error)
      console.error('Failed to load blog detail:', error)
    } finally {
      if (isLoadRequestActive(version)) {
        loading.value = false
      }
    }
  }

  const handleRetry = () => {
    loadBlogDetail()
  }

  const ensureAuthenticated = async () => {
    if (isAuthenticated.value) return true
    ElMessage.warning('请先登录')
    await safePush({
      path: '/login',
      query: { redirect: route.fullPath },
    })
    return false
  }

  const toggleLike = async () => {
    if (!blog.value || likeLoading.value) return
    if (!(await ensureAuthenticated())) return

    const previousState = {
      is_liked: blog.value.is_liked,
      like_count: blog.value.like_count,
      like_id: blog.value.like_id,
    }

    likeLoading.value = true
    likeAnimating.value = true

    try {
      if (blog.value.is_liked) {
        blog.value.is_liked = false
        blog.value.like_count = Math.max(0, (blog.value.like_count || 0) - 1)
        await interactionApi.unlikeByContent('blog', blog.value.id)
        blog.value.like_id = null
        ElMessage.success('已取消点赞')
      } else {
        blog.value.is_liked = true
        blog.value.like_count = (blog.value.like_count || 0) + 1
        const response = await interactionApi.like({
          content_type: 'blog',
          content_id: blog.value.id,
        })
        blog.value.like_id = response?.data?.id || null
        ElMessage.success('点赞成功')
      }
      syncBlogCache()
    } catch (error) {
      blog.value.is_liked = previousState.is_liked
      blog.value.like_count = previousState.like_count
      blog.value.like_id = previousState.like_id
      const errorMessage = error?.response?.data?.message || error?.message || '操作失败'
      ElMessage.error(errorMessage)
      console.error('Failed to toggle like state:', error)
    } finally {
      likeLoading.value = false
      scheduleAnimationReset(likeAnimating)
    }
  }

  const toggleCollection = async () => {
    if (!blog.value || collectLoading.value) return
    if (!(await ensureAuthenticated())) return

    const previousState = {
      is_collected: blog.value.is_collected,
      collection_count: blog.value.collection_count,
      collection_id: blog.value.collection_id,
    }

    collectLoading.value = true
    collectAnimating.value = true

    try {
      if (blog.value.is_collected) {
        blog.value.is_collected = false
        blog.value.collection_count = Math.max(0, (blog.value.collection_count || 0) - 1)

        if (blog.value.collection_id) {
          await interactionApi.deleteCollection(blog.value.collection_id)
        } else {
          await interactionApi.deleteCollectionByContent('blog', blog.value.id)
        }
        blog.value.collection_id = null
        ElMessage.success('已取消收藏')
      } else {
        blog.value.is_collected = true
        blog.value.collection_count = (blog.value.collection_count || 0) + 1

        const response = await interactionApi.createCollection({
          content_type: 'blog',
          content_id: blog.value.id,
        })
        blog.value.collection_id = response?.data?.id || null
        ElMessage.success('收藏成功')
      }
      syncBlogCache()
    } catch (error) {
      blog.value.is_collected = previousState.is_collected
      blog.value.collection_count = previousState.collection_count
      blog.value.collection_id = previousState.collection_id
      const errorMessage = error?.response?.data?.message || error?.message || '操作失败'
      ElMessage.error(errorMessage)
      console.error('Failed to toggle collection state:', error)
    } finally {
      collectLoading.value = false
      scheduleAnimationReset(collectAnimating)
    }
  }

  const handleCommentAdded = () => {
    if (!blog.value) return
    blog.value.comment_count = (blog.value.comment_count || 0) + 1
    syncBlogCache()
  }

  const handleCommentDeleted = () => {
    if (!blog.value || blog.value.comment_count <= 0) return
    blog.value.comment_count -= 1
    syncBlogCache()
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

  const goToUserProfile = userId => {
    if (!userId) return
    safePush(`/user/${userId}`)
  }

  const goToColumn = columnId => {
    if (!columnId) return
    const target = toColumnDetailLocation(blog.value?.column || columnId)
    if (!target) return
    safePush(target)
  }

  const goBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back()
      return
    }
    safePush('/')
  }

  const handleLikeEvent = data => {
    if (!blog.value || data.content_id !== blog.value.id) return
    blog.value.like_count = data.like_count
    blog.value.is_liked = data.is_liked
    blog.value.like_id = data.like_id
    syncBlogCache()
  }

  const handleCommentEvent = data => {
    if (!blog.value || data.content_id !== blog.value.id) return
    blog.value.comment_count = data.comment_count
    syncBlogCache()

    if (data.action === 'create' && data.comment) {
      const commentList = unref(commentListRef)
      if (commentList?.prependComment) {
        commentList.prependComment(data.comment)
      }

      const authorName = data.comment.author?.nickname || data.comment.author?.username || '有人'
      ElMessage.info({
        message: `${authorName} 发表了新评论`,
        duration: 3000,
      })
      return
    }

    if (data.latest_comment?.author) {
      ElMessage.info({
        message: `${data.latest_comment.author} 发表了新评论`,
        duration: 3000,
      })
    }
  }

  const handleViewEvent = data => {
    if (!blog.value || data.content_id !== blog.value.id) return
    blog.value.view_count = data.view_count
    syncBlogCache()
  }

  const handleCollectEvent = data => {
    if (!blog.value || data.content_id !== blog.value.id) return
    blog.value.collection_count = data.collection_count
    blog.value.is_collected = data.is_collected
    blog.value.collection_id = data.collection_id
    syncBlogCache()
  }

  const removeWebSocketHandlers = endpoint => {
    if (!endpoint) return
    WS_EVENT_TYPES.forEach(type => websocket.off(type, null, endpoint))
  }

  const cleanupWebSocket = () => {
    const endpoint = currentEndpoint.value
    if (!endpoint) return

    try {
      removeWebSocketHandlers(endpoint)
      websocket.disconnect(endpoint)
    } catch (error) {
      console.error('Failed to cleanup websocket channel:', error)
    } finally {
      currentEndpoint.value = ''
    }
  }

  const setupWebSocket = () => {
    const blogId = parseBlogId(route.params.id)
    const token = authStore.token

    if (!blogId || !token) return

    const endpoint = `content/blog/${blogId}`
    currentEndpoint.value = endpoint

    try {
      if (!websocket.isConnected(endpoint)) {
        websocket.connect(token, endpoint)
      }
      websocket.on('interaction.like', handleLikeEvent, endpoint)
      websocket.on('interaction.comment', handleCommentEvent, endpoint)
      websocket.on('interaction.view', handleViewEvent, endpoint)
      websocket.on('interaction.collect', handleCollectEvent, endpoint)
    } catch (error) {
      console.error('Failed to setup websocket channel:', error)
    }
  }

  watch(
    () => route.params.id,
    () => {
      cleanupWebSocket()
      loadBlogDetail()
      setupWebSocket()
    },
    { immediate: true },
  )

  watch(
    () => authStore.token,
    () => {
      cleanupWebSocket()
      setupWebSocket()
    },
  )

  onUnmounted(() => {
    isPageActive.value = false
    loadRequestVersion.value += 1
    clearAnimationTimers()
    cleanupWebSocket()
    if (typeof document !== 'undefined') {
      document.title = '静心启慧'
    }
  })

  return {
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
  }
}
