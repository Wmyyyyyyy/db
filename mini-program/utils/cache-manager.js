/**
 * 缓存管理器
 * 实现 LRU 缓存淘汰、缓存监控和完善的缓存策略
 * 
 * @author AI Assistant
 * @date 2026-01-29
 */

const CACHE_PREFIX = 'cache_'
const CACHE_META_KEY = 'cache_meta'
const MAX_CACHE_SIZE = 10 * 1024 * 1024 // 10MB
const MAX_CACHE_COUNT = 100 // 最多100个缓存项
const DEFAULT_EXPIRE_TIME = 30 * 60 * 1000 // 默认30分钟

/**
 * 缓存策略配置
 */
const CACHE_STRATEGIES = {
  // 详情页缓存 - 1小时
  detail: {
    expireTime: 60 * 60 * 1000,
    priority: 'high'
  },
  // 列表缓存 - 10分钟
  list: {
    expireTime: 10 * 60 * 1000,
    priority: 'medium'
  },
  // 用户信息缓存 - 30分钟
  user: {
    expireTime: 30 * 60 * 1000,
    priority: 'high'
  },
  // 搜索结果缓存 - 5分钟
  search: {
    expireTime: 5 * 60 * 1000,
    priority: 'low'
  },
  // 统计数据缓存 - 15分钟
  stats: {
    expireTime: 15 * 60 * 1000,
    priority: 'medium'
  }
}

/**
 * 缓存管理器类
 */
class CacheManager {
  constructor() {
    this.meta = this.loadMeta()
    this.initCleanupTimer()
  }

  /**
   * 加载缓存元数据
   */
  loadMeta() {
    try {
      const meta = wx.getStorageSync(CACHE_META_KEY)
      return meta || {
        items: {},
        accessOrder: [],
        totalSize: 0,
        lastCleanup: Date.now()
      }
    } catch (error) {
      console.error('[CacheManager] 加载元数据失败:', error)
      return {
        items: {},
        accessOrder: [],
        totalSize: 0,
        lastCleanup: Date.now()
      }
    }
  }

  /**
   * 保存缓存元数据
   */
  saveMeta() {
    try {
      wx.setStorageSync(CACHE_META_KEY, this.meta)
    } catch (error) {
      console.error('[CacheManager] 保存元数据失败:', error)
    }
  }

  /**
   * 设置缓存
   * @param {String} key - 缓存键
   * @param {*} data - 缓存数据
   * @param {Object} options - 选项
   * @returns {Boolean} 是否成功
   */
  set(key, data, options = {}) {
    try {
      const {
        expireTime = DEFAULT_EXPIRE_TIME,
        strategy = 'detail',
        priority = 'medium'
      } = options

      // 获取策略配置
      const strategyConfig = CACHE_STRATEGIES[strategy] || {}
      const finalExpireTime = strategyConfig.expireTime || expireTime
      const finalPriority = strategyConfig.priority || priority

      // 计算数据大小（粗略估算）
      const dataSize = this.estimateSize(data)

      // 检查是否需要清理空间
      if (this.meta.totalSize + dataSize > MAX_CACHE_SIZE) {
        this.evictLRU(dataSize)
      }

      // 检查缓存项数量
      if (Object.keys(this.meta.items).length >= MAX_CACHE_COUNT) {
        this.evictLRU(0)
      }

      // 创建缓存项
      const cacheItem = {
        data: data,
        timestamp: Date.now(),
        expireTime: finalExpireTime,
        strategy: strategy,
        priority: finalPriority,
        size: dataSize,
        accessCount: 0,
        lastAccess: Date.now()
      }

      // 保存到存储
      const storageKey = CACHE_PREFIX + key
      wx.setStorageSync(storageKey, cacheItem)

      // 更新元数据
      this.meta.items[key] = {
        timestamp: cacheItem.timestamp,
        expireTime: finalExpireTime,
        priority: finalPriority,
        size: dataSize,
        accessCount: 0,
        lastAccess: Date.now()
      }

      // 更新访问顺序（LRU）
      this.updateAccessOrder(key)

      // 更新总大小
      this.meta.totalSize += dataSize

      // 保存元数据
      this.saveMeta()

      console.log(`[CacheManager] 缓存已设置: ${key}, 大小: ${this.formatSize(dataSize)}`)
      return true
    } catch (error) {
      console.error('[CacheManager] 设置缓存失败:', error)
      return false
    }
  }

