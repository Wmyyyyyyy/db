<template>
  <header class="fixed top-0 left-0 right-0 z-[60] bg-card/90 backdrop-blur-md shadow-sm">
    <div class="container-responsive">
      <div class="flex items-center justify-between h-16">
        <!-- Logo -->
        <div class="flex items-center">
          <router-link to="/" class="flex flex-col items-start space-y-0.5 group">
            <span class="text-2xl font-bold font-serif text-foreground tracking-wide group-hover:text-primary transition-colors duration-300">静心启慧</span>
            <span class="text-xs text-muted-foreground/70 tracking-[0.2em] font-light italic group-hover:text-muted-foreground transition-colors duration-300">心有所静，慧有所启</span>
          </router-link>
        </div>

        <!-- Desktop Navigation -->
        <nav class="hidden md:flex items-center space-x-6">
          <router-link
            to="/"
            class="text-base text-card-foreground hover:text-primary transition-colors duration-300"
            active-class="text-primary font-medium"
          >
            首页
          </router-link>
          <router-link
            to="/blogs"
            class="text-base text-card-foreground hover:text-primary transition-colors duration-300"
            active-class="text-primary font-medium"
          >
            博客
          </router-link>
          <router-link
            to="/columns"
            class="text-base text-card-foreground hover:text-primary transition-colors duration-300"
            active-class="text-primary font-medium"
          >
            专栏
          </router-link>
          <router-link
            to="/dynamics"
            class="text-base text-card-foreground hover:text-primary transition-colors duration-300"
            active-class="text-primary font-medium"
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
                class="px-4 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 active:bg-primary/80 transition-all duration-300 ease-in-out font-medium text-base transform hover:scale-105 shadow-sm hover:shadow-md touch-target touch-feedback"
              >
                创作
                <svg
                  class="inline-block w-4 h-4 ml-1"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="blog">写博客</el-dropdown-item>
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
                  custom-class="border-2 border-border hover:border-primary transition-colors duration-300"
                />
              </div>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="profile">
                    <div class="flex items-center space-x-2">
                      <svg class="w-4 h-4"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                        />
                      </svg>
                      <span>个人主页</span>
                    </div>
                  </el-dropdown-item>
                  <el-dropdown-item command="my-blogs">
                    <div class="flex items-center space-x-2">
                      <svg class="w-4 h-4"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                      </svg>
                      <span>我的博客</span>
                    </div>
                  </el-dropdown-item>
                  <el-dropdown-item command="notifications">
                    <div class="flex items-center space-x-2">
                      <svg class="w-4 h-4"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                        />
                      </svg>
                      <span>通知中心</span>
                    </div>
                  </el-dropdown-item>
                  <el-dropdown-item command="collections">
                    <div class="flex items-center space-x-2">
                      <svg class="w-4 h-4"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
                        />
                      </svg>
                      <span>我的收藏</span>
                    </div>
                  </el-dropdown-item>
                  <el-dropdown-item command="following">
                    <div class="flex items-center space-x-2">
                      <svg class="w-4 h-4"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                        />
                      </svg>
                      <span>我的关注</span>
                    </div>
                  </el-dropdown-item>
                  <el-dropdown-item command="settings">
                    <div class="flex items-center space-x-2">
                      <svg class="w-4 h-4"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                        />
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                      <span>设置</span>
                    </div>
                  </el-dropdown-item>
                  <el-dropdown-item divided command="logout">
                    <div class="flex items-center space-x-2 text-destructive">
                      <svg class="w-4 h-4"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                        />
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
              class="px-6 py-3 text-card-foreground hover:text-primary transition-all duration-300 ease-in-out font-medium text-base border border-border rounded-lg hover:border-primary touch-target inline-block touch-feedback"
            >
              登录
            </router-link>
            <router-link
              to="/register"
              class="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 active:bg-primary/80 transition-all duration-300 ease-in-out font-medium text-base shadow-sm hover:shadow-md transform hover:scale-105 touch-target inline-block touch-feedback"
            >
              注册
            </router-link>
          </template>
        </div>

        <!-- Mobile Menu Button -->
        <button
          class="md:hidden p-3 rounded-lg hover:bg-muted transition-colors duration-150 active:bg-accent active:scale-95 cursor-pointer select-none"
          @click="toggleMobileMenu"
          aria-label="打开菜单"
        >
          <svg
            class="w-6 h-6 text-foreground"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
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

    <!-- Mobile Menu Backdrop -->
    <div 
      v-if="mobileMenuOpen" 
      class="md:hidden fixed inset-0 z-[998] bg-black/50 backdrop-blur-sm touch-none"
      @click="mobileMenuOpen = false"
    ></div>
    
    <!-- Mobile Menu Slide Panel -->
    <div 
      v-if="mobileMenuOpen" 
      class="fixed left-0 top-16 bottom-0 z-[9999] w-72 max-w-[85vw] bg-white dark:bg-gray-900 border-r border-border shadow-2xl"
      role="dialog"
      aria-label="移动菜单"
    >
        <div class="flex flex-col min-h-screen bg-card">
          <!-- Mobile Menu Header -->
          <div class="px-4 py-3 border-b border-border flex items-center justify-between">
            <h2 class="text-lg font-semibold text-foreground">菜单</h2>
            <button
              @click="mobileMenuOpen = false"
              class="p-2 rounded-lg hover:bg-accent focus:outline-none focus:ring-2 focus:ring-ring"
              aria-label="关闭菜单"
            >
              <svg
                class="w-5 h-5 text-foreground"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
          
          <!-- Mobile Menu Content -->
          <div class="flex-1 overflow-y-auto p-4 space-y-4">
            <!-- Mobile Navigation -->
            <nav class="space-y-1">
              <router-link
              to="/"
              class="block px-4 py-3 text-base text-card-foreground hover:text-primary rounded-lg hover:bg-accent transition-colors duration-150 active:bg-accent/80"
              @click="mobileMenuOpen = false"
            >
              首页
            </router-link>
            <router-link
              to="/blogs"
              class="block px-4 py-3 text-base text-card-foreground hover:text-primary rounded-lg hover:bg-accent transition-colors duration-150 active:bg-accent/80"
              @click="mobileMenuOpen = false"
            >
              博客
            </router-link>
            <router-link
              to="/columns"
              class="block px-4 py-3 text-base text-card-foreground hover:text-primary rounded-lg hover:bg-accent transition-colors duration-150 active:bg-accent/80"
              @click="mobileMenuOpen = false"
            >
              专栏
            </router-link>
            <router-link
              to="/dynamics"
              class="block px-4 py-3 text-base text-card-foreground hover:text-primary rounded-lg hover:bg-accent transition-colors duration-150 active:bg-accent/80"
              @click="mobileMenuOpen = false"
            >
              动态
            </router-link>
            </nav>
            
            <!-- Auth Links -->
            <div v-if="!isAuthenticated" class="space-y-2 pt-4 border-t border-border">
              <router-link
                to="/login"
                class="block w-full px-4 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 active:bg-primary/80 transition-colors duration-150 text-center"
                @click="mobileMenuOpen = false"
              >
                登录
              </router-link>
              <router-link
                to="/register"
                class="block w-full px-4 py-3 border border-border rounded-lg hover:bg-accent active:bg-accent/80 transition-colors duration-150 text-center"
                @click="mobileMenuOpen = false"
              >
                注册
              </router-link>
            </div>
            
            <div v-else class="space-y-2 pt-4 border-t border-border">
              <button
                @click="[mobileMenuOpen = false, router.push(`/user/${user?.id}`)]"
                class="w-full text-left px-4 py-3 text-base text-card-foreground hover:text-primary rounded-lg hover:bg-accent active:bg-accent/80 transition-colors duration-150"
              >
                个人主页
              </button>
              <button
                @click="[mobileMenuOpen = false, router.push('/my-blogs')]"
                class="w-full text-left px-4 py-3 text-base text-card-foreground hover:text-primary rounded-lg hover:bg-accent active:bg-accent/80 transition-colors duration-150"
              >
                我的博客
              </button>
              <button
                @click="[mobileMenuOpen = false, router.push('/notifications')]"
                class="w-full text-left px-4 py-3 text-base text-card-foreground hover:text-primary rounded-lg hover:bg-accent active:bg-accent/80 transition-colors duration-150"
              >
                通知中心
              </button>
              <button
                @click="handleLogout"
                class="w-full text-left px-4 py-3 text-base text-destructive hover:bg-destructive/10 active:bg-destructive/20 transition-colors duration-150"
              >
                退出登录
              </button>
            </div>
          </div>
        </div>
    </div>
  </header>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ElMessage, ElMessageBox } from 'element-plus'
