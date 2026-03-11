<template>
  <nav
    class="lg:hidden fixed bottom-0 left-0 right-0 z-[var(--z-fixed)] safe-area-inset"
    role="navigation"
    aria-label="底部导航"
  >
    <div class="bottom-nav-container">
      <div class="bottom-nav-inner" :class="{ 'is-authenticated': isAuthenticated }">
        <div class="nav-group nav-group-left">
          <button
            v-for="item in leftNavItems"
            :key="item.to"
            @click="navigateTo(item.to)"
            class="nav-item"
            :class="{ 'is-active': isActive(item.to) }"
            :aria-current="isActive(item.to) ? 'page' : undefined"
            :aria-label="item.label"
          >
            <div class="nav-item-icon">
              <svg
                class="nav-icon-svg"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  :d="item.icon"
                />
              </svg>
            </div>
            <span class="nav-item-label">{{ item.label }}</span>
          </button>
        </div>

        <button
          v-if="isAuthenticated"
          @click="showQuickActions = true"
          class="nav-create-button"
          :class="{ 'is-pressed': isCreatePressed }"
          @mousedown="isCreatePressed = true"
          @mouseup="isCreatePressed = false"
          @mouseleave="isCreatePressed = false"
          @touchstart="isCreatePressed = true"
          @touchend="isCreatePressed = false"
          aria-label="创作"
          aria-haspopup="dialog"
        >
          <div class="nav-create-icon">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.5"
                d="M12 4v16m8-8H4"
              />
            </svg>
          </div>
        </button>

        <div class="nav-group nav-group-right">
          <button
            v-for="item in rightNavItems"
            :key="item.to"
            @click="navigateTo(item.to)"
            class="nav-item"
            :class="{
              'is-active':
                isActive(item.to) || (item.to === '/notifications' && isActive('/notifications')),
            }"
            :aria-current="isActive(item.to) ? 'page' : undefined"
            :aria-label="item.label"
          >
            <div class="nav-item-icon">
              <svg
                class="nav-icon-svg"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  :d="item.icon"
                />
              </svg>
              <span v-if="item.to === '/notifications' && unreadCount > 0" class="nav-badge">
                {{ unreadCount > 99 ? '99+' : unreadCount }}
              </span>
            </div>
            <span class="nav-item-label">{{ item.label }}</span>
          </button>

          <!-- 移动端用户操作组件（支持长按触发注销等操作） -->
          <MobileUserActions
            class="nav-item nav-item-user"
            :class="{ 'is-active': isProfileActive }"
            :aria-label="isAuthenticated ? '我的账号' : '登录'"
          />
        </div>
      </div>
    </div>

    <QuickActionsSheet v-model="showQuickActions" @action="handleQuickAction" />
  </nav>
</template>