  /**
   * 获取缓存
   * @param {String} key - 缓存键
   * @param {Object} options - 选项
   * @returns {*} 缓存数据，如果不存在或已过期返回null
   */
  get(key, options = {}) {
    try {
      const { ignoreExpire = false } = options

      // 检查元数据
      const metaItem = this.meta.items[key]
      if (!metaItem) {
        return null
      }

      // 检查是否过期
      if (!ignoreExpire) {
        const now = Date.now()
        const isExpired = now - metaItem.timestamp > metaItem.expireTime

        if (isExpired) {
          console.log(`[CacheManager] 缓存已过期: ${key}`)
          this.remove(key)
          return null
        }
      }

      // 从存储读取
      const storageKey = CACHE_PREFIX + key
      const cacheItem = wx.getStorageSync(storageKey)

      if (!cacheItem) {
        // 元数据存在但实际数据不存在，清理元数据
        delete this.meta.items[key]
        this.saveMeta()
        return null
      }

      // 更新访问信息
      metaItem.accessCount++
      metaItem.lastAccess = Date.now()
      this.updateAccessOrder(key)
      this.saveMeta()

      console.log(`[CacheManager] 缓存命中: ${key}, 访问次数: ${metaItem.accessCount}`)
      return cacheItem.data
    } catch (error) {
      console.error('[CacheManager] 获取缓存失败:', error)
      return null
    }
  }

  /**
   * 删除缓存
   * @param {String} key - 缓存键
   * @returns {Boolean} 是否成功
   */
  remove(key) {
    try {
      const metaItem = this.meta.items[key]
      if (!metaItem) {
        return false
      }

      // 删除存储
      const storageKey = CACHE_PREFIX + key
      wx.removeStorageSync(storageKey)

      // 更新元数据
      this.meta.totalSize -= metaItem.size
      delete this.meta.items[key]

      // 从访问顺序中移除
      const index = this.meta.accessOrder.indexOf(key)
      if (index > -1) {
        this.meta.accessOrder.splice(index, 1)
      }

      this.saveMeta()

      console.log(`[CacheManager] 缓存已删除: ${key}`)
      return true
    } catch (error) {
      console.error('[CacheManager] 删除缓存失败:', error)
      return false
    }
  }

  /**
   * 清空所有缓存
   * @returns {Boolean} 是否成功
   */
  clear() {
    try {
      const keys = Object.keys(this.meta.items)
      keys.forEach(key => {
        const storageKey = CACHE_PREFIX + key
        wx.removeStorageSync(storageKey)
      })

      // 重置元数据
      this.meta = {
        items: {},
        accessOrder: [],
        totalSize: 0,
        lastCleanup: Date.now()
      }
      this.saveMeta()

      console.log('[CacheManager] 所有缓存已清空')
      return true
    } catch (error) {
      console.error('[CacheManager] 清空缓存失败:', error)
      return false
    }
  }

