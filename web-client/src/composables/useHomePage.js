import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useHead } from '@vueuse/head'
import { blogApi } from '@/api/blog'
import { columnApi } from '@/api/column'
import { tagApi } from '@/api/tag'
import { userApi } from '@/api/user'
import { isSuccess, getData } from '@/utils/response'
import { getImageUrl } from '@/utils/image'
import { useHomeDataCache } from '@/composables/useHomeDataCache'

export function useHomePage() {
  const router = useRouter()
  const { getCache, setCache } = useHomeDataCache()

  useHead({
    title: '首页 - 静心启慧',
    meta: [
      {
        name: 'description',
        content: '静心启慧 - 心有所静，慧有所启。',
      },
      {
        name: 'keywords',
        content: '传统文化,博客,专栏,社区,静心启慧',
      },
    ],
  })

  const hotBlogs = ref([])
  const recommendedColumns = ref([])
  const hotTags = ref([])
  const activeUsers = ref([])

  const loadingBlogs = ref(false)
  const loadingColumns = ref(false)
  const loadingTags = ref(false)
  const loadingActiveUsers = ref(false)

  const cacheSnapshot = ref({})
  const isPageActive = ref(true)
  const windowWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 1200)
  const isWideLayout = computed(() => windowWidth.value >= 768)

  const requestVersion = {
    hotBlogs: 0,
    recommendedColumns: 0,
    hotTags: 0,
    activeUsers: 0,
  }

  const requestControllers = {
    hotBlogs: null,
    recommendedColumns: null,
    hotTags: null,
    activeUsers: null,
  }

  const hydrateCacheSnapshot = () => {
    const cached = getCache()
    cacheSnapshot.value = cached && typeof cached === 'object' ? { ...cached } : {}
  }

  const updateCache = patch => {
    cacheSnapshot.value = { ...cacheSnapshot.value, ...patch }
    setCache(cacheSnapshot.value)
  }

  const applyCachedList = (cacheKey, targetRef) => {
    const cachedList = cacheSnapshot.value?.[cacheKey]
    if (!Array.isArray(cachedList)) return false
    targetRef.value = [...cachedList]
    return true
  }

  const shouldApplyResponse = (key, version) => {
    return isPageActive.value && requestVersion[key] === version
  }

  const isAbortedError = error => {
    return (
      error?.name === 'CanceledError'
      || error?.name === 'AbortError'
      || error?.message?.includes('ERR_ABORTED')
    )
  }

  const createRequestSignal = key => {
    if (typeof AbortController === 'undefined') return null

    if (requestControllers[key]) {
      requestControllers[key].abort()
    }

    const controller = new AbortController()
    requestControllers[key] = controller
    return controller.signal
  }

  const releaseRequestSignal = (key, signal) => {
    const controller = requestControllers[key]
    if (controller && controller.signal === signal) {
      requestControllers[key] = null
    }
  }

  const abortAllRequests = () => {
    Object.keys(requestControllers).forEach(key => {
      if (requestControllers[key]) {
        requestControllers[key].abort()
        requestControllers[key] = null
      }
    })
  }

  const safePush = target => {
    router.push(target).catch(error => {
      const message = String(error?.message || '')
      const isDuplicated =
        error?.name === 'NavigationDuplicated'
        || message.includes('Avoided redundant navigation')
      if (!isDuplicated) {
        console.error('route navigation failed:', error)
      }
    })
  }

  const loadHotBlogs = async (forceRefresh = false) => {
    if (!forceRefresh && applyCachedList('hotBlogs', hotBlogs)) return

    const version = ++requestVersion.hotBlogs
    const signal = createRequestSignal('hotBlogs')
    loadingBlogs.value = true

    try {
      const response = await blogApi.getBlogs(
        {
          page: 1,
          page_size: 6,
          sort: 'popular',
        },
        signal ? { signal } : {},
      )

      if (!shouldApplyResponse('hotBlogs', version)) return

      if (isSuccess(response)) {
        const data = getData(response)
        hotBlogs.value = Array.isArray(data?.items) ? [...data.items] : []
        updateCache({ hotBlogs: hotBlogs.value })
      } else {
        console.error('加载热门文章失败:', response)
      }
    } catch (error) {
      if (shouldApplyResponse('hotBlogs', version) && !isAbortedError(error)) {
        console.error('加载热门文章失败:', error)
      }
    } finally {
      releaseRequestSignal('hotBlogs', signal)
      if (shouldApplyResponse('hotBlogs', version)) {
        loadingBlogs.value = false
      }
    }
  }

  const loadRecommendedColumns = async (forceRefresh = false) => {
    if (!forceRefresh && applyCachedList('recommendedColumns', recommendedColumns)) return

    const version = ++requestVersion.recommendedColumns
    const signal = createRequestSignal('recommendedColumns')
    loadingColumns.value = true

    try {
      const response = await columnApi.getColumns(
        {
          page: 1,
          page_size: 5,
          is_recommended: true,
        },
        signal ? { signal } : {},
      )

      if (!shouldApplyResponse('recommendedColumns', version)) return

      if (isSuccess(response)) {
        const data = getData(response)
        recommendedColumns.value = Array.isArray(data?.items) ? [...data.items] : []
        updateCache({ recommendedColumns: recommendedColumns.value })
      } else {
        console.error('加载推荐专栏失败:', response)
      }
    } catch (error) {
      if (shouldApplyResponse('recommendedColumns', version) && !isAbortedError(error)) {
        console.error('加载推荐专栏失败:', error)
      }
    } finally {
      releaseRequestSignal('recommendedColumns', signal)
      if (shouldApplyResponse('recommendedColumns', version)) {
        loadingColumns.value = false
      }
    }
  }

  const loadHotTags = async (forceRefresh = false) => {
    if (!forceRefresh && applyCachedList('hotTags', hotTags)) return

    const version = ++requestVersion.hotTags
    const signal = createRequestSignal('hotTags')
    loadingTags.value = true

    try {
      const response = await tagApi.getTags(
        {
          page: 1,
          page_size: 20,
          sort: 'popular',
        },
        signal ? { signal } : {},
      )

      if (!shouldApplyResponse('hotTags', version)) return

      if (isSuccess(response)) {
        const data = getData(response)
        hotTags.value = Array.isArray(data?.items) ? [...data.items] : []
        updateCache({ hotTags: hotTags.value })
      } else {
        console.error('加载热门标签失败:', response)
      }
    } catch (error) {
      if (shouldApplyResponse('hotTags', version) && !isAbortedError(error)) {
        console.error('加载热门标签失败:', error)
      }
    } finally {
      releaseRequestSignal('hotTags', signal)
      if (shouldApplyResponse('hotTags', version)) {
        loadingTags.value = false
      }
    }
  }

  const loadActiveUsers = async (forceRefresh = false) => {
    if (!forceRefresh && applyCachedList('activeUsers', activeUsers)) return

    const version = ++requestVersion.activeUsers
    const signal = createRequestSignal('activeUsers')
    loadingActiveUsers.value = true

    try {
      const response = await userApi.getUsers(
        {
          page: 1,
          page_size: 8,
          sort: 'active',
        },
        signal ? { signal } : {},
      )

      if (!shouldApplyResponse('activeUsers', version)) return

      if (isSuccess(response)) {
        const data = getData(response)
        activeUsers.value = Array.isArray(data?.items) ? [...data.items] : []
        updateCache({ activeUsers: activeUsers.value })
      } else {
        console.error('加载活跃用户失败:', response)
      }
    } catch (error) {
      if (shouldApplyResponse('activeUsers', version) && !isAbortedError(error)) {
        console.error('加载活跃用户失败:', error)
      }
    } finally {
      releaseRequestSignal('activeUsers', signal)
      if (shouldApplyResponse('activeUsers', version)) {
        loadingActiveUsers.value = false
      }
    }
  }

  const goToBlogDetail = blogId => {
    safePush(`/blog/${blogId}`)
  }

  const goToColumnDetail = columnId => {
    safePush(`/columns/${columnId}`)
  }

  const goToTagSearch = tagName => {
    safePush({
      path: '/search',
      query: { q: tagName, type: 'blog' },
    })
  }

  const goToUserProfile = userId => {
    safePush(`/user/${userId}`)
  }

  const handleColumnCoverError = event => {
    const target = event?.target
    if (!target) return

    target.onerror = null
    target.style.display = 'none'
    if (target.parentElement) {
      target.parentElement.classList.add('column-cover-placeholder')
    }
  }

  let resizeRafId = 0

  const updateWidth = () => {
    if (typeof window === 'undefined' || resizeRafId) return
    resizeRafId = window.requestAnimationFrame(() => {
      windowWidth.value = window.innerWidth
      resizeRafId = 0
    })
  }

  onMounted(() => {
    hydrateCacheSnapshot()
    loadHotBlogs()
    loadRecommendedColumns()
    loadHotTags()
    loadActiveUsers()

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', updateWidth)
    }
  })

  onUnmounted(() => {
    isPageActive.value = false
    abortAllRequests()

    if (typeof window !== 'undefined' && resizeRafId) {
      window.cancelAnimationFrame(resizeRafId)
      resizeRafId = 0
    }

    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', updateWidth)
    }
  })

  const contentGridStyle = computed(() => {
    const w = windowWidth.value
    let cols = '1fr'
    if (w >= 1024) cols = '3fr 1fr'
    else if (w >= 768) cols = '2fr 1fr'

    return {
      display: 'grid',
      gridTemplateColumns: cols,
      gap: w >= 1024 ? '40px' : w >= 768 ? '32px' : '24px',
      alignItems: 'start',
      width: '100%',
      boxSizing: 'border-box',
    }
  })

  return {
    hotBlogs,
    recommendedColumns,
    hotTags,
    activeUsers,
    loadingBlogs,
    loadingColumns,
    loadingTags,
    loadingActiveUsers,
    contentGridStyle,
    isWideLayout,
    goToBlogDetail,
    goToColumnDetail,
    goToTagSearch,
    goToUserProfile,
    handleColumnCoverError,
    getImageUrl,
  }
}

export default useHomePage