<script setup>
  import { ref, computed } from 'vue'
  import { useRouter, useRoute } from 'vue-router'
  import { useAuthStore } from '@/stores/auth'
  import QuickActionsSheet from './QuickActionsSheet.vue'
  import MobileUserActions from './MobileUserActions.vue'

  const router = useRouter()
  const route = useRoute()
  const authStore = useAuthStore()

  const showQuickActions = ref(false)
  const isCreatePressed = ref(false)

  const isAuthenticated = computed(() => authStore.isAuthenticated)
  const user = computed(() => authStore.user)
  const unreadCount = computed(() => authStore.unreadNotificationCount || 0)

  const leftNavItems = computed(() => {
    if (isAuthenticated.value) {
      return [
        {
          to: '/',
          label: '首页',
          icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2l-7-7-7 7M18 10v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
        },
        {
          to: '/blogs',
          label: '博客',
          icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
        },
        {
          to: '/columns',
          label: '专栏',
          icon: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10',
        },
      ]
    }
    return [
      {
        to: '/',
        label: '首页',
        icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2l-7-7-7 7M18 10v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
      },
      {
        to: '/blogs',
        label: '博客',
        icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
      },
    ]
  })

  const rightNavItems = computed(() => {
    if (isAuthenticated.value) {
      return [
        {
          to: '/dynamics',
          label: '动态',
          icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z',
        },
        {
          to: '/notifications',
          label: '通知',
          icon: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9',
        },
      ]
    }
    return [
      {
        to: '/dynamics',
        label: '动态',
        icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z',
      },
    ]
  })

  const isActive = path => {
    if (path === '/') {
      return route.path === '/'
    }
    return route.path.startsWith(path)
  }

  const isProfileActive = computed(() => {
    if (!isAuthenticated.value || !user.value) return false
    return (
      route.path === `/user/${user.value.id}` ||
      route.path.startsWith('/settings') ||
      route.path.startsWith('/my-')
    )
  })

  const navigateTo = path => {
    router.push(path)
  }

  const handleQuickAction = action => {
    showQuickActions.value = false
    switch (action) {
      case 'blog':
        router.push('/blog/create')
        break
      case 'dynamic':
        router.push('/dynamics/create')
        break
      case 'column':
        router.push('/columns/create')
        break
    }
  }
</script>

