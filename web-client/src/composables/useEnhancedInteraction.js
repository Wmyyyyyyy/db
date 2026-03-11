import { useInteractionStore } from '@/stores/interaction'
import { interactionApi } from '@/api/interaction'
import wsClient from '@/utils/websocket'
import { useUserStore } from '@/stores/user'

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj || {}, key)

const toSafeCount = value => {
  const numericValue = Number(value)
  if (!Number.isFinite(numericValue)) {
    return 0
  }
  return Math.max(0, numericValue)
}

export function useEnhancedInteraction() {
  const store = useInteractionStore()
  const userStore = useUserStore()

  const ensureLikeState = (contentType, contentId, state = {}) => {
    const key = `${contentType}-${contentId}`
    if (store.interactions.likes.has(key)) return
    if (
      !hasOwn(state, 'isLiked') &&
      !hasOwn(state, 'is_liked') &&
      !hasOwn(state, 'count') &&
      !hasOwn(state, 'like_count') &&
      !hasOwn(state, 'likeId') &&
      !hasOwn(state, 'like_id')
    ) {
      return
    }

    store.updateLocalState('likes', key, {
      isLiked: Boolean(state.isLiked ?? state.is_liked),
      likeId: state.likeId ?? state.like_id ?? null,
      count: toSafeCount(state.count ?? state.like_count),
    })
  }

  const ensureCollectState = (contentType, contentId, state = {}) => {
    const key = `${contentType}-${contentId}`
    if (store.interactions.collects.has(key)) return
    if (
      !hasOwn(state, 'isCollected') &&
      !hasOwn(state, 'is_collected') &&
      !hasOwn(state, 'count') &&
      !hasOwn(state, 'collect_count') &&
      !hasOwn(state, 'collection_count') &&
      !hasOwn(state, 'collectionId') &&
      !hasOwn(state, 'collection_id')
    ) {
      return
    }

    store.updateLocalState('collects', key, {
      isCollected: Boolean(state.isCollected ?? state.is_collected),
      collectionId: state.collectionId ?? state.collection_id ?? null,
      count: toSafeCount(state.count ?? state.collect_count ?? state.collection_count),
    })
  }

  const ensureSubscriptionState = (contentType, contentId, state = {}) => {
    const key = `${contentType}-${contentId}`
    if (store.interactions.subscriptions.has(key)) return
    if (
      !hasOwn(state, 'isSubscribed') &&
      !hasOwn(state, 'is_subscribed') &&
      !hasOwn(state, 'count') &&
      !hasOwn(state, 'subscribe_count') &&
      !hasOwn(state, 'subscriber_count') &&
      !hasOwn(state, 'subscriptionId') &&
      !hasOwn(state, 'subscription_id')
    ) {
      return
    }

    store.updateLocalState('subscriptions', key, {
      isSubscribed: Boolean(state.isSubscribed ?? state.is_subscribed),
      subscriptionId: state.subscriptionId ?? state.subscription_id ?? null,
      count: toSafeCount(state.count ?? state.subscribe_count ?? state.subscriber_count),
    })
  }

  const ensureFollowState = (userId, state = {}) => {
    if (store.interactions.follows.has(userId)) return
    if (
      !hasOwn(state, 'isFollowing') &&
      !hasOwn(state, 'is_following') &&
      !hasOwn(state, 'followId') &&
      !hasOwn(state, 'follow_id')
    ) {
      return
    }

    store.updateLocalState('follows', userId, {
      isFollowing: Boolean(state.isFollowing ?? state.is_following),
      followId: state.followId ?? state.follow_id ?? null,
    })
  }

  // 批量预加载交互状态
  const prefetchInteractions = async items => {
    if (!Array.isArray(items) || items.length === 0) return

    const likesToFetch = []
    const collectsToFetch = []
    const followsToFetch = []
    const likeFetchKeys = new Set()
    const collectFetchKeys = new Set()
    const followFetchKeys = new Set()

    items.forEach(item => {
      if (!item) return

      if (item.content_type && item.content_id !== undefined && item.content_id !== null) {
        const contentType = item.content_type
        const contentId = item.content_id
        const key = `${contentType}-${contentId}`

        const hasLikeSnapshot =
          hasOwn(item, 'is_liked') ||
          hasOwn(item, 'isLiked') ||
          hasOwn(item, 'like_count') ||
          hasOwn(item, 'count') ||
          hasOwn(item, 'like_id') ||
          hasOwn(item, 'likeId')
        if (hasLikeSnapshot) {
          ensureLikeState(contentType, contentId, item)
        } else if (!store.interactions.likes.has(key) && !likeFetchKeys.has(key)) {
          likesToFetch.push({ content_type: contentType, content_id: contentId })
          likeFetchKeys.add(key)
        }

        const hasCollectSnapshot =
          hasOwn(item, 'is_collected') ||
          hasOwn(item, 'isCollected') ||
          hasOwn(item, 'collect_count') ||
          hasOwn(item, 'collection_count') ||
          hasOwn(item, 'collection_id') ||
          hasOwn(item, 'collectionId')
        if (hasCollectSnapshot) {
          ensureCollectState(contentType, contentId, item)
        } else if (
          !store.interactions.collects.has(key) &&
          typeof interactionApi.getCollectStatus === 'function' &&
          !collectFetchKeys.has(key)
        ) {
          collectsToFetch.push({ content_type: contentType, content_id: contentId })
          collectFetchKeys.add(key)
        }

        const hasSubscriptionSnapshot =
          hasOwn(item, 'is_subscribed') ||
          hasOwn(item, 'isSubscribed') ||
          hasOwn(item, 'subscribe_count') ||
          hasOwn(item, 'subscriber_count') ||
          hasOwn(item, 'subscription_id') ||
          hasOwn(item, 'subscriptionId')
        if (hasSubscriptionSnapshot) {
          ensureSubscriptionState(contentType, contentId, item)
        }
      }

      const userId = item.user_id
      if (userId === undefined || userId === null) return

      const hasFollowSnapshot =
        hasOwn(item, 'is_following') ||
        hasOwn(item, 'isFollowing') ||
        hasOwn(item, 'follow_id') ||
        hasOwn(item, 'followId')
      if (hasFollowSnapshot) {
        ensureFollowState(userId, item)
      } else if (
        !store.interactions.follows.has(userId) &&
        typeof interactionApi.getFollowStatus === 'function' &&
        !followFetchKeys.has(userId)
      ) {
        followsToFetch.push(userId)
        followFetchKeys.add(userId)
      }
    })

    if (likesToFetch.length > 0 && typeof interactionApi.getLikeStatus === 'function') {
      for (const item of likesToFetch) {
        try {
          const response = await interactionApi.getLikeStatus(item.content_type, item.content_id)
          const likeState = response?.data
          if (!likeState) continue

          ensureLikeState(item.content_type, item.content_id, {
            is_liked: likeState.is_liked,
            like_id: likeState.like_id,
            like_count: likeState.like_count,
          })
        } catch (error) {
          console.error('预加载点赞状态失败:', error)
        }
      }
    }

    if (collectsToFetch.length > 0 && typeof interactionApi.getCollectStatus === 'function') {
      for (const item of collectsToFetch) {
        try {
          const response = await interactionApi.getCollectStatus(item.content_type, item.content_id)
          const collectState = response?.data
          if (!collectState) continue

          ensureCollectState(item.content_type, item.content_id, {
            is_collected: collectState.is_collected,
            collection_id: collectState.collection_id,
            collect_count: collectState.collect_count ?? collectState.collection_count,
          })
        } catch (error) {
          console.error('预加载收藏状态失败:', error)
        }
      }
    }

    if (followsToFetch.length > 0 && typeof interactionApi.getFollowStatus === 'function') {
      try {
        const response = await interactionApi.getFollowStatus(followsToFetch)
        const followStateList = Array.isArray(response?.data) ? response.data : []
        followStateList.forEach(followState => {
          if (followState?.user_id === undefined || followState?.user_id === null) return
          ensureFollowState(followState.user_id, {
            is_following: followState.is_following,
            follow_id: followState.follow_id ?? followState.id,
          })
        })
      } catch (error) {
        console.error('预加载关注状态失败:', error)
      }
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
    wsClient.on(
      'interaction.like',
      data => {
        const { content_type, content_id, like_count, user } = data
        const key = `${content_type}-${content_id}`

        // 更新本地计数
        const currentState = store.interactions.likes.get(key) || {
          isLiked: false,
          likeId: null,
          count: 0,
        }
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
      },
      'content'
    )

    wsClient.on(
      'interaction.collect',
      data => {
        const { content_type, content_id, collection_count, user } = data
        const key = `${content_type}-${content_id}`

        // 更新本地计数
        const currentState = store.interactions.collects.get(key) || {
          isCollected: false,
          collectionId: null,
          count: 0,
        }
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

        console.log(
          `[WebSocket] 收藏更新：${content_type}:${content_id}, 计数：${collection_count}`
        )
      },
      'content'
    )

    wsClient.on(
      'interaction.subscribe',
      data => {
        const { content_type, content_id, subscribe_count, user } = data
        const key = `${content_type}-${content_id}`

        // 更新本地计数
        const currentState = store.interactions.subscriptions.get(key) || {
          isSubscribed: false,
          subscriptionId: null,
          count: 0,
        }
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
      },
      'content'
    )

    wsClient.on(
      'connection.success',
      data => {
        console.log('[WebSocket] 连接成功:', data)
      },
      'content'
    )

    wsClient.on(
      'error',
      error => {
        console.error('[WebSocket] 连接错误:', error)
      },
      'content'
    )

    console.log('[useEnhancedInteraction] 实时同步已启用')
  }

  // 加入特定内容的交互频道
  const joinContentChannel = (contentType, contentId) => {
    const token = userStore.token
    if (!token) return

    wsClient.send(
      {
        type: 'join_content',
        content_type: contentType,
        content_id: contentId,
      },
      'content'
    )

    console.log(`[WebSocket] 加入内容频道：${contentType}:${contentId}`)
  }

  // 离开特定内容的交互频道
  const leaveContentChannel = (contentType, contentId) => {
    wsClient.send(
      {
        type: 'leave_content',
        content_type: contentType,
        content_id: contentId,
      },
      'content'
    )

    console.log(`[WebSocket] 离开内容频道：${contentType}:${contentId}`)
  }

  // 离线支持占位
  const queueOfflineInteraction = action => {
    console.log('离线交互队列待实现', action)
  }

  // 简化的交互函数（使用 store）
  const like = async (contentType, contentId, initialState = null) => {
    if (initialState) {
      ensureLikeState(contentType, contentId, initialState)
    }
    return store.toggleLike(contentType, contentId)
  }

  const unlike = async (contentType, contentId, initialState = null) => {
    ensureLikeState(contentType, contentId, {
      isLiked: true,
      ...(initialState || {}),
    })
    return store.toggleLike(contentType, contentId)
  }

  const collect = async (contentType, contentId, initialState = null) => {
    if (initialState) {
      ensureCollectState(contentType, contentId, initialState)
    }
    return store.toggleCollect(contentType, contentId)
  }

  const uncollect = async (contentType, contentId, initialState = null) => {
    ensureCollectState(contentType, contentId, {
      isCollected: true,
      ...(initialState || {}),
    })
    return store.toggleCollect(contentType, contentId)
  }

  const follow = async (userId, initialState = null) => {
    if (initialState) {
      ensureFollowState(userId, initialState)
    }
    return store.toggleFollow(userId)
  }

  const unfollow = async (userId, initialState = null) => {
    ensureFollowState(userId, {
      isFollowing: true,
      ...(initialState || {}),
    })
    return store.toggleFollow(userId)
  }

  const subscribe = async (contentType, contentId, initialState = null) => {
    if (initialState) {
      ensureSubscriptionState(contentType, contentId, initialState)
    }
    return store.toggleSubscribe(contentType, contentId)
  }

  const unsubscribe = async (contentType, contentId, initialState = null) => {
    ensureSubscriptionState(contentType, contentId, {
      isSubscribed: true,
      ...(initialState || {}),
    })
    return store.toggleSubscribe(contentType, contentId)
  }

  const callStoreGetter = (getter, ...args) => {
    if (typeof getter === 'function') {
      return getter(...args)
    }
    if (typeof getter?.value === 'function') {
      return getter.value(...args)
    }
    return undefined
  }

  // 获取状态
  const getLikeState = (contentType, contentId) => {
    return callStoreGetter(store.getLikeState, contentType, contentId)
  }

  const getCollectState = (contentType, contentId) => {
    return callStoreGetter(store.getCollectState, contentType, contentId)
  }

  const getSubscriptionState = (contentType, contentId) => {
    return callStoreGetter(store.getSubscriptionState, contentType, contentId)
  }

  const getFollowState = userId => {
    return callStoreGetter(store.getFollowState, userId)
  }

  // 批量设置状态
  const setLikeStates = items => {
    store.setLikeStates(items)
  }

  const setCollectStates = items => {
    store.setCollectStates(items)
  }

  const setSubscriptionStates = items => {
    store.setSubscriptionStates(items)
  }

  const setFollowStates = items => {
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
    unlike,
    collect,
    uncollect,
    follow,
    unfollow,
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
