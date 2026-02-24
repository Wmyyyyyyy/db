<template>
  <div class="home-page">
    <!-- 主要内容区域 -->
    <div class="content-grid" :style="contentGridStyle">
      <!-- 左侧主内容 -->
      <div class="main-content">
        <!-- 热门文章 -->
        <section class="section">
          <div class="section-header">
            <h2 class="section-title font-serif">热门文章</h2>
            <router-link to="/blogs" class="more-link">
              查看更多 <el-icon><ArrowRight /></el-icon>
            </router-link>
          </div>

          <div v-loading="loadingBlogs" class="blog-list">
            <BlogCard
              v-for="blog in hotBlogs"
              :key="blog.id"
              :blog="blog"
              @click="goToBlogDetail(blog.id)"
            />
            <el-empty v-if="!loadingBlogs && hotBlogs.length === 0" description="暂无热门文章" />
          </div>
        </section>
      </div>

      <!-- 右侧边栏 -->
      <aside v-if="isWideLayout" class="sidebar">
        <!-- 推荐专栏 -->
        <section class="sidebar-section">
          <h3 class="sidebar-title font-serif">推荐专栏</h3>
          <div v-loading="loadingColumns" class="column-list">
            <div
              v-for="column in recommendedColumns"
              :key="column.id"
              class="column-item"
              @click="goToColumnDetail(column.id)"
            >
              <div class="column-cover">
                <img
                  v-if="column.cover_image"
                  :src="getImageUrl(column.cover_image)"
                  :alt="column.name"
                  loading="lazy"
                  @error="handleColumnCoverError"
                />
                <div v-else class="column-cover-placeholder">
                  <el-icon><Collection /></el-icon>
                </div>
              </div>
              <div class="column-info">
                <h4 class="column-name">{{ column.name }}</h4>
                <p class="column-stats">
                  {{ column.post_count }} 篇文章 · {{ column.subscriber_count }} 订阅
                </p>
              </div>
            </div>
            <el-empty
              v-if="!loadingColumns && recommendedColumns.length === 0"
              description="暂无推荐专栏"
            />
          </div>
        </section>

        <!-- 热门标签 -->
        <section class="sidebar-section mt-6">
          <h3 class="sidebar-title font-serif">热门标签</h3>
          <div v-loading="loadingTags" class="tags-container">
            <span
              v-for="tag in hotTags"
              :key="tag.id"
              class="tag-item"
              @click="goToTagSearch(tag.name)"
            >
              {{ tag.name }}
            </span>
            <el-empty v-if="!loadingTags && hotTags.length === 0" description="暂无热门标签" />
          </div>
        </section>

        <!-- 活跃用户 -->
        <section class="sidebar-section mt-6">
          <h3 class="sidebar-title font-serif">活跃作者</h3>
          <div v-loading="loadingActiveUsers" class="user-list">
            <UserInfo
              v-for="user in activeUsers"
              :key="user.id"
              :user="user"
              avatar-size="md"
              name-weight="medium"
              gap="3"
              clickable
              custom-class="user-item"
              @click="goToUserProfile(user.id)"
            >
              <template #extra>
                <p class="user-stats">{{ user.blog_count }} 篇文章</p>
              </template>
            </UserInfo>
            <el-empty
              v-if="!loadingActiveUsers && activeUsers.length === 0"
              description="暂无活跃作者"
            />
          </div>
        </section>
      </aside>

      <!-- 平板端侧边栏内容（在主内容下方显示） -->
      <div v-else class="sidebar-mobile mt-8">
        <div class="space-y-6">
          <!-- 推荐专栏 -->
          <section class="sidebar-section">
            <h3 class="sidebar-title font-serif">推荐专栏</h3>
            <div v-loading="loadingColumns" class="column-list">
              <div
                v-for="column in recommendedColumns"
                :key="column.id"
                class="column-item"
                @click="goToColumnDetail(column.id)"
              >
                <div class="column-cover">
                  <img
                    v-if="column.cover_image"
                    :src="getImageUrl(column.cover_image)"
                    :alt="column.name"
                    loading="lazy"
                    @error="handleColumnCoverError"
                  />
                  <div v-else class="column-cover-placeholder">
                    <el-icon><Collection /></el-icon>
                  </div>
                </div>
                <div class="column-info">
                  <h4 class="column-name">{{ column.name }}</h4>
                  <p class="column-stats">
                    {{ column.post_count }} 篇文章 · {{ column.subscriber_count }} 订阅
                  </p>
                </div>
              </div>
              <el-empty
                v-if="!loadingColumns && recommendedColumns.length === 0"
                description="暂无推荐专栏"
              />
            </div>
          </section>

          <!-- 热门标签 -->
          <section class="sidebar-section mt-6">
            <h3 class="sidebar-title font-serif">热门标签</h3>
            <div v-loading="loadingTags" class="tags-container">
              <span
                v-for="tag in hotTags"
                :key="tag.id"
                class="tag-item"
                @click="goToTagSearch(tag.name)"
              >
                {{ tag.name }}
              </span>
              <el-empty v-if="!loadingTags && hotTags.length === 0" description="暂无热门标签" />
            </div>
          </section>

          <!-- 活跃用户 -->
          <section class="sidebar-section mt-6">
            <h3 class="sidebar-title font-serif">活跃作者</h3>
            <div v-loading="loadingActiveUsers" class="user-list">
              <UserInfo
                v-for="user in activeUsers"
                :key="user.id"
                :user="user"
                avatar-size="md"
                name-weight="medium"
                gap="3"
                clickable
                custom-class="user-item"
                @click="goToUserProfile(user.id)"
              >
                <template #extra>
                  <p class="user-stats">{{ user.blog_count }} 篇文章</p>
                </template>
              </UserInfo>
              <el-empty
                v-if="!loadingActiveUsers && activeUsers.length === 0"
                description="暂无活跃作者"
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ArrowRight, Collection } from '@element-plus/icons-vue'
import BlogCard from '@/components/blog/BlogCard.vue'
import UserInfo from '@/components/common/UserInfo.vue'
import { useHomePage } from '@/composables/useHomePage'

const {
  hotBlogs,
  recommendedColumns,
  hotTags,
  activeUsers,
  loadingBlogs,
  loadingColumns,
  loadingTags,
  loadingActiveUsers,
  contentGridStyle,
  isWideLayout,
  goToBlogDetail,
  goToColumnDetail,
  goToTagSearch,
  goToUserProfile,
  handleColumnCoverError,
  getImageUrl,
} = useHomePage()
</script>

<style src="./Home.layout.css" scoped></style>
<style src="./Home.sidebar.css" scoped></style>
<style src="./Home.widgets.css" scoped></style>


