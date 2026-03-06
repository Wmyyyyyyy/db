import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { interactionApi } from '@/api/interaction'

export const useInteractionStore = defineStore('interaction', () => {
  // 状态
  const interactions = ref({
    likes: new Map(),      // key: `${type}-${id}`, value: { isLiked, likeId, count }
    collects: new Map(),   // key: `${type}-${id}`, value: { isCollected, collectionId, count }
    follows: new Map(),    // key: userId, value: { isFollowing, followId }
    subscriptions: new Map(), // key: `${type}-${id}`, value: { isSubscribed, subscriptionId, count }
  })

  // 请求锁，防止重复请求
  const pendingRequests = ref(new Set())

  const toSafeCount = (value) => {
    const numericValue = Number(value)
    if (!Number.isFinite(numericValue)) {
      return 0
    }
    return Math.max(0, numericValue)
  }

  // 计算属性
  const getLikeState = computed(() => (contentType, contentId) => {
    const key = `${contentType}-${contentId}`
    return interactions.value.likes.get(key) || { isLiked: false, likeId: null, count: 0 }
  })

  const getCollectState = computed(() => (contentType, contentId) => {
    const key = `${contentType}-${contentId}`
    return interactions.value.collects.get(key) || { isCollected: false, collectionId: null, count: 0 }
  })
  
  const getSubscriptionState = computed(() => (contentType, contentId) => {
    const key = `${contentType}-${contentId}`
    return interactions.value.subscriptions.get(key) || { isSubscribed: false, subscriptionId: null, count: 0 }
  })

  const getFollowState = computed(() => (userId) => {
    return interactions.value.follows.get(userId) || { isFollowing: false, followId: null }
  })

  // 更新本地状态的辅助函数
  function updateLocalState(type, key, data) {
    const map = interactions.value[type]
    const current = map.get(key) || {}
    map.set(key, { ...current, ...data })
  }

  // 动作
  async function toggleLike(contentType, contentId) {
    const key = `${contentType}-${contentId}`
    const state = interactions.value.likes.get(key)
    const pendingKey = `like:${key}`

    // 防止重复请求
    if (pendingRequests.value.has(pendingKey)) {
      console.warn(`点赞请求已在进行中: ${key}`)
      return { success: false, error: '请求已在进行中' }
    }

    pendingRequests.value.add(pendingKey)

    // 保存之前状态用于回滚
    let previousState = null

    try {
      const currentCount = toSafeCount(state?.count)

      // 保存当前状态
      previousState = { ...(state || { isLiked: false, likeId: null, count: currentCount }) }

      // 乐观更新
      updateLocalState('likes', key, {
        isLiked: !state?.isLiked,
        count: state?.isLiked ? Math.max(0, currentCount - 1) : currentCount + 1,
      })

      // API调用
      if (state?.isLiked) {
        await interactionApi.unlikeByContent(contentType, contentId)
        updateLocalState('likes', key, { likeId: null })
      } else {
        const response = await interactionApi.like({
          content_type: contentType,
          content_id: contentId,
        })
        updateLocalState('likes', key, { likeId: response.data?.id })
      }

      return { success: true }
    } catch (error) {
      // 回滚
      if (previousState) {
        updateLocalState('likes', key, previousState)
      }
      console.error('点赞操作失败:', error)
      throw error
    } finally {
      pendingRequests.value.delete(pendingKey)
    }
  }

  async function toggleCollect(contentType, contentId) {
    const key = `${contentType}-${contentId}`
    const state = interactions.value.collects.get(key)
    const pendingKey = `collect:${key}`

    if (pendingRequests.value.has(pendingKey)) {
      console.warn(`收藏请求已在进行中: ${key}`)
      return { success: false, error: '请求已在进行中' }
    }

    pendingRequests.value.add(pendingKey)
    let previousState = null

    try {
      const currentCount = toSafeCount(state?.count)
      previousState = { ...(state || { isCollected: false, collectionId: null, count: currentCount }) }
      updateLocalState('collects', key, {
        isCollected: !state?.isCollected,
        count: state?.isCollected ? Math.max(0, currentCount - 1) : currentCount + 1,
      })

      if (state?.isCollected) {
        await interactionApi.uncollectByContent(contentType, contentId)
        updateLocalState('collects', key, { collectionId: null })
      } else {
        const response = await interactionApi.collect({
          content_type: contentType,
          content_id: contentId,
        })
        updateLocalState('collects', key, { collectionId: response.data?.id })
      }

      return { success: true }
    } catch (error) {
      if (previousState) {
        updateLocalState('collects', key, previousState)
      }
      console.error('收藏操作失败:', error)
      throw error
    } finally {
      pendingRequests.value.delete(pendingKey)
    }
  }

  async function toggleFollow(userId) {
    const state = interactions.value.follows.get(userId)
    const pendingKey = `follow:${userId}`

    if (pendingRequests.value.has(pendingKey)) {
      console.warn(`关注请求已在进行中: ${userId}`)
      return { success: false, error: '请求已在进行中' }
    }

    pendingRequests.value.add(pendingKey)
    let previousState = null

    try {
      previousState = { ...(state || { isFollowing: false, followId: null }) }
      interactions.value.follows.set(userId, {
        ...previousState,
        isFollowing: !state?.isFollowing,
      })

      if (state?.isFollowing) {
        if (state?.followId) {
          await interactionApi.unfollowUser(state.followId)
        } else if (typeof interactionApi.toggleFollowUser === 'function') {
          // 兼容旧接口：followId 缺失时退化为按用户ID切换
          await interactionApi.toggleFollowUser(userId)
        } else {
          throw new Error('缺少 followId，无法取消关注')
        }
        interactions.value.follows.set(userId, { isFollowing: false, followId: null })
      } else {
        const response = await interactionApi.followUser({ following_id: userId })
        interactions.value.follows.set(userId, { isFollowing: true, followId: response.data?.id })
      }

      return { success: true }
    } catch (error) {
      if (previousState) {
        interactions.value.follows.set(userId, previousState)
      }
      console.error('关注操作失败:', error)
      throw error
    } finally {
      pendingRequests.value.delete(pendingKey)
    }
  }

  async function toggleSubscribe(contentType, contentId) {
    const key = `${contentType}-${contentId}`
    const state = interactions.value.subscriptions.get(key)
    const pendingKey = `subscribe:${key}`

    if (pendingRequests.value.has(pendingKey)) {
      console.warn(`订阅请求已在进行中: ${key}`)
      return { success: false, error: '请求已在进行中' }
    }

    pendingRequests.value.add(pendingKey)
    let previousState = null

    try {
      const currentCount = toSafeCount(state?.count)
      previousState = { ...(state || { isSubscribed: false, subscriptionId: null, count: currentCount }) }
      updateLocalState('subscriptions', key, {
        isSubscribed: !state?.isSubscribed,
        count: state?.isSubscribed ? Math.max(0, currentCount - 1) : currentCount + 1,
      })

      if (state?.isSubscribed) {
        await interactionApi.unsubscribe(state.subscriptionId)
        updateLocalState('subscriptions', key, { subscriptionId: null })
      } else {
        const response = await interactionApi.subscribe({
          content_type: contentType,
          content_id: contentId,
        })
        updateLocalState('subscriptions', key, { subscriptionId: response.data?.id })
      }

      return { success: true }
    } catch (error) {
      if (previousState) {
        updateLocalState('subscriptions', key, previousState)
      }
      console.error('订阅操作失败:', error)
      throw error
    } finally {
      pendingRequests.value.delete(pendingKey)
    }
  }

  // 批量设置状态（用于初始化）
  function setLikeStates(items) {
    items.forEach(item => {
      const key = `${item.content_type}-${item.content_id}`
      interactions.value.likes.set(key, {
        isLiked: item.is_liked || false,
        likeId: item.like_id || null,
        count: item.like_count || 0,
      })
    })
  }

  function setCollectStates(items) {
    items.forEach(item => {
      const key = `${item.content_type}-${item.content_id}`
      interactions.value.collects.set(key, {
        isCollected: item.is_collected || false,
        collectionId: item.collection_id || null,
        count: item.collect_count || 0,
      })
    })
  }

  function setFollowStates(items) {
    items.forEach(item => {
      interactions.value.follows.set(item.user_id, {
        isFollowing: item.is_following || false,
        followId: item.follow_id || null,
      })
    })
  }

  function setSubscriptionStates(items) {
    items.forEach(item => {
      const key = `${item.content_type}-${item.content_id}`
      interactions.value.subscriptions.set(key, {
        isSubscribed: item.is_subscribed || false,
        subscriptionId: item.subscription_id || null,
        count: item.subscribe_count || 0,
      })
    })
  }

  // 清空状态
  function clear() {
    interactions.value.likes.clear()
    interactions.value.collects.clear()
    interactions.value.follows.clear()
    interactions.value.subscriptions.clear()
    pendingRequests.value.clear()
  }

  return {
    // 状态
    interactions,
    pendingRequests,

    // 计算属性
    getLikeState,
    getCollectState,
    getFollowState,
    getSubscriptionState,

    // 动作
    toggleLike,
    toggleCollect,
    toggleFollow,
    toggleSubscribe,
    setLikeStates,
    setCollectStates,
    setFollowStates,
    setSubscriptionStates,
    clear,
    updateLocalState,
  }
})
