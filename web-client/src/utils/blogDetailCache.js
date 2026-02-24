const LOCAL_CACHE_KEY = 'blog_detail_cache'
const CACHE_DURATION = 5 * 60 * 1000
const MAX_CACHE_SIZE = 20

const readCache = () => {
  try {
    const cache = localStorage.getItem(LOCAL_CACHE_KEY)
    return cache ? JSON.parse(cache) : {}
  } catch (error) {
    console.error('Failed to read blog detail cache:', error)
    return {}
  }
}

const writeCache = cache => {
  try {
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(cache))
  } catch (error) {
    console.error('Failed to write blog detail cache:', error)
  }
}

const removeExpiredCacheEntries = cache => {
  const now = Date.now()
  Object.keys(cache).forEach(key => {
    if (now - cache[key].timestamp > CACHE_DURATION) {
      delete cache[key]
    }
  })
}

export const getCachedBlogDetail = blogId => {
  const cache = readCache()
  const cachedItem = cache[blogId]
  if (!cachedItem) return null
  if (Date.now() - cachedItem.timestamp >= CACHE_DURATION) return null
  return cachedItem.data
}

export const setCachedBlogDetail = (blogId, data) => {
  const cache = readCache()
  removeExpiredCacheEntries(cache)

  const keys = Object.keys(cache)
  if (keys.length >= MAX_CACHE_SIZE) {
    const oldestKey = keys.sort((a, b) => cache[a].timestamp - cache[b].timestamp)[0]
    delete cache[oldestKey]
  }

  cache[blogId] = {
    data,
    timestamp: Date.now(),
  }
  writeCache(cache)
}
