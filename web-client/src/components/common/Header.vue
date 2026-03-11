<template>
  <header
    class="fixed top-0 left-0 right-0 z-[var(--z-fixed)] bg-card/90 backdrop-blur-md shadow-sm lg:shadow-sm"
  >
    <div class="container-responsive">
      <div class="flex items-center justify-between h-16">
        <!-- Logo -->
        <div class="flex items-center">
          <router-link to="/" class="flex items-center gap-3 group">
            <div
              class="relative w-10 h-10 flex items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white transition-all duration-300 shadow-sm group-hover:shadow-md group-hover:scale-105"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="w-6 h-6 transform group-hover:rotate-12 transition-transform duration-500"
              >
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
              </svg>
            </div>
            <div class="flex flex-col items-start space-y-0.5">
              <span
                class="text-2xl font-bold font-serif text-foreground tracking-wide group-hover:text-primary transition-colors duration-200"
                >静心启慧</span
              >
              <span
                class="text-xs text-muted-foreground/70 tracking-[0.2em] font-light italic group-hover:text-muted-foreground transition-colors duration-200 hidden sm:block"
                >心有所静，慧有所启</span
              >
            </div>
          </router-link>
        </div>

        <!-- Desktop Navigation -->
        <nav class="hidden lg:flex items-center space-x-6" aria-label="主导航">
          <router-link
            to="/"
            class="text-base text-card-foreground hover:text-primary transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary/50 rounded px-2 py-1"
            active-class="text-primary font-medium"
          >
            首页
          </router-link>
          <router-link
            to="/blogs"
            class="text-base text-card-foreground hover:text-primary transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary/50 rounded px-2 py-1"
            active-class="text-primary font-medium"
          >
            博客
          </router-link>
          <router-link
            to="/columns"
            class="text-base text-card-foreground hover:text-primary transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary/50 rounded px-2 py-1"
            active-class="text-primary font-medium"
          >
            专栏
          </router-link>
          <router-link
            to="/dynamics"
            class="text-base text-card-foreground hover:text-primary transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary/50 rounded px-2 py-1"
            active-class="text-primary font-medium"
          >
            动态
          </router-link>
        </nav>

        <!-- Search Bar (Desktop) -->
        <div class="hidden lg:flex items-center flex-1 max-w-md mx-8">
          <SearchBox />
        </div>

        <!-- User Menu (Desktop) -->
        <div class="hidden lg:flex items-center space-x-4">
          <template v-if="isAuthenticated">
            <NotificationBell ref="notificationBell" />

            <el-dropdown trigger="click" @command="handleCreate">
              <button
                class="px-4 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 active:bg-primary/80 transition-all duration-200 ease-in-out font-medium text-base transform hover:scale-105 shadow-sm hover:shadow-md touch-target touch-feedback focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                创作
                <svg
                  class="inline-block w-4 h-4 ml-1"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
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

            <el-dropdown trigger="click" @command="handleUserMenu">
              <div
                class="flex items-center cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/50 rounded-full"
              >
                <UserAvatar
                  :user="user"
                  size="md"
                  custom-class="border-2 border-border hover:border-primary transition-colors duration-200"
                />
              </div>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="profile">
                    <div class="flex items-center space-x-2">
                      <svg
                        class="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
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
                      <svg
                        class="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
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
                      <svg
                        class="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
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
                      <svg
                        class="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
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
                      <svg
                        class="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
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
                      <svg
                        class="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.0666c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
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
                      <svg
                        class="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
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
              class="px-6 py-3 text-card-foreground hover:text-primary transition-all duration-200 ease-in-out font-medium text-base border border-border rounded-lg hover:border-primary touch-target inline-block touch-feedback focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              登录
            </router-link>
            <router-link
              to="/register"
              class="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 active:bg-primary/80 transition-all duration-200 ease-in-out font-medium text-base shadow-sm hover:shadow-md transform hover:scale-105 touch-target inline-block touch-feedback focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              注册
            </router-link>
          </template>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup>
  import { computed } from 'vue'
  import { useRouter } from 'vue-router'
  import { useAuthStore } from '@/stores/auth'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import UserAvatar from '@/components/common/UserAvatar.vue'
  import SearchBox from '@/components/common/SearchBox.vue'
  import NotificationBell from '@/components/common/NotificationBell.vue'

  const router = useRouter()
  const authStore = useAuthStore()

  const isAuthenticated = computed(() => authStore.isAuthenticated)
  const user = computed(() => authStore.user)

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
    } catch (error) {
      if (error !== 'cancel') {
        ElMessage.error('退出登录失败')
      }
    }
  }
</script>

<style scoped src="./Header.css"></style>