  /**
   * LRU 缓存淘汰
   * @param {Number} requiredSize - 需要的空间大小
   */
  evictLRU(requiredSize) {
    console.log(`[CacheManager] 开始 LRU 淘汰, 需要空间: ${this.formatSize(requiredSize)}`)

    let freedSize = 0
    const itemsToRemove = []

    // 按访问顺序（最久未访问的在前）
    for (const key of this.meta.accessOrder) {
      const metaItem = this.meta.items[key]
      if (!metaItem) continue

      // 优先淘汰低优先级的缓存
      if (metaItem.priority === 'low' || 
          (metaItem.priority === 'medium' && freedSize < requiredSize)) {
        itemsToRemove.push(key)
        freedSize += metaItem.size

        // 如果已经释放足够空间，停止
        if (freedSize >= requiredSize && itemsToRemove.length >= 5) {
          break
        }
      }
    }

    // 如果还不够，继续淘汰中优先级的
    if (freedSize < requiredSize) {
      for (const key of this.meta.accessOrder) {
        if (itemsToRemove.includes(key)) continue

        const metaItem = this.meta.items[key]
        if (!metaItem) continue

        if (metaItem.priority === 'medium') {
          itemsToRemove.push(key)
          freedSize += metaItem.size

          if (freedSize >= requiredSize) {
            break
          }
        }
      }
    }

    // 执行删除
    itemsToRemove.forEach(key => this.remove(key))

    console.log(`[CacheManager] LRU 淘汰完成, 删除 ${itemsToRemove.length} 项, 释放 ${this.formatSize(freedSize)}`)
  }

  /**
   * 清理过期缓存
   * @returns {Number} 清理的数量
   */
  cleanupExpired() {
    console.log('[CacheManager] 开始清理过期缓存')

    const now = Date.now()
    const expiredKeys = []

    Object.keys(this.meta.items).forEach(key => {
      const metaItem = this.meta.items[key]
      const isExpired = now - metaItem.timestamp > metaItem.expireTime

      if (isExpired) {
        expiredKeys.push(key)
      }
    })

    expiredKeys.forEach(key => this.remove(key))

    this.meta.lastCleanup = now
    this.saveMeta()

    console.log(`[CacheManager] 清理完成, 删除 ${expiredKeys.length} 个过期缓存`)
    return expiredKeys.length
  }

  /**
   * 更新访问顺序（LRU）
   * @param {String} key - 缓存键
   */
  updateAccessOrder(key) {
    // 从当前位置移除
    const index = this.meta.accessOrder.indexOf(key)
    if (index > -1) {
      this.meta.accessOrder.splice(index, 1)
    }

    // 添加到末尾（最近访问）
    this.meta.accessOrder.push(key)
  }

  /**
   * 估算数据大小（字节）
   * @param {*} data - 数据
   * @returns {Number} 大小（字节）
   */
  estimateSize(data) {
    try {
      const jsonString = JSON.stringify(data)
      // 粗略估算：每个字符约2字节（Unicode）
      return jsonString.length * 2
    } catch (error) {
      console.error('[CacheManager] 估算大小失败:', error)
      return 1024 // 默认1KB
    }
  }