<style scoped>
  .safe-area-inset {
    padding-bottom: env(safe-area-inset-bottom, 0);
    padding-left: env(safe-area-inset-left, 0);
    padding-right: env(safe-area-inset-right, 0);
  }

  .bottom-nav-container {
    background: hsl(var(--card) / 0.95);
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    border-top: 1px solid hsl(var(--border) / 0.5);
  }

  .bottom-nav-inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 64px;
    max-width: min(
      500px,
      calc(100vw - env(safe-area-inset-left, 0) - env(safe-area-inset-right, 0))
    );
    margin: 0 auto;
    padding: 0 0.5rem;
  }

  .nav-group {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .nav-group-left,
  .nav-group-right {
    flex: 1;
    justify-content: space-evenly;
  }

  .nav-group-right {
    justify-content: space-evenly;
  }

  .bottom-nav-inner.is-authenticated .nav-group-left,
  .bottom-nav-inner.is-authenticated .nav-group-right,
  .bottom-nav-inner:not(.is-authenticated) .nav-group-left,
  .bottom-nav-inner:not(.is-authenticated) .nav-group-right {
    gap: 0.5rem;
  }

  .nav-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-width: 52px;
    min-height: 48px;
    padding: 0.5rem 0.25rem;
    border-radius: 12px;
    background: transparent;
    color: hsl(var(--muted-foreground));
    transition: all 0.2s ease;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  .nav-item:hover {
    background: hsl(var(--muted) / 0.5);
  }

  .nav-item:focus {
    outline: 2px solid hsl(var(--primary) / 0.5);
    outline-offset: 2px;
    background: hsl(var(--muted) / 0.3);
  }

  .nav-item-user {
    /* 确保用户操作组件在导航中正确对齐 */
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 48px;
  }

  .nav-item-user .avatar-button-container {
    width: 36px;
    height: 36px;
  }

  .nav-item-user .avatar-button-inner {
    width: 28px;
    height: 28px;
  }

  .nav-item-user.is-active .avatar-button-container {
    background: hsl(var(--primary) / 0.12);
  }

  .nav-item:active {
    transform: scale(0.95);
  }

  .nav-item.is-active {
    color: hsl(var(--primary));
    background: hsl(var(--primary) / 0.1);
    font-weight: 500;
  }

  .nav-item.is-active .nav-item-icon {
    background: hsl(var(--primary) / 0.15);
    transform: scale(1.05);
  }

  .nav-item-icon {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 12px;
    transition: all 0.2s ease;
  }

  .nav-icon-svg {
    width: 24px;
    height: 24px;
    transition: transform 0.2s ease;
  }

  .nav-item.is-active .nav-icon-svg {
    transform: scale(1.1);
  }

  .nav-item-label {
    margin-top: 0.25rem;
    font-size: 0.65rem;
    font-weight: 600;
    letter-spacing: 0.01em;
  }

  .nav-badge {
    position: absolute;
    top: -4px;
    right: -4px;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    font-size: 0.5rem;
    font-weight: 700;
    line-height: 16px;
    text-align: center;
    background: hsl(var(--destructive));
    color: hsl(var(--destructive-foreground));
    border-radius: 8px;
    border: 2px solid hsl(var(--card));
  }

  .nav-avatar {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    overflow: hidden;
    border: 2px solid transparent;
    transition: border-color 0.2s ease;
  }

  .nav-avatar.is-active {
    border-color: hsl(var(--primary));
  }

  .nav-create-button {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-width: 52px;
    min-height: 52px;
    background: transparent;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  .nav-create-button:focus {
    outline: 2px solid hsl(var(--primary) / 0.5);
    outline-offset: 2px;
  }

  .nav-create-icon {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    margin-top: -12px;
    border-radius: 50%;
    background: linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary) / 0.85));
    color: hsl(var(--primary-foreground));
    box-shadow:
      0 6px 18px hsl(var(--primary) / 0.4),
      0 3px 6px hsl(var(--foreground) / 0.12),
      inset 0 1px 0 hsl(var(--primary-foreground) / 0.25);
    transition:
      transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1),
      box-shadow 0.2s ease;
  }

  .nav-create-button:hover .nav-create-icon {
    transform: scale(1.1) translateY(-3px);
    box-shadow:
      0 10px 28px hsl(var(--primary) / 0.5),
      0 5px 10px hsl(var(--foreground) / 0.18),
      inset 0 1px 0 hsl(var(--primary-foreground) / 0.25);
  }

  .nav-create-button.is-pressed .nav-create-icon {
    transform: scale(0.92);
    box-shadow:
      0 3px 10px hsl(var(--primary) / 0.35),
      0 1px 3px hsl(var(--foreground) / 0.1),
      inset 0 1px 0 hsl(var(--primary-foreground) / 0.25);
  }

  .nav-create-icon::before {
    content: '';
    position: absolute;
    inset: -3px;
    border-radius: 50%;
    background: linear-gradient(135deg, hsl(var(--primary) / 0.3), transparent);
    opacity: 0;
    transition: opacity 0.3s ease;
  }

  .nav-create-button:hover .nav-create-icon::before {
    opacity: 1;
  }

  .nav-create-icon::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: hsl(var(--primary-foreground) / 0.3);
    opacity: 0;
    transform: scale(0);
    transition:
      transform 0.4s ease,
      opacity 0.4s ease;
  }

  .nav-create-button:active .nav-create-icon::after {
    opacity: 1;
    transform: scale(1.5);
    transition: none;
  }

  @media (max-width: 360px) {
    .bottom-nav-inner {
      padding: 0 0.25rem;
    }

    .nav-item {
      min-width: 44px;
      min-height: 44px;
      padding: 0.375rem 0.125rem;
    }

    .nav-item-icon {
      width: 32px;
      height: 32px;
    }

    .nav-icon-svg {
      width: 20px;
      height: 20px;
    }

    .nav-item-user .avatar-button-container {
      width: 32px;
      height: 32px;
    }

    .nav-item-user .avatar-button-inner {
      width: 24px;
      height: 24px;
    }

    .nav-item-label {
      font-size: 0.55rem;
    }

    .nav-create-button {
      min-width: 48px;
      min-height: 48px;
    }

    .nav-create-icon {
      width: 42px;
      height: 42px;
      margin-top: -10px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .nav-item,
    .nav-item-icon,
    .nav-icon-svg,
    .nav-create-icon,
    .nav-create-icon::before,
    .nav-create-icon::after {
      transition: none;
    }

    .nav-create-button:hover .nav-create-icon {
      transform: none;
    }
  }
</style>
