<template>
  <header class="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md shadow-sm">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-16">
        <!-- Logo -->
        <div class="flex items-center">
          <router-link to="/" class="flex items-center space-x-2">
            <span class="text-2xl font-bold font-serif text-slate-800">静心启慧</span>
          </router-link>
        </div>

        <!-- Desktop Navigation -->
        <nav class="hidden md:flex items-center space-x-6">
          <router-link
            to="/"
            class="text-base text-slate-700 hover:text-blue-500 transition-colors duration-200"
            active-class="text-blue-500 font-medium"
          >
            首页
          </router-link>
          <router-link
            to="/blogs"
            class="text-base text-slate-700 hover:text-blue-500 transition-colors duration-200"
            active-class="text-blue-500 font-medium"
          >
            博客
          </router-link>
          <router-link
            to="/columns"
            class="text-base text-slate-700 hover:text-blue-500 transition-colors duration-200"
            active-class="text-blue-500 font-medium"
          >
            专栏
          </router-link>
          <router-link
            to="/questions"
            class="text-base text-slate-700 hover:text-blue-500 transition-colors duration-200"
            active-class="text-blue-500 font-medium"
          >
            问答
          </router-link>
          <router-link
            v-if="isAuthenticated"
            to="/dynamics"
            class="text-base text-slate-700 hover:text-blue-500 transition-colors duration-200"
            active-class="text-blue-500 font-medium"
          >
            动态
          </router-link>
        </nav>

        <!-- Search Bar -->
        <div class="hidden md:flex items-center flex-1 max-w-md mx-8">
          <SearchBox />
        </div>

        <!-- User Menu -->
        <div class="hidden md:flex items-center space-x-4">
          <template v-if="isAuthenticated">
            <!-- Notification Bell -->
            <NotificationBell ref="notificationBell" />
            
            <!-- Create Button -->
            <el-dropdown trigger="click" @command="handleCreate">
              <button
                class="px-4 py-2 bg-blue-500 text-white rounded-lg
                       hover:bg-blue-600 active:bg-blue-700
                       transition-colors duration-200 font-medium text-base"
              >
                创作
                <svg class="inline-block w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="blog">写博客</el-dropdown-item>
                  <el-dropdown-item command="question">提问题</el-dropdown-item>
                  <el-dropdown-item command="dynamics">发动态</el-dropdown-item>
                  <el-dropdown-item command="column">创建专栏</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>

            <!-- User Avatar Dropdown -->
            <el-dropdown trigger="click" @command="handleUserMenu">
              <div class="flex items-center cursor-pointer">
                <UserAvatar 
                  :user="user"
                  size="md"
                  custom-class="border-2 border-slate-200 hover:border-blue-400 transition-colors duration-200"
                />
              </div>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="profile">
                    <div class="flex items-center space-x-2">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span>个人主页</span>
                    </div>
                  </el-dropdown-item>
                  <el-dropdown-item command="my-blogs">
                    <div class="flex items-center space-x-2">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <span>我的博客</span>
                    </div>
                  </el-dropdown-item>
                  <el-dropdown-item command="notifications">
                    <div class="flex items-center space-x-2">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                      </svg>
                      <span>通知中心</span>
                    </div>
                  </el-dropdown-item>
                  <el-dropdown-item command="collections">
                    <div class="flex items-center space-x-2">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                      </svg>
                      <span>我的收藏</span>
                    </div>
                  </el-dropdown-item>
                  <el-dropdown-item command="following">
                    <div class="flex items-center space-x-2">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <span>我的关注</span>
                    </div>
                  </el-dropdown-item>
                  <el-dropdown-item command="settings">
                    <div class="flex items-center space-x-2">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span>设置</span>
                    </div>
                  </el-dropdown-item>
                  <el-dropdown-item divided command="logout">
                    <div class="flex items-center space-x-2 text-red-500">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                      </svg>
                      <span>退出登录</span>
                    </div>
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>

          <template v-else>
            <router-link
              to="/login"
              class="px-6 py-2 text-slate-700 hover:text-blue-500
                     transition-colors duration-200 font-medium text-base
                     border border-slate-300 rounded-lg hover:border-blue-500"
            >
              登录
            </router-link>
            <router-link
              to="/register"
              class="px-6 py-2 bg-blue-500 text-white rounded-lg
                     hover:bg-blue-600 active:bg-blue-700
                     transition-all duration-200 font-medium text-base
                     shadow-sm hover:shadow-md"
            >
              注册
            </router-link>
          </template>
        </div>

        <!-- Mobile Menu Button -->
        <button
          class="md:hidden p-2 rounded-lg hover:bg-slate-100 transition-colors duration-200"
          @click="mobileMenuOpen = !mobileMenuOpen"
        >
          <svg class="w-6 h-6 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              v-if="!mobileMenuOpen"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M4 6h16M4 12h16M4 18h16"
            />
            <path
              v-else
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>
    </div>

    <!-- Mobile Menu -->
    <transition
      enter-active-class="transition ease-out duration-200"
      enter-from-class="opacity-0 -translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition ease-in duration-150"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 -translate-y-1"
    >
      <div v-if="mobileMenuOpen" class="md:hidden border-t border-slate-200 bg-white">
        <div class="px-4 py-4 space-y-3">
          <!-- Mobile Search -->
          <div class="relative">
            <SearchBox
              placeholder="搜索..."
              input-class="w-full px-4 py-2 pl-10 pr-10 border border-slate-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all duration-200 text-base"
            />
          </div>

          <!-- Mobile Navigation -->
          <nav class="space-y-2">
            <router-link
              to="/"
              class="block px-4 py-2 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors duration-200"
              @click="mobileMenuOpen = false"
            >
              首页
            </router-link>
            <router-link
              to="/blogs"
              class="block px-4 py-2 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors duration-200"
              @click="mobileMenuOpen = false"
            >
              博客
            </router-link>
            <router-link
              to="/columns"
              class="block px-4 py-2 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors duration-200"
              @click="mobileMenuOpen = false"
            >
              专栏
            </router-link>
            <router-link
              to="/questions"
              class="block px-4 py-2 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors duration-200"
              @click="mobileMenuOpen = false"
            >
              问答
            </router-link>
            <router-link
              v-if="isAuthenticated"
              to="/dynamics"
              class="block px-4 py-2 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors duration-200"
              @click="mobileMenuOpen = false"
            >
              动态
            </router-link>
          </nav>

          <!-- Mobile User Menu -->
          <div v-if="isAuthenticated" class="pt-3 border-t border-slate-200 space-y-2">
            <router-link
              to="/notifications"
              class="block px-4 py-2 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors duration-200"
              @click="mobileMenuOpen = false"
            >
              通知中心
            </router-link>
            <router-link
              to="/blog/create"
              class="block px-4 py-2 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors duration-200"
              @click="mobileMenuOpen = false"
            >
              写博客
            </router-link>
            <router-link
              to="/qa/create"
              class="block px-4 py-2 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors duration-200"
              @click="mobileMenuOpen = false"
            >
              提问题
            </router-link>
            <router-link
              :to="`/user/${user?.id}`"
              class="block px-4 py-2 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors duration-200"
              @click="mobileMenuOpen = false"
            >
              个人主页
            </router-link>
            <router-link
              to="/my-blogs"
              class="block px-4 py-2 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors duration-200"
              @click="mobileMenuOpen = false"
            >
              我的博客
            </router-link>
            <router-link
              to="/my-collections"
              class="block px-4 py-2 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors duration-200"
              @click="mobileMenuOpen = false"
            >
              我的收藏
            </router-link>
            <router-link
              to="/my-following"
              class="block px-4 py-2 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors duration-200"
              @click="mobileMenuOpen = false"
            >
              我的关注
            </router-link>
            <router-link
              to="/settings"
              class="block px-4 py-2 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors duration-200"
              @click="mobileMenuOpen = false"
            >
              设置
            </router-link>
            <button
              class="w-full text-left px-4 py-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors duration-200"
              @click="handleLogout"
            >
              退出登录
            </button>
          </div>

          <div v-else class="pt-3 border-t border-slate-200 space-y-2">
            <router-link
              to="/login"
              class="block px-4 py-2 text-center text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors duration-200"
              @click="mobileMenuOpen = false"
            >
              登录
            </router-link>
            <router-link
              to="/register"
              class="block px-4 py-2 text-center bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors duration-200"
              @click="mobileMenuOpen = false"
            >
              注册
            </router-link>
          </div>
        </div>
      </div>
    </transition>
  </header>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ElMessage } from 'element-plus'
