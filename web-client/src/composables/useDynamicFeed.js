import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { getDynamicFeed } from '@/api/dynamic'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'
import { debounce } from '@/utils/debounce'

export function useDynamicFeed() {
  const router = useRouter()
  const authStore = useAuthStore()

  const dynamics = ref([])
  const loading = ref(false)
  const loadingMore = ref(false)
  const page = ref(1)
  const pageSize = ref(20)
  const hasMore = ref(true)

  const filterType = ref('all')
  const dynamicType = ref('')
  const sortBy = ref('time')

  const isPageActive = ref(true)
  const requestVersion = ref(0)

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

  const activeFilterLabel = computed(
    () => filterOptions.find(option => option.value === filterType.value)?.label || '全部',
  )
  const activeTypeLabel = computed(
    () => dynamicTypeOptions.find(option => option.value === dynamicType.value)?.label || '全部类型',
  )
  const activeSortLabel = computed(
    () => sortOptions.find(option => option.value === sortBy.value)?.label || '最新',
  )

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
        hasMore.value = dynamics.value.length < total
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

  const debouncedLoadDynamics = debounce(loadDynamics, 300)

  const handleFilterChange = value => {
    if (value === filterType.value) return

    if (value === 'following' && !authStore.isAuthenticated) {
      ElMessage.warning('请先登录后查看关注的动态')
      return
    }

    filterType.value = value
    page.value = 1
    hasMore.value = true
    debouncedLoadDynamics()
  }

  const handleTypeChange = value => {
    if ((value || '') === dynamicType.value) return
    dynamicType.value = value || ''
    page.value = 1
    hasMore.value = true
    debouncedLoadDynamics()
  }

  const handleSortChange = value => {
    if ((value || 'time') === sortBy.value) return
    sortBy.value = value || 'time'
    page.value = 1
    hasMore.value = true
    debouncedLoadDynamics()
  }

  const loadMore = () => {
    if (!hasMore.value || loadingMore.value) return
    page.value += 1
    loadDynamics(true)
  }

  const handleDelete = dynamicId => {
    dynamics.value = dynamics.value.filter(item => item.id !== dynamicId)
  }

  const goToLogin = () => {
    safePush('/login')
  }

  const goToDiscoverUsers = () => {
    safePush('/my-following')
  }

  const goToCreateDynamic = () => {
    router.push('/dynamics/create')
  }

  onMounted(() => {
    loadDynamics()
  })

  onUnmounted(() => {
    isPageActive.value = false
    requestVersion.value += 1
  })

  return {
    dynamics,
    loading,
    loadingMore,
    hasMore,
    filterType,
    dynamicType,
    sortBy,
    filterOptions,
    dynamicTypeOptions,
    sortOptions,
    activeFilterLabel,
    activeTypeLabel,
    activeSortLabel,
    loadDynamics,
    loadMore,
    handleFilterChange,
    handleTypeChange,
    handleSortChange,
    handleDelete,
    goToLogin,
    goToDiscoverUsers,
    goToCreateDynamic,
  }
}
