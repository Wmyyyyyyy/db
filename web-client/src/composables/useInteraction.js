/**
 * 统一交互系统 Composable
 * 统一处理点赞、收藏、删除、举报、关注、分享等所有交互操作
 * 
 * 核心特性：
 * 1. 统一的API调用封装
 * 2. 统一的认证检查
 * 3. 统一的动画效果
 * 4. 统一的错误处理
 * 5. 统一的成功提示
 * 6. 灵活的回调机制
 * 7. 乐观更新支持
 */

import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'

export function useInteraction() {
  const router = useRouter()
  const authStore = useAuthStore()
  const isAnimating = ref(false)

  /**
   * 检查是否已登录
   */
  const checkAuth = () => {
    if (!authStore.isAuthenticated) {
      ElMessage.warning('请先登录')
      router.push('/login')
      return false
    }
    return true
  }

  /**
   * 触发动画
   */
  const triggerAnimation = (duration = 300) => {
    isAnimating.value = true
    setTimeout(() => {
      isAnimating.value = false
    }, duration)
  }

  /**
   * 通用交互处理器
   * @param {Function} apiCall - API调用函数
   * @param {Object} options - 配置选项
   * @returns {Promise<Object>} 返回结果
   */
  const handleInteraction = async (apiCall, options = {}) => {
    const {
      // 认证相关
      requireAuth = true,
      
      // 确认对话框
      needConfirm = false,
      confirmTitle = '确认操作',
      confirmMessage = '确定要执行此操作吗？',
      confirmType = 'warning',
      
      // 动画效果
      withAnimation = false,
      animationDuration = 300,
      
      // 消息提示
      showSuccessMessage = false,
      successMessage = '操作成功',
      showErrorMessage = true,
      errorMessage = '操作失败',
      
      // 乐观更新
      optimisticUpdate = null,
      rollbackUpdate = null,
      
      // 回调函数
      onBefore = null,
      onSuccess = null,
      onError = null,
      onFinally = null,
    } = options

    try {
      // 1. 认证检查
      if (requireAuth && !checkAuth()) {
        return { success: false, reason: 'unauthorized' }
      }

      // 2. 前置回调
      if (onBefore) {
        const shouldContinue = await onBefore()
        if (shouldContinue === false) {
          return { success: false, reason: 'cancelled_by_before' }
        }
      }

      // 3. 确认对话框
      if (needConfirm) {
        try {
          await ElMessageBox.confirm(confirmMessage, confirmTitle, {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: confirmType,
          })
        } catch (error) {
          return { success: false, reason: 'cancelled', cancelled: true }
        }
      }

      // 4. 乐观更新
      if (optimisticUpdate) {
        optimisticUpdate()
      }

      // 5. 触发动画
      if (withAnimation) {
        triggerAnimation(animationDuration)
      }

      // 6. 执行API调用
      const response = await apiCall()

      // 7. 检查响应
      if (!isSuccess(response)) {
        // 回滚乐观更新
        if (rollbackUpdate) {
          rollbackUpdate()
        }

        const errMsg = getErrorMessage(response) || errorMessage
        if (showErrorMessage) {
          ElMessage.error(errMsg)
        }

        if (onError) {
          onError(response)
        }

        return { success: false, error: response, message: errMsg }
      }

      // 8. 成功处理
      const data = getData(response)

      if (showSuccessMessage) {
        ElMessage.success(successMessage)
      }

      if (onSuccess) {
        onSuccess(data, response)
      }

      return { success: true, data, response }

    } catch (error) {
      // 回滚乐观更新
      if (rollbackUpdate) {
        rollbackUpdate()
      }

      console.error('Interaction failed:', error)
      
      if (showErrorMessage) {
        ElMessage.error(errorMessage)
      }

      if (onError) {
        onError(error)
      }

      return { success: false, error }

    } finally {
      if (onFinally) {
        onFinally()
      }
    }
  }

  /**
   * 点赞/取消点赞
   */
  const handleLike = async (apiCall, options = {}) => {
    return handleInteraction(apiCall, {
      requireAuth: true,
      withAnimation: true,
      showSuccessMessage: false,
      ...options,
    })
  }

  /**
   * 收藏/取消收藏
   */
  const handleCollect = async (apiCall, options = {}) => {
    return handleInteraction(apiCall, {
      requireAuth: true,
      withAnimation: true,
      showSuccessMessage: false,
      ...options,
    })
  }

  /**
   * 删除操作
   */
  const handleDelete = async (apiCall, options = {}) => {
    return handleInteraction(apiCall, {
      requireAuth: true,
      needConfirm: true,
      confirmTitle: '确认删除',
      confirmMessage: '确定要删除吗？此操作不可恢复',
      showSuccessMessage: true,
      successMessage: '删除成功',
      errorMessage: '删除失败',
      ...options,
    })
  }

  /**
   * 举报操作
   */
  const handleReport = async (apiCall, options = {}) => {
    return handleInteraction(apiCall, {
      requireAuth: true,
      showSuccessMessage: true,
      successMessage: '举报提交成功',
      errorMessage: '举报失败',
      ...options,
    })
  }

  /**
   * 关注/取消关注
   */
  const handleFollow = async (apiCall, options = {}) => {
    return handleInteraction(apiCall, {
      requireAuth: true,
      withAnimation: false,
      showSuccessMessage: false,
      ...options,
    })
  }

  /**
   * 分享操作
   */
  const handleShare = async (options = {}) => {
    const {
      url = window.location.href,
      title = document.title,
      text = '',
      successMessage = '链接已复制到剪贴板',
      errorMessage = '分享失败',
    } = options

    try {
      // 尝试使用 Web Share API
      if (navigator.share) {
        await navigator.share({ url, title, text })
        return { success: true, method: 'native' }
      }

      // 降级到复制链接
      await navigator.clipboard.writeText(url)
      ElMessage.success(successMessage)
      return { success: true, method: 'clipboard' }
    } catch (error) {
      console.error('Share operation failed:', error)
      ElMessage.error(errorMessage)
      return { success: false, error }
    }
  }

  /**
   * 评论操作
   */
  const handleComment = async (apiCall, options = {}) => {
    return handleInteraction(apiCall, {
      requireAuth: true,
      showSuccessMessage: true,
      successMessage: '评论成功',
      errorMessage: '评论失败',
      ...options,
    })
  }

  /**
   * 订阅/取消订阅
   */
  const handleSubscribe = async (apiCall, options = {}) => {
    return handleInteraction(apiCall, {
      requireAuth: true,
      withAnimation: false,
      showSuccessMessage: false,
      ...options,
    })
  }

  return {
    // 状态
    isAnimating,
    
    // 工具方法
    checkAuth,
    triggerAnimation,
    
    // 通用处理器
    handleInteraction,
    
    // 具体操作
    handleLike,
    handleCollect,
    handleDelete,
    handleReport,
    handleFollow,
    handleShare,
    handleComment,
    handleSubscribe,
  }
}