  /**
   * 格式化大小显示
   * @param {Number} bytes - 字节数
   * @returns {String} 格式化后的大小
   */
  formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
  }

  /**
   * 获取缓存统计信息
   * @returns {Object} 统计信息
   */
  getStats() {
    const stats = {
      totalCount: Object.keys(this.meta.items).length,
      totalSize: this.meta.totalSize,
      formattedSize: this.formatSize(this.meta.totalSize),
      maxSize: MAX_CACHE_SIZE,
      formattedMaxSize: this.formatSize(MAX_CACHE_SIZE),
      usagePercent: ((this.meta.totalSize / MAX_CACHE_SIZE) * 100).toFixed(2) + '%',
      lastCleanup: this.meta.lastCleanup,
      items: []
    }

    // 按优先级分组统计
    const byPriority = { high: 0, medium: 0, low: 0 }
    const byStrategy = {}

    Object.keys(this.meta.items).forEach(key => {
      const item = this.meta.items[key]
      byPriority[item.priority] = (byPriority[item.priority] || 0) + 1
      byStrategy[item.strategy] = (byStrategy[item.strategy] || 0) + 1

      stats.items.push({
        key: key,
        size: this.formatSize(item.size),
        priority: item.priority,
        strategy: item.strategy,
        accessCount: item.accessCount,
        age: Math.floor((Date.now() - item.timestamp) / 1000) + 's'
      })
    })

    stats.byPriority = byPriority
    stats.byStrategy = byStrategy

    // 按访问次数排序
    stats.items.sort((a, b) => b.accessCount - a.accessCount)

    return stats
  }

  /**
   * 初始化定时清理
   */
  initCleanupTimer() {
    // 每10分钟清理一次过期缓存
    setInterval(() => {
      this.cleanupExpired()
    }, 10 * 60 * 1000)

    console.log('[CacheManager] 定时清理已启动')
  }

  /**
   * 使缓存失效（按前缀）
   * @param {String} prefix - 缓存键前缀
   * @returns {Number} 失效的数量
   */
  invalidateByPrefix(prefix) {
    const keys = Object.keys(this.meta.items).filter(key => key.startsWith(prefix))
    keys.forEach(key => this.remove(key))
    console.log(`[CacheManager] 按前缀失效: ${prefix}, 数量: ${keys.length}`)
    return keys.length
  }

  /**
   * 使缓存失效（按策略）
   * @param {String} strategy - 缓存策略
   * @returns {Number} 失效的数量
   */
  invalidateByStrategy(strategy) {
    const keys = Object.keys(this.meta.items).filter(key => {
      return this.meta.items[key].strategy === strategy
    })
    keys.forEach(key => this.remove(key))
    console.log(`[CacheManager] 按策略失效: ${strategy}, 数量: ${keys.length}`)
    return keys.length
  }
}

// 创建单例
const cacheManager = new CacheManager()

/**
 * 便捷方法：缓存博客详情
 */
function cacheBlogDetail(blogId, data) {
  return cacheManager.set(`blog_detail_${blogId}`, data, {
    strategy: 'detail',
    priority: 'high'
  })
}

/**
 * 便捷方法：获取博客详情缓存
 */
function getCachedBlogDetail(blogId) {
  return cacheManager.get(`blog_detail_${blogId}`)
}

/**
 * 便捷方法：缓存列表数据
 */
function cacheListData(listType, params, data) {
  const key = `${listType}_${JSON.stringify(params)}`
  return cacheManager.set(key, data, {
    strategy: 'list',
    priority: 'medium'
  })
}

/**
 * 便捷方法：获取列表数据缓存
 */
function getCachedListData(listType, params) {
  const key = `${listType}_${JSON.stringify(params)}`
  return cacheManager.get(key)
}

/**
 * 便捷方法：缓存用户信息
 */
function cacheUserInfo(userId, data) {
  return cacheManager.set(`user_info_${userId}`, data, {
    strategy: 'user',
    priority: 'high'
  })
}

/**
 * 便捷方法：获取用户信息缓存
 */
function getCachedUserInfo(userId) {
  return cacheManager.get(`user_info_${userId}`)
}

/**
 * 便捷方法：缓存搜索结果
 */
function cacheSearchResult(query, data) {
  return cacheManager.set(`search_${query}`, data, {
    strategy: 'search',
    priority: 'low'
  })
}

/**
 * 便捷方法：获取搜索结果缓存
 */
function getCachedSearchResult(query) {
  return cacheManager.get(`search_${query}`)
}

module.exports = {
  cacheManager,
  cacheBlogDetail,
  getCachedBlogDetail,
  cacheListData,
  getCachedListData,
  cacheUserInfo,
  getCachedUserInfo,
  cacheSearchResult,
  getCachedSearchResult,
  
  // 导出管理方法
  getStats: () => cacheManager.getStats(),
  clear: () => cacheManager.clear(),
  cleanupExpired: () => cacheManager.cleanupExpired(),
  invalidateByPrefix: (prefix) => cacheManager.invalidateByPrefix(prefix),
  invalidateByStrategy: (strategy) => cacheManager.invalidateByStrategy(strategy)
}