import UserAvatar from '@/components/common/UserAvatar.vue'
import SearchBox from '@/components/common/SearchBox.vue'
import NotificationBell from '@/components/common/NotificationBell.vue'

const router = useRouter()
const authStore = useAuthStore()

const mobileMenuOpen = ref(false)

const isAuthenticated = computed(() => authStore.isAuthenticated)
const user = computed(() => authStore.user)

const handleCreate = (command) => {
  switch (command) {
    case 'blog':
      router.push('/blog/create')
      break
    case 'question':
      router.push('/qa/create')
      break
    case 'column':
      router.push('/columns/create')
      break
    case 'dynamics':
      router.push('/dynamics')
      break

  }
}

const handleUserMenu = (command) => {
  // 确保 user 存在
  if (!user.value) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }

  switch (command) {
    case 'profile':
      router.push(`/user/${user.value.id}`)
      break
    case 'my-blogs':
      router.push('/my-blogs')
      break
    case 'notifications':
      router.push('/notifications')
      break
    case 'collections':
      router.push('/my-collections')
      break
    case 'following':
      router.push('/my-following')
      break
    case 'settings':
      router.push('/settings')
      break
    case 'logout':
      handleLogout()
      break
  }
}

const handleLogout = async () => {
  try {
    await authStore.logout()
    ElMessage.success('退出登录成功')
    router.push('/login')
    mobileMenuOpen.value = false
  } catch (error) {
    ElMessage.error('退出登录失败')
  }
}
</script>
