import { ref } from 'vue'

const CACHE_KEY = 'home_data_cache'
const CACHE_DURATION = 5 * 60 * 1000

let cacheData = null
let cacheTime = null

function getLocalStorage() {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function initCache() {
  if (cacheData === null) {
    cacheData = ref(null)
    cacheTime = ref(null)
  }
}

function safeClone(obj) {
  if (obj === null || obj === undefined) return obj
  if (typeof obj !== 'object') return obj
  try {
    return JSON.parse(JSON.stringify(obj))
  } catch {
    return obj
  }
}

export function useHomeDataCache() {
  initCache()

  const getCache = () => {
    if (cacheData.value && cacheTime.value && Date.now() - cacheTime.value < CACHE_DURATION) {
      return safeClone(cacheData.value)
    }

    const storage = getLocalStorage()
    if (!storage) return null

    try {
      const cached = storage.getItem(CACHE_KEY)
      if (cached) {
        const { data, timestamp } = JSON.parse(cached)
        const now = Date.now()
        if (now - timestamp < CACHE_DURATION) {
          cacheData.value = safeClone(data)
          cacheTime.value = timestamp
          return safeClone(data)
        } else {
          storage.removeItem(CACHE_KEY)
        }
      }
    } catch (error) {
      console.error('读取缓存失败:', error)
      storage.removeItem(CACHE_KEY)
    }
    return null
  }

  const setCache = (data) => {
    const plainData = safeClone(data)
    cacheData.value = plainData
    cacheTime.value = Date.now()

    const storage = getLocalStorage()
    if (!storage) return

    try {
      const cacheEntry = {
        data: plainData,
        timestamp: cacheTime.value,
      }
      storage.setItem(CACHE_KEY, JSON.stringify(cacheEntry))
    } catch (error) {
      console.error('写入缓存失败:', error)
    }
  }

  const clearCache = () => {
    cacheData.value = null
    cacheTime.value = null

    const storage = getLocalStorage()
    if (!storage) return

    try {
      storage.removeItem(CACHE_KEY)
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
