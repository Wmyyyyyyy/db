import { useInteractionStore } from '@/stores/interaction'
import { interactionApi } from '@/api/interaction'
import wsClient from '@/utils/websocket'
import { useUserStore } from '@/stores/user'

export function useEnhancedInteraction() {
  const store = useInteractionStore()
  const userStore = useUserStore()

  // 批量预加载交互状态
  const prefetchInteractions = async (items) => {
    if (!items || items.length === 0) return

    // 按类型分组
    const likesToFetch = []
    const collectsToFetch = []
    const followsToFetch = []

    items.forEach(item => {
      if (item.content_type && item.content_id !== undefined) {
        const likeKey = `${item.content_type}-${item.content_id}`
        if (!store.interactions.likes.has(likeKey)) {
          likesToFetch.push({ content_type: item.content_type, content_id: item.content_id })
        }

        const collectKey = `${item.content_type}-${item.content_id}`
        if (!store.interactions.collects.has(collectKey)) {
          collectsToFetch.push({ content_type: item.content_type, content_id: item.content_id })
        }
      }

      if (item.user_id && !store.interactions.follows.has(item.user_id)) {
        followsToFetch.push(item.user_id)
      }
    })

    // 批量查询点赞状态
    if (likesToFetch.length > 0) {
      // 这里可以优化为批量接口，目前使用循环
      for (const item of likesToFetch) {
        try {
          const response = await interactionApi.getLikeStatus?.(item.content_type, item.content_id)
          // 假设 API 返回 { is_liked: boolean, like_count: number }
          if (response?.data?.is_liked !== undefined) {
            store.updateLocalState('likes', `${item.content_type}-${item.content_id}`, {
              isLiked: response.data.is_liked,
              count: response.data.like_count || 0,
            })
          }
        } catch (error) {
          console.error('预加载点赞状态失败:', error)
        }
      }
    }

    // 批量查询收藏状态
    if (collectsToFetch.length > 0) {
      // 类似点赞的处理
    }

    // 批量查询关注状态
    if (followsToFetch.length > 0) {
      // 类似处理
    }
  }

  // 实时同步（WebSocket）
  const setupRealtimeSync = () => {
    const token = userStore.token
    if (!token) {
      console.warn('用户未登录，跳过实时同步设置')
      return
    }

    // 连接内容交互频道
    wsClient.connect(token, 'content')

    // 监听交互状态更新
    wsClient.on('interaction.like', (data) => {
      const { content_type, content_id, like_count, user } = data
      const key = `${content_type}-${content_id}`
      
      // 更新本地计数
      const currentState = store.interactions.likes.get(key) || { isLiked: false, likeId: null, count: 0 }
      store.updateLocalState('likes', key, {
        ...currentState,
        count: like_count,
      })

      // 如果是当前用户点赞，更新状态
      if (user && user.id === userStore.user?.id) {
        store.updateLocalState('likes', key, {
          isLiked: true,
        })
      }

      console.log(`[WebSocket] 点赞更新：${content_type}:${content_id}, 计数：${like_count}`)
    }, 'content')

    wsClient.on('interaction.collect', (data) => {
      const { content_type, content_id, collection_count, user } = data
      const key = `${content_type}-${content_id}`
      
      // 更新本地计数
      const currentState = store.interactions.collects.get(key) || { isCollected: false, collectionId: null, count: 0 }
      store.updateLocalState('collects', key, {
        ...currentState,
        count: collection_count,
      })

      // 如果是当前用户收藏，更新状态
      if (user && user.id === userStore.user?.id) {
        store.updateLocalState('collects', key, {
          isCollected: true,
        })
      }

      console.log(`[WebSocket] 收藏更新：${content_type}:${content_id}, 计数：${collection_count}`)
    }, 'content')

    wsClient.on('interaction.subscribe', (data) => {
      const { content_type, content_id, subscribe_count, user } = data
      const key = `${content_type}-${content_id}`
      
      // 更新本地计数
      const currentState = store.interactions.subscriptions.get(key) || { isSubscribed: false, subscriptionId: null, count: 0 }
      store.updateLocalState('subscriptions', key, {
        ...currentState,
        count: subscribe_count,
      })

      // 如果是当前用户订阅，更新状态
      if (user && user.id === userStore.user?.id) {
        store.updateLocalState('subscriptions', key, {
          isSubscribed: true,
        })
      }

      console.log(`[WebSocket] 订阅更新：${content_type}:${content_id}, 计数：${subscribe_count}`)
    }, 'content')

    wsClient.on('connection.success', (data) => {
      console.log('[WebSocket] 连接成功:', data)
    }, 'content')

    wsClient.on('error', (error) => {
      console.error('[WebSocket] 连接错误:', error)
    }, 'content')

    console.log('[useEnhancedInteraction] 实时同步已启用')
  }

  // 加入特定内容的交互频道
  const joinContentChannel = (contentType, contentId) => {
    const token = userStore.token
    if (!token) return

    // 后端需要支持动态加入频道
    // 这里发送消息请求加入
    wsClient.send({
      type: 'join_content',
      content_type: contentType,
      content_id: contentId,
    }, 'content')

    console.log(`[WebSocket] 加入内容频道：${contentType}:${contentId}`)
  }

  // 离开特定内容的交互频道
  const leaveContentChannel = (contentType, contentId) => {
    wsClient.send({
      type: 'leave_content',
      content_type: contentType,
      content_id: contentId,
    }, 'content')

    console.log(`[WebSocket] 离开内容频道：${contentType}:${contentId}`)
  }

  // 离线支持占位
  const queueOfflineInteraction = (action) => {
    console.log('离线交互队列待实现', action)
    // 这里可以将交互操作加入队列，等网络恢复后执行
  }

  // 简化的交互函数（使用 store）
  const like = async (contentType, contentId) => {
    return store.toggleLike(contentType, contentId)
  }

  const collect = async (contentType, contentId) => {
    return store.toggleCollect(contentType, contentId)
  }

  const follow = async (userId) => {
    return store.toggleFollow(userId)
  }
  
  const subscribe = async (contentType, contentId) => {
    return store.toggleSubscribe(contentType, contentId)
  }

  const unsubscribe = async (contentType, contentId) => {
    return store.toggleSubscribe(contentType, contentId)
  }

  // 获取状态
  const getLikeState = (contentType, contentId) => {
    return store.getLikeState(contentType, contentId)
  }

  const getCollectState = (contentType, contentId) => {
    return store.getCollectState(contentType, contentId)
  }
  
  const getSubscriptionState = (contentType, contentId) => {
    return store.getSubscriptionState(contentType, contentId)
  }

  const getFollowState = (userId) => {
    return store.getFollowState(userId)
  }

  // 批量设置状态
  const setLikeStates = (items) => {
    store.setLikeStates(items)
  }

  const setCollectStates = (items) => {
    store.setCollectStates(items)
  }
  
  const setSubscriptionStates = (items) => {
    store.setSubscriptionStates(items)
  }

  const setFollowStates = (items) => {
    store.setFollowStates(items)
  }

  return {
    // store的状态和方法
    ...store,

    // 增强功能
    prefetchInteractions,
    setupRealtimeSync,
    joinContentChannel,
    leaveContentChannel,
    queueOfflineInteraction,

    // 简化别名
    like,
    collect,
    follow,
    subscribe,
    unsubscribe,
    getLikeState,
    getCollectState,
    getFollowState,
    getSubscriptionState,
    setLikeStates,
    setCollectStates,
    setFollowStates,
    setSubscriptionStates,
  }
}