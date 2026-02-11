/**
 * BlogModel - 博客业务Model
 * 
 * 封装所有博客相关的API调用
 * 
 * 功能列表：
 * 1. 博客列表（分页）
 * 2. 博客详情
 * 3. 创建博客
 * 4. 更新博客
 * 5. 删除博客
 * 6. 点赞博客
 * 7. 收藏博客
 * 8. 获取用户博客列表
 * 
 * 使用示例：
 * ```javascript
 * const Blog = require('../../models/blog')
 * 
 * Page({
 *   onLoad() {
 *     // 创建分页器
 *     this.blogPaging = Blog.getBlogPaging()
 *     this.loadBlogs()
 *   },
 * 
 *   async loadBlogs() {
 *     const result = await this.blogPaging.getMore()
 *     if (result) {
 *       this.setData({
 *         blogs: result.accumulator,
 *         hasMore: result.hasMore
 *       })
 *     }
 *   },
 * 
 *   async onLikeTap(e) {
 *     const blogId = e.currentTarget.dataset.id
 *     const response = await Blog.likeBlog(blogId)
 *     if (Blog.handleResponse(response, '点赞失败')) {
 *       Blog.showSuccess('点赞成功')
 *       // 更新UI
 *     }
 *   }
 * })
 * ```
 */

const { BaseModel } = require('./base')

class BlogModel extends BaseModel {
  constructor() {
    super()
    this.baseUrl = '/blogs'
  }

  /**
   * 获取博客列表分页器
   * @param {object} params - 筛选参数
   * @param {string} params.tag - 标签筛选
   * @param {string} params.author - 作者筛选
   * @param {string} params.sort - 排序方式（time/views/likes）
   * @returns {Paging} 分页器实例
   */
  getBlogPaging(params = {}) {
    return this.createPaging(this.baseUrl + '/', params)
  }

  /**
   * 获取博客详情
   * @param {number} blogId - 博客ID
   * @returns {Promise<object>} 响应对象
   */
  async getBlogDetail(blogId) {
    return await this.get(`/${blogId}/`)
  }

  /**
   * 创建博客
   * @param {object} data - 博客数据
   * @param {string} data.title - 标题
   * @param {string} data.content_markdown - Markdown内容
   * @param {string} data.content_html - HTML内容
   * @param {string} data.summary - 摘要
   * @param {string} data.cover_image - 封面图
   * @param {array} data.tags - 标签数组
   * @param {string} data.status - 状态（draft/published）
   * @returns {Promise<object>} 响应对象
   */
  async createBlog(data) {
    return await this.post('/', data)
  }

  /**
   * 更新博客
   * @param {number} blogId - 博客ID
   * @param {object} data - 更新数据
   * @returns {Promise<object>} 响应对象
   */
  async updateBlog(blogId, data) {
    return await this.put(`/${blogId}/`, data)
  }

  /**
   * 删除博客
   * @param {number} blogId - 博客ID
   * @returns {Promise<object>} 响应对象
   */
  async deleteBlog(blogId) {
    return await this.delete(`/${blogId}/`)
  }

  /**
   * 点赞博客
   * @param {number} blogId - 博客ID
   * @returns {Promise<object>} 响应对象
   */
  async likeBlog(blogId) {
    return await this.post(`/${blogId}/like/`)
  }

  /**
   * 取消点赞
   * @param {number} blogId - 博客ID
   * @returns {Promise<object>} 响应对象
   */
  async unlikeBlog(blogId) {
    return await this.delete(`/${blogId}/like/`)
  }

  /**
   * 收藏博客
   * @param {number} blogId - 博客ID
   * @returns {Promise<object>} 响应对象
   */
  async collectBlog(blogId) {
    return await this.post(`/${blogId}/collect/`)
  }

  /**
   * 取消收藏
   * @param {number} blogId - 博客ID
   * @returns {Promise<object>} 响应对象
   */
  async uncollectBlog(blogId) {
    return await this.delete(`/${blogId}/collect/`)
  }

  /**
   * 获取博客交互状态
   * @param {number} blogId - 博客ID
   * @returns {Promise<object>} 响应对象
   */
  async getBlogInteractionStatus(blogId) {
    return await this.get(`/${blogId}/interaction-status/`)
  }

  /**
   * 获取用户的博客列表分页器
   * @param {number} userId - 用户ID
   * @param {object} params - 筛选参数
   * @returns {Paging} 分页器实例
   */
  getUserBlogPaging(userId, params = {}) {
    return this.createPaging(`/users/${userId}/blogs/`, params)
  }

  /**
   * 获取热门博客列表
   * @param {number} limit - 数量限制（默认10）
   * @returns {Promise<object>} 响应对象
   */
  async getHotBlogs(limit = 10) {
    return await this.get('/hot/', { limit })
  }

  /**
   * 获取推荐博客列表
   * @param {number} limit - 数量限制（默认10）
   * @returns {Promise<object>} 响应对象
   */
  async getRecommendedBlogs(limit = 10) {
    return await this.get('/recommended/', { limit })
  }

  /**
   * 搜索博客
   * @param {string} keyword - 搜索关键词
   * @param {object} params - 其他参数
   * @returns {Paging} 分页器实例
   */
  searchBlogs(keyword, params = {}) {
    return this.createPaging('/search/', { q: keyword, type: 'blog', ...params })
  }
}

// 导出单例
module.exports = new BlogModel()
