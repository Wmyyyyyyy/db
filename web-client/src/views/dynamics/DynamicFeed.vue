<template>
  <div class="dynamic-feed-page min-h-screen bg-background pt-16">
    <div class="container-responsive py-6 md:py-10">
      <PageHeading title="动态广场" subtitle="观心自在，随缘自适" />

      <div class="flex flex-col gap-6">
        <div class="min-w-0 flex-1">
          <FeedToolbar
            :filter-type="filterType"
            :dynamic-type="dynamicType"
            :sort-by="sortBy"
            :active-filter-label="activeFilterLabel"
            :active-type-label="activeTypeLabel"
            :active-sort-label="activeSortLabel"
            @filter-change="handleFilterChange"
            @type-change="handleTypeChange"
            @sort-change="handleSortChange"
          />

          <div v-loading="loading">
            <DynamicCard
              v-for="dynamic in dynamics"
              :key="dynamic.id"
              :dynamic="dynamic"
              @delete="handleDelete"
              @refresh="loadDynamics"
            />

            <div
              v-if="!loading && dynamics.length === 0"
              class="bg-card rounded-xl shadow-sm border border-border p-8 md:p-16 text-center"
            >
              <el-empty description="暂无动态">
                <template v-if="filterType === 'following' && !authStore.isAuthenticated">
                  <p class="text-muted-foreground mb-4">登录后可以查看关注用户的动态</p>
                  <el-button type="primary" @click="goToLogin">立即登录</el-button>
                </template>
                <template v-else-if="filterType === 'following' && authStore.isAuthenticated">
                  <p class="text-muted-foreground mb-4">关注一些用户，查看他们的动态吧</p>
                  <el-button type="primary" @click="goToDiscoverUsers">发现用户</el-button>
                </template>
                <template v-else>
                  <p class="text-muted-foreground mb-4">还没有人发布动态</p>
                  <el-button
                    v-if="authStore.isAuthenticated"
                    type="primary"
                    @click="goToCreateDynamic"
                  >
                    发布第一条动态
                  </el-button>
                </template>
              </el-empty>
            </div>

            <div v-if="hasMore && dynamics.length > 0" class="flex justify-center mt-6">
              <el-button @click="loadMore" :loading="loadingMore">加载更多</el-button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { useAuthStore } from '@/stores/auth'
  import PageHeading from '@/components/common/PageHeading.vue'
  import DynamicCard from '@/components/dynamic/DynamicCard.vue'
  import FeedToolbar from '@/components/dynamic/FeedToolbar.vue'
  import { useDynamicFeed } from '@/composables/useDynamicFeed'

  const authStore = useAuthStore()

  const {
    dynamics,
    loading,
    loadingMore,
    hasMore,
    filterType,
    dynamicType,
    sortBy,
    activeFilterLabel,
    activeTypeLabel,
    activeSortLabel,
    loadDynamics,
    loadMore,
    handleFilterChange,
    handleTypeChange,
    handleSortChange,
    handleDelete,
    goToLogin,
    goToDiscoverUsers,
    goToCreateDynamic,
  } = useDynamicFeed()
</script>

<style scoped>
  .dynamic-feed-page {
    min-height: 100vh;
    background: hsl(var(--background));
  }
</style>