import UserAvatar from '@/components/common/UserAvatar.vue'
import SearchBox from '@/components/common/SearchBox.vue'
import NotificationBell from '@/components/common/NotificationBell.vue'

const router = useRouter()
const authStore = useAuthStore()

const mobileMenuOpen = ref(false)

const isAuthenticated = computed(() => authStore.isAuthenticated)
const user = computed(() => authStore.user)

const toggleMobileMenu = () => {
  mobileMenuOpen.value = !mobileMenuOpen.value
}

const handleCreate = command => {
  switch (command) {
  case 'blog':
    router.push('/blog/create')
    break
  case 'column':
    router.push('/columns/create')
    break
  case 'dynamics':
    router.push('/dynamics')
    break
  }
}

const handleUserMenu = command => {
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
    await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      confirmButtonText: '退出',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await authStore.logout()
    ElMessage.success('退出登录成功')
    router.push('/login')
    mobileMenuOpen.value = false
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('退出登录失败')
    }
  }
}
</script>

<style scoped>
/* 自定义缓动函数 */
.ease-out-expo {
  transition-timing-function: cubic-bezier(0.19, 1, 0.22, 1);
}

.ease-in-expo {
  transition-timing-function: cubic-bezier(0.95, 0.05, 0.795, 0.035);
}

/* 确保触摸目标最小44px */
.touch-target {
  min-height: 2.75rem; /* 44px */
  min-width: 2.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 移动端菜单滚动优化 */
@media (max-width: 767px) {
  .overflow-y-auto {
    -webkit-overflow-scrolling: touch;
    scrollbar-width: thin;
  }
  
  .overflow-y-auto::-webkit-scrollbar {
    width: 6px;
  }
  
  .overflow-y-auto::-webkit-scrollbar-track {
    background: transparent;
  }
  
  .overflow-y-auto::-webkit-scrollbar-thumb {
    background: rgba(0, 0, 0, 0.2);
    border-radius: 3px;
  }
  
  .dark .overflow-y-auto::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.2);
  }
}

/* 防止移动端意外缩放 */
@media (max-width: 767px) {
  .touch-none {
    touch-action: none;
  }
}
</style>
