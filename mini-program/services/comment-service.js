/**
 * 评论服务层
 * 封装所有评论相关的业务逻辑
 * 
 * @author AI Assistant
 * @date 2026-01-29
 */

const { getComments, createComment, deleteComment, likeComment } = require('../api/interaction')
const { isSuccess, getData, getErrorMessage } = require('../utils/response')
const { formatTime } = require('../utils/format')

/**
 * 评论服务类
 */
class CommentService {
  constructor() {
    // 缓存评论数据
    this.cache = new Map()
    // 缓存过期时间（5分钟）
    this.cacheExpireTime = 5 * 60 * 1000
  }

  /**
   * 获取评论列表
   * @param {String} contentType - 内容类型（blog, question, dynamic）
   * @param {Number} contentId - 内容ID
   * @param {Object} options - 选项
   * @returns {Promise<Object>} 评论数据
   */
  async getComments(contentType, contentId, options = {}) {
    const {
      page = 1,
      pageSize = 20,
      useCache = true
    } = options

    // 检查缓存
    const cacheKey = this.getCacheKey(contentType, contentId, page)
    if (useCache) {
      const cachedData = this.getFromCache(cacheKey)
      if (cachedData) {
        console.log('[CommentService] 从缓存获取评论:', cacheKey)
        return cachedData
      }
    }

    try {
      // 加载数据
      const response = await getComments(contentType, contentId, {
        page,
        page_size: pageSize
      })

      if (isSuccess(response)) {
        const data = getData(response)
        const formattedData = this.formatCommentsData(data)

        // 缓存数据
        this.setToCache(cacheKey, formattedData)

        console.log('[CommentService] 加载评论成功:', {
          contentType,
          contentId,
          page,
          total: formattedData.total
        })

        return formattedData
      } else {
        throw new Error(getErrorMessage(response))
      }
    } catch (error) {
      console.error('[CommentService] 加载评论失败:', error)
      throw error
    }
  }

  /**
   * 创建评论
   * @param {Object} data - 评论数据
   * @returns {Promise<Object>} 创建的评论
   */
  async createComment(data) {
    try {
      const response = await createComment(data)

      if (isSuccess(response)) {
        const comment = getData(response)

        // 清除相关缓存
        this.clearCache(data.content_type, data.content_id)

        console.log('[CommentService] 创建评论成功:', comment.id)

        return this.formatComment(comment)
      } else {
        throw new Error(getErrorMessage(response))
      }
    } catch (error) {
      console.error('[CommentService] 创建评论失败:', error)
      throw error
    }
  }

  /**
   * 删除评论
   * @param {Number} commentId - 评论ID
   * @param {String} contentType - 内容类型
   * @param {Number} contentId - 内容ID
   * @returns {Promise<Boolean>} 是否成功
   */
  async deleteComment(commentId, contentType, contentId) {
    try {
      const response = await deleteComment(commentId)

      if (isSuccess(response)) {
        // 清除相关缓存
        this.clearCache(contentType, contentId)

        console.log('[CommentService] 删除评论成功:', commentId)

        return true
      } else {
        throw new Error(getErrorMessage(response))
      }
    } catch (error) {
      console.error('[CommentService] 删除评论失败:', error)
      throw error
    }
  }

  /**
   * 点赞评论
   * @param {Number} commentId - 评论ID
   * @returns {Promise<Object>} 点赞结果
   */
  async likeComment(commentId) {
    try {
      const response = await likeComment(commentId)

      if (isSuccess(response)) {
        const result = getData(response)

        console.log('[CommentService] 点赞评论成功:', commentId)

        return result
      } else {
        throw new Error(getErrorMessage(response))
      }
    } catch (error) {
      console.error('[CommentService] 点赞评论失败:', error)
      throw error
    }
  }

  /**
   * 格式化评论数据
   * @param {Object} data - 原始数据
   * @returns {Object} 格式化后的数据
   */
  formatCommentsData(data) {
    return {
      items: (data.items || []).map(comment => this.formatComment(comment)),
      total: data.total || 0,
      page: data.page || 1,
      pageSize: data.page_size || 20,
      totalPages: data.total_pages || 1
    }
  }

  /**
   * 格式化单条评论
   * @param {Object} comment - 评论对象
   * @returns {Object} 格式化后的评论
   */
  formatComment(comment) {
    return {
      ...comment,
      created_at: formatTime(comment.created_at),
      // 递归格式化子评论
      replies: (comment.replies || []).map(reply => this.formatComment(reply))
    }
  }

  /**
   * 获取缓存键
   * @param {String} contentType - 内容类型
   * @param {Number} contentId - 内容ID
   * @param {Number} page - 页码
   * @returns {String} 缓存键
   */
  getCacheKey(contentType, contentId, page) {
    return `comment_${contentType}_${contentId}_${page}`
  }

  /**
   * 从缓存获取数据
   * @param {String} key - 缓存键
   * @returns {Object|null} 缓存数据
   */
  getFromCache(key) {
    const cached = this.cache.get(key)
    if (!cached) return null

    // 检查是否过期
    const now = Date.now()
    if (now - cached.timestamp > this.cacheExpireTime) {
      this.cache.delete(key)
      return null
    }

    return cached.data
  }

  /**
   * 设置缓存
   * @param {String} key - 缓存键
   * @param {Object} data - 数据
   */
  setToCache(key, data) {
    this.cache.set(key, {
      data: data,
      timestamp: Date.now()
    })
  }

  /**
   * 清除缓存
   * @param {String} contentType - 内容类型
   * @param {Number} contentId - 内容ID
   */
  clearCache(contentType, contentId) {
    const prefix = `comment_${contentType}_${contentId}_`
    let count = 0

    for (const key of this.cache.keys()) {
      if (key.startsWith(prefix)) {
        this.cache.delete(key)
        count++
      }
    }

    if (count > 0) {
      console.log(`[CommentService] 清除缓存: ${count} 项`)
    }
  }

  /**
   * 清除所有缓存
   */
  clearAllCache() {
    const count = this.cache.size
    this.cache.clear()
    console.log(`[CommentService] 清除所有缓存: ${count} 项`)
  }

  /**
   * 获取缓存统计
   * @returns {Object} 统计信息
   */
  getCacheStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    }
  }
}

// 创建单例
const commentService = new CommentService()

module.exports = {
  commentService,
  CommentService
}
