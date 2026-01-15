/**
 * 请求重试使用示例
 * 
 * 本文件展示了如何在 API 调用中使用请求重试功能
 */

import { retryRequest } from './request'
import { blogApi } from '@/api/blog'
import { userApi } from '@/api/user'

// ============================================
// 示例 1: 基础用法 - 使用默认重试策略
// ============================================

/**
 * 获取博客详情（带重试）
 */
export async function getBlogDetailWithRetry(blogId) {
  return retryRequest(
    () => blogApi.getBlogDetail(blogId),
    {
      maxRetries: 2,      // 最多重试 2 次
      retryDelay: 1000,   // 每次重试延迟 1 秒
    }
  )
}

// ============================================
// 示例 2: 自定义重试策略
// ============================================

/**
 * 获取用户信息（只在网络错误时重试）
 */
export async function getUserProfileWithRetry(userId) {
  return retryRequest(
    () => userApi.getUserProfile(userId),
    {
      maxRetries: 3,
      retryDelay: 500,
      // 自定义重试判断：只在网络错误时重试
      shouldRetry: (error) => {
        return !error.response // 没有响应说明是网络错误
      }
    }
  )
}

// ============================================
// 示例 3: 根据错误类型决定是否重试
// ============================================

/**
 * 创建博客（只在服务器错误时重试）
 */
export async function createBlogWithRetry(blogData) {
  return retryRequest(
    () => blogApi.createBlog(blogData),
    {
      maxRetries: 2,
      retryDelay: 2000,
      // 只在 5xx 服务器错误时重试
      shouldRetry: (error) => {
        const status = error.response?.status
        return status >= 500 && status < 600
      }
    }
  )
}

// ============================================
// 示例 4: 根据重试次数调整延迟时间
// ============================================

/**
 * 获取博客列表（指数退避重试）
 */
export async function getBlogListWithBackoff(params) {
  return retryRequest(
    () => blogApi.getBlogs(params),
    {
      maxRetries: 3,
      retryDelay: 1000,
      shouldRetry: (error, attempt) => {
        // 只在网络错误或 5xx 错误时重试
        if (!error.response || error.response.status >= 500) {
          // 指数退避：每次重试延迟翻倍
          const delay = 1000 * Math.pow(2, attempt)
          console.log(`将在 ${delay}ms 后重试...`)
          return true
        }
        return false
      }
    }
  )
}

// ============================================
// 示例 5: 在组件中使用
// ============================================

/**
 * Vue 组件中的使用示例
 * 
 * <script setup>
 * import { ref } from 'vue'
 * import { getBlogDetailWithRetry } from '@/utils/retry-examples'
 * import { ElMessage } from 'element-plus'
 * 
 * const blog = ref(null)
 * const loading = ref(false)
 * 
 * async function loadBlog(blogId) {
 *   loading.value = true
 *   try {
 *     const response = await getBlogDetailWithRetry(blogId)
 *     blog.value = response.data
 *   } catch (error) {
 *     ElMessage.error('加载博客失败，请稍后重试')
 *   } finally {
 *     loading.value = false
 *   }
 * }
 * </script>
 */

// ============================================
// 示例 6: 批量请求重试
// ============================================

/**
 * 批量获取博客（每个请求都带重试）
 */
export async function getBlogsInBatch(blogIds) {
  const promises = blogIds.map(id => 
    retryRequest(
      () => blogApi.getBlogDetail(id),
      { maxRetries: 2, retryDelay: 500 }
    )
  )
  
  try {
    return await Promise.all(promises)
  } catch (error) {
    console.error('批量获取博客失败:', error)
    throw error
  }
}

// ============================================
// 示例 7: 不使用重试的场景
// ============================================

/**
 * 某些操作不应该重试，例如：
 * - 创建操作（可能导致重复创建）
 * - 删除操作（可能导致重复删除）
 * - 支付操作（可能导致重复扣款）
 * 
 * 这些操作应该直接调用 API，不使用重试
 */
export async function deleteBlogWithoutRetry(blogId) {
  // 直接调用，不重试
  return blogApi.deleteBlog(blogId)
}

// ============================================
// 最佳实践建议
// ============================================

/**
 * 1. 只读操作（GET）适合使用重试
 * 2. 幂等操作（PUT）可以使用重试
 * 3. 非幂等操作（POST、DELETE）谨慎使用重试
 * 4. 重试次数不宜过多（建议 2-3 次）
 * 5. 重试延迟应该合理（建议 500-2000ms）
 * 6. 根据业务场景自定义重试策略
 */
