<template>
  <nav
    class="lg:hidden fixed bottom-0 left-0 right-0 z-[var(--z-fixed)] bg-card/95 backdrop-blur-xl border-t border-border/50 safe-area-inset"
    role="navigation"
    aria-label="底部导航"
  >
    <div class="flex items-center justify-around h-16 px-2">
      <button
        v-for="item in navItems"
        :key="item.to"
        @click="navigateTo(item.to)"
        class="flex flex-col items-center justify-center flex-1 h-full touch-target transition-all duration-200"
        :class="isActive(item.to) ? 'text-primary' : 'text-muted-foreground'"
        :aria-current="isActive(item.to) ? 'page' : undefined"
        :aria-label="item.label"
      >
        <div class="relative">
          <div
            v-if="isActive(item.to)"
            class="absolute -inset-2 rounded-xl bg-primary/10 animate-pulse-slow"
          ></div>
          <svg
            class="w-6 h-6 relative transition-transform duration-200"
            :class="isActive(item.to) ? 'scale-110' : ''"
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
        <span
          class="text-xs mt-1 font-medium transition-all duration-200"
          :class="isActive(item.to) ? 'scale-105' : ''"
        >
          {{ item.label }}
        </span>
      </button>

      <button
        v-if="isAuthenticated"
        @click="showQuickActions = true"
        class="flex flex-col items-center justify-center flex-1 h-full touch-target transition-all duration-200 text-primary"
        aria-label="快捷操作"
        aria-haspopup="dialog"
      >
        <div class="relative">
          <div class="w-12 h-12 -mt-6 rounded-full bg-primary flex items-center justify-center shadow-lg shadow-primary/30">
            <svg class="w-6 h-6 text-primary-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
            </svg>
          </div>
        </div>
        <span class="text-xs mt-1 font-medium">创作</span>
      </button>

      <button
        v-if="isAuthenticated"
        @click="navigateTo('/notifications')"
        class="flex flex-col items-center justify-center flex-1 h-full touch-target transition-all duration-200 relative"
        :class="isActive('/notifications') ? 'text-primary' : 'text-muted-foreground'"
        aria-label="通知"
      >
        <div class="relative">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
            />
          </svg>
          <span
            v-if="unreadCount > 0"
            class="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 text-[10px] font-bold bg-destructive text-destructive-foreground rounded-full flex items-center justify-center"
          >
            {{ unreadCount > 99 ? '99+' : unreadCount }}
          </span>
        </div>
        <span class="text-xs mt-1 font-medium">通知</span>
      </button>

      <button
        @click="navigateTo(isAuthenticated ? `/user/${user?.id}` : '/login')"
        class="flex flex-col items-center justify-center flex-1 h-full touch-target transition-all duration-200"
        :class="isProfileActive ? 'text-primary' : 'text-muted-foreground'"
        aria-label="我的"
      >
        <div class="relative">
          <div
            v-if="isAuthenticated && user?.avatar"
            class="w-6 h-6 rounded-full overflow-hidden ring-2 transition-all duration-200"
            :class="isProfileActive ? 'ring-primary' : 'ring-transparent'"
          >
            <img :src="user.avatar" :alt="user.username" class="w-full h-full object-cover" />
          </div>
          <svg v-else class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
            />
          </svg>
        </div>
        <span class="text-xs mt-1 font-medium">{{ isAuthenticated ? '我的' : '登录' }}</span>
      </button>
    </div>

    <QuickActionsSheet v-model="showQuickActions" @action="handleQuickAction" />
  </nav>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import QuickActionsSheet from './QuickActionsSheet.vue'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const showQuickActions = ref(false)

const isAuthenticated = computed(() => authStore.isAuthenticated)
const user = computed(() => authStore.user)
const unreadCount = computed(() => authStore.unreadNotificationCount || 0)

const navItems = [
  {
    to: '/',
    label: '首页',
    icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2l-7-7-7 7M18 10v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6'
  },
  {
    to: '/blogs',
    label: '博客',
    icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z'
  },
  {
    to: '/columns',
    label: '专栏',
    icon: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10'
  },
  {
    to: '/dynamics',
    label: '动态',
    icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z'
  }
]

const isActive = (path) => {
  if (path === '/') {
    return route.path === '/'
  }
  return route.path.startsWith(path)
}

const isProfileActive = computed(() => {
  if (!isAuthenticated.value || !user.value) return false
  return route.path === `/user/${user.value.id}` || route.path.startsWith('/settings') || route.path.startsWith('/my-')
})

const navigateTo = (path) => {
  router.push(path)
}

const handleQuickAction = (action) => {
  showQuickActions.value = false
  switch (action) {
    case 'blog':
      router.push('/blog/create')
      break
    case 'dynamic':
      router.push('/dynamics?create=true')
      break
    case 'column':
      router.push('/columns/create')
      break
  }
}
</script>

<style scoped>
@keyframes pulse-slow {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

.animate-pulse-slow {
  animation: pulse-slow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

.safe-area-inset {
  padding-bottom: env(safe-area-inset-bottom, 0);
}
</style>
