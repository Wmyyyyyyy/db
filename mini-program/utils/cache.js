/**
 * 缓存工具
 * 实现离线缓存和数据持久化
 */

const CACHE_PREFIX = 'cache_'
const CACHE_EXPIRE_TIME = 30 * 60 * 1000 // 默认30分钟过期

/**
 * 设置缓存
 * @param {String} key - 缓存键
 * @param {*} data - 缓存数据
 * @param {Number} expireTime - 过期时间（毫秒），默认30分钟
 */
function setCache(key, data, expireTime = CACHE_EXPIRE_TIME) {
  try {
    const cacheData = {
      data: data,
      timestamp: Date.now(),
      expireTime: expireTime
    }
    wx.setStorageSync(CACHE_PREFIX + key, cacheData)
    return true
  } catch (error) {
    console.error('设置缓存失败:', error)
    return false
  }
}

/**
 * 获取缓存
 * @param {String} key - 缓存键
 * @param {Boolean} ignoreExpire - 是否忽略过期时间，默认false
 * @returns {*} 缓存数据，如果不存在或已过期返回null
 */
function getCache(key, ignoreExpire = false) {
  try {
    const cacheData = wx.getStorageSync(CACHE_PREFIX + key)
    
    if (!cacheData) {
      return null
    }
    
    // 检查是否过期
    if (!ignoreExpire) {
      const now = Date.now()
      const isExpired = now - cacheData.timestamp > cacheData.expireTime
      
      if (isExpired) {
        // 删除过期缓存
        removeCache(key)
        return null
      }
    }
    
    return cacheData.data
  } catch (error) {
    console.error('获取缓存失败:', error)
    return null
  }
}

/**
 * 删除缓存
 * @param {String} key - 缓存键
 */
function removeCache(key) {
  try {
    wx.removeStorageSync(CACHE_PREFIX + key)
    return true
  } catch (error) {
    console.error('删除缓存失败:', error)
    return false
  }
}

/**
 * 清空所有缓存
 */
function clearAllCache() {
  try {
    const info = wx.getStorageInfoSync()
    const keys = info.keys || []
    
    keys.forEach(key => {
      if (key.startsWith(CACHE_PREFIX)) {
        wx.removeStorageSync(key)
      }
    })
    
    return true
  } catch (error) {
    console.error('清空缓存失败:', error)
    return false
  }
}

/**
 * 获取缓存大小
 * @returns {Object} 缓存信息
 */
function getCacheInfo() {
  try {
    const info = wx.getStorageInfoSync()
    const keys = info.keys || []
    const cacheKeys = keys.filter(key => key.startsWith(CACHE_PREFIX))
    
    return {
      totalSize: info.currentSize,
      limitSize: info.limitSize,
      cacheCount: cacheKeys.length,
      keys: cacheKeys
    }
  } catch (error) {
    console.error('获取缓存信息失败:', error)
    return null
  }
}

/**
 * 缓存博客详情
 * @param {Number} blogId - 博客ID
 * @param {Object} blogData - 博客数据
 */
function cacheBlogDetail(blogId, blogData) {
  return setCache(`blog_detail_${blogId}`, blogData, 60 * 60 * 1000) // 1小时
}

/**
 * 获取缓存的博客详情
 * @param {Number} blogId - 博客ID
 * @param {Boolean} ignoreExpire - 是否忽略过期时间
 * @returns {Object|null} 博客数据
 */
function getCachedBlogDetail(blogId, ignoreExpire = false) {
  return getCache(`blog_detail_${blogId}`, ignoreExpire)
}

/**
 * 缓存问题详情
 * @param {Number} questionId - 问题ID
 * @param {Object} questionData - 问题数据
 */
function cacheQuestionDetail(questionId, questionData) {
  return setCache(`question_detail_${questionId}`, questionData, 60 * 60 * 1000) // 1小时
}

/**
 * 获取缓存的问题详情
 * @param {Number} questionId - 问题ID
 * @param {Boolean} ignoreExpire - 是否忽略过期时间
 * @returns {Object|null} 问题数据
 */
function getCachedQuestionDetail(questionId, ignoreExpire = false) {
  return getCache(`question_detail_${questionId}`, ignoreExpire)
}

/**
 * 缓存专栏详情
 * @param {Number} columnId - 专栏ID
 * @param {Object} columnData - 专栏数据
 */
function cacheColumnDetail(columnId, columnData) {
  return setCache(`column_detail_${columnId}`, columnData, 60 * 60 * 1000) // 1小时
}

/**
 * 获取缓存的专栏详情
 * @param {Number} columnId - 专栏ID
 * @param {Boolean} ignoreExpire - 是否忽略过期时间
 * @returns {Object|null} 专栏数据
 */
function getCachedColumnDetail(columnId, ignoreExpire = false) {
  return getCache(`column_detail_${columnId}`, ignoreExpire)
}

/**
 * 缓存动态详情
 * @param {Number} dynamicId - 动态ID
 * @param {Object} dynamicData - 动态数据
 */
function cacheDynamicDetail(dynamicId, dynamicData) {
  return setCache(`dynamic_detail_${dynamicId}`, dynamicData, 30 * 60 * 1000) // 30分钟
}

/**
 * 获取缓存的动态详情
 * @param {Number} dynamicId - 动态ID
 * @param {Boolean} ignoreExpire - 是否忽略过期时间
 * @returns {Object|null} 动态数据
 */
function getCachedDynamicDetail(dynamicId, ignoreExpire = false) {
  return getCache(`dynamic_detail_${dynamicId}`, ignoreExpire)
}

/**
 * 缓存列表数据
 * @param {String} listType - 列表类型（blog_list, question_list等）
 * @param {Object} params - 查询参数
 * @param {Array} listData - 列表数据
 */
function cacheListData(listType, params, listData) {
  const key = `${listType}_${JSON.stringify(params)}`
  return setCache(key, listData, 10 * 60 * 1000) // 10分钟
}

/**
 * 获取缓存的列表数据
 * @param {String} listType - 列表类型
 * @param {Object} params - 查询参数
 * @returns {Array|null} 列表数据
 */
function getCachedListData(listType, params) {
  const key = `${listType}_${JSON.stringify(params)}`
  return getCache(key)
}

module.exports = {
  setCache,
  getCache,
  removeCache,
  clearAllCache,
  getCacheInfo,
  cacheBlogDetail,
  getCachedBlogDetail,
  cacheQuestionDetail,
  getCachedQuestionDetail,
  cacheColumnDetail,
  getCachedColumnDetail,
  cacheDynamicDetail,
  getCachedDynamicDetail,
  cacheListData,
  getCachedListData
}
