import { ref } from 'vue'

const CACHE_KEY = 'home_data_cache'
const CACHE_DURATION = 5 * 60 * 1000

let cacheData = null
let cacheTime = null

function initCache() {
  if (cacheData === null) {
    cacheData = ref(null)
    cacheTime = ref(null)
  }
}

export function useHomeDataCache() {
  initCache()

  const getCache = () => {
    try {
      const cached = localStorage.getItem(CACHE_KEY)
      if (cached) {
        const { data, timestamp } = JSON.parse(cached)
        const now = Date.now()
        if (now - timestamp < CACHE_DURATION) {
          const plainData = JSON.parse(JSON.stringify(data))
          cacheData.value = plainData
          cacheTime.value = timestamp
          return plainData
        } else {
          localStorage.removeItem(CACHE_KEY)
        }
      }
    } catch (error) {
      console.error('读取缓存失败:', error)
      localStorage.removeItem(CACHE_KEY)
    }
    return null
  }

  const setCache = (data) => {
    try {
      const plainData = JSON.parse(JSON.stringify(data))
      const cacheEntry = {
        data: plainData,
        timestamp: Date.now(),
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(cacheEntry))
      cacheData.value = plainData
      cacheTime.value = cacheEntry.timestamp
    } catch (error) {
      console.error('写入缓存失败:', error)
    }
  }

  const clearCache = () => {
    try {
      localStorage.removeItem(CACHE_KEY)
      cacheData.value = null
      cacheTime.value = null
    } catch (error) {
      console.error('清除缓存失败:', error)
    }
  }

  const isCacheValid = () => {
    if (!cacheTime.value) return false
    return Date.now() - cacheTime.value < CACHE_DURATION
  }

  return {
    getCache,
    setCache,
    clearCache,
    isCacheValid,
    cacheData,
    cacheTime,
  }
}

export default useHomeDataCache
