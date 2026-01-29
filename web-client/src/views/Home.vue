<template>
  <div class="home-page">
      <!-- 英雄区域 -->
      <section class="hero-section">
      <div class="hero-content">
        <div class="hero-text">
          <h1 class="hero-title font-serif">静心启慧</h1>
          <p class="hero-subtitle">心有所静，慧有所启</p>
        </div>
      </div>
    </section>

    <!-- 公告区域 -->
    <div v-if="announcements.length > 0" class="announcements-section">
      <el-alert
        v-for="announcement in announcements"
        :key="announcement.id"
        :title="announcement.title"
        :type="getAnnouncementType(announcement.type)"
        :closable="false"
        class="mb-4"
      >
        <div v-html="sanitizeHTML(announcement.content)"></div>
      </el-alert>
    </div>

    <!-- 主要内容区域 -->
    <div class="content-grid">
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

        <!-- 最新问题 -->
        <section class="section mt-8">
          <div class="section-header">
            <h2 class="section-title font-serif">最新问题</h2>
            <router-link to="/questions" class="more-link">
              查看更多 <el-icon><ArrowRight /></el-icon>
            </router-link>
          </div>
          
          <div v-loading="loadingQuestions" class="question-list">
            <QuestionCard
              v-for="question in latestQuestions"
              :key="question.id"
              :question="question"
              @click="goToQuestionDetail(question.id)"
            />
            <el-empty v-if="!loadingQuestions && latestQuestions.length === 0" description="暂无问题" />
          </div>
        </section>
      </div>

      <!-- 右侧边栏 -->
      <aside class="sidebar">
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
            <el-empty v-if="!loadingColumns && recommendedColumns.length === 0" description="暂无推荐专栏" />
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
            <el-empty v-if="!loadingActiveUsers && activeUsers.length === 0" description="暂无活跃作者" />
          </div>
        </section>
      </aside>
    </div>

    <!-- 页脚 -->
    <Footer />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useHead } from '@vueuse/head'
import { ElMessage } from 'element-plus'
import { ArrowRight, Collection } from '@element-plus/icons-vue'
import Footer from '@/components/common/Footer.vue'
import BlogCard from '@/components/blog/BlogCard.vue'
import QuestionCard from '@/components/qa/QuestionCard.vue'
import UserInfo from '@/components/common/UserInfo.vue'
import { blogApi } from '@/api/blog'
import { columnApi } from '@/api/column'
import { qaApi } from '@/api/qa'
import { announcementApi } from '@/api/announcement'
import { tagApi } from '@/api/tag'
import { userApi } from '@/api/user'
import { commonApi } from '@/api/common'
import { sanitizeHTML } from '@/utils/sanitize'
import { isSuccess, getData } from '@/utils/response'
import { getImageUrl } from '@/utils/image'
import { useSEO } from '@/utils/seo'

const router = useRouter()

// 设置首页 SEO
useHead(useSEO({
  title: '首页',
  description: '静心启慧 - 专注于中国传统文化的社区博客平台，提供博客、问答、专栏等功能，心有所静，慧有所启。',
  keywords: '传统文化,博客,问答,专栏,社区,静心启慧',
  url: '/',
}))

// 数据状态
const hotBlogs = ref([])
const latestQuestions = ref([])
const recommendedColumns = ref([])
const announcements = ref([])
const hotTags = ref([])
const activeUsers = ref([])
const stats = ref({
  totalBlogs: 0,
  totalUsers: 0,
  totalQuestions: 0
})

// 加载状态
const loadingBlogs = ref(false)
const loadingQuestions = ref(false)
const loadingColumns = ref(false)
const loadingTags = ref(false)
const loadingActiveUsers = ref(false)

/**
 * 获取公告类型对应的Element Plus类型
 */
const getAnnouncementType = (type) => {
  const typeMap = {
    notice: 'info',
    warning: 'warning',
    important: 'error',
  }
  return typeMap[type] || 'info'
}

/**
 * 加载热门文章
 */
const loadHotBlogs = async () => {
  loadingBlogs.value = true
  try {
    const response = await blogApi.getBlogs({
      page: 1,
      page_size: 6,
      sort: 'popular',
    })
    if (isSuccess(response)) {
      const data = getData(response)
      hotBlogs.value = data.items || []
    }
  } catch (error) {
    console.error('加载热门文章失败:', error)
    ElMessage.error('加载热门文章失败')
  } finally {
    loadingBlogs.value = false
  }
}

/**
 * 加载最新问题
 */
const loadLatestQuestions = async () => {
  loadingQuestions.value = true
  try {
    const response = await qaApi.getQuestions({
      page: 1,
      page_size: 5,
      sort: 'latest',
    })
    if (isSuccess(response)) {
      const data = getData(response)
      latestQuestions.value = data.items || []
    }
  } catch (error) {
    console.error('加载最新问题失败:', error)
    ElMessage.error('加载最新问题失败')
  } finally {
    loadingQuestions.value = false
  }
}

/**
 * 加载推荐专栏
 */
const loadRecommendedColumns = async () => {
  loadingColumns.value = true
  try {
    const response = await columnApi.getColumns({
      page: 1,
      page_size: 5,
      is_recommended: true,
    })
    if (isSuccess(response)) {
      const data = getData(response)
      recommendedColumns.value = data.items || []
    }
  } catch (error) {
    console.error('加载推荐专栏失败:', error)
    ElMessage.error('加载推荐专栏失败')
  } finally {
    loadingColumns.value = false
  }
}

/**
 * 加载公告
 */
const loadAnnouncements = async () => {
  try {
    const response = await announcementApi.getAnnouncements()
    if (isSuccess(response)) {
      const data = getData(response)
      announcements.value = data.items || data || []
    }
  } catch (error) {
    console.error('加载公告失败:', error)
    // 公告加载失败不显示错误消息，静默失败
  }
}

/**
 * 跳转到博客详情
 */
const goToBlogDetail = (blogId) => {
  router.push(`/blog/${blogId}`)
}

/**
 * 跳转到问题详情
 */
const goToQuestionDetail = (questionId) => {
  router.push(`/qa/${questionId}`)
}

/**
 * 跳转到专栏详情
 */
const goToColumnDetail = (columnId) => {
  router.push(`/columns/${columnId}`)
}

/**
 * 加载网站统计数据
 */
const loadStats = async () => {
  try {
    const response = await commonApi.getStatistics()
    if (isSuccess(response)) {
      const data = getData(response)
      stats.value = {
        totalBlogs: data.total_blogs || 0,
        totalUsers: data.total_users || 0,
        totalQuestions: data.total_questions || 0
      }
    }
  } catch (error) {
    console.error('加载统计数据失败:', error)
    // 统计数据加载失败不显示错误消息，使用默认值
    stats.value = {
      totalBlogs: 0,
      totalUsers: 0,
      totalQuestions: 0
    }
  }
}

/**
 * 加载热门标签
 */
const loadHotTags = async () => {
  loadingTags.value = true
  try {
    const response = await tagApi.getTags({
      page: 1,
      page_size: 20,
      sort: 'popular',
    })
    if (isSuccess(response)) {
      const data = getData(response)
      hotTags.value = data.items || []
    }
  } catch (error) {
    console.error('加载热门标签失败:', error)
    ElMessage.error('加载热门标签失败')
  } finally {
    loadingTags.value = false
  }
}

/**
 * 加载活跃用户
 */
const loadActiveUsers = async () => {
  loadingActiveUsers.value = true
  try {
    const response = await userApi.getUsers({
      page: 1,
      page_size: 8,
      sort: 'active',
    })
    if (isSuccess(response)) {
      const data = getData(response)
      activeUsers.value = data.items || []
    }
  } catch (error) {
    console.error('加载活跃用户失败:', error)
    ElMessage.error('加载活跃用户失败')
  } finally {
    loadingActiveUsers.value = false
  }
}

/**
 * 跳转到标签搜索
 */
const goToTagSearch = (tagName) => {
  router.push({
    path: '/search',
    query: { q: tagName, type: 'blog' }
  })
}

/**
 * 跳转到用户主页
 */
const goToUserProfile = (userId) => {
  router.push(`/user/${userId}`)
}

/**
 * 处理专栏封面加载失败
 */
const handleColumnCoverError = (e) => {
  // 使用占位图标，不设置src避免再次触发错误
  e.target.style.display = 'none'
  e.target.parentElement.classList.add('column-cover-placeholder')
  e.target.onerror = null
}

// 页面加载时获取数据
onMounted(() => {
  loadStats()
  loadAnnouncements()
  loadHotBlogs()
  loadLatestQuestions()
  loadRecommendedColumns()
  loadHotTags()
  loadActiveUsers()
})
</script>

<style scoped>
.home-page {
  min-height: calc(100vh - 64px);
  padding-top: 64px; /* Header高度 */
}

/* 英雄区域 */
.hero-section {
  background: linear-gradient(135deg, hsl(var(--primary) / 0.05) 0%, hsl(var(--secondary)) 100%);
  padding: 80px 0 60px;
  position: relative;
  overflow: hidden;
}

/* 添加纸质纹理效果 */
.hero-section::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-image: 
    repeating-linear-gradient(
      0deg,
      rgba(90, 125, 110, 0.03) 0px,
      transparent 1px,
      transparent 2px,
      rgba(90, 125, 110, 0.03) 3px
    );
  pointer-events: none;
}

/* 添加装饰性元素 */
.hero-section::after {
  content: '';
  position: absolute;
  top: -50%;
  right: -10%;
  width: 600px;
  height: 600px;
  background: radial-gradient(circle, hsl(var(--primary) / 0.08) 0%, transparent 70%);
  border-radius: 50%;
  pointer-events: none;
}

.hero-content {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 24px;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 48px;
  align-items: center;
  position: relative;
  z-index: 1;
}

.hero-text {
  max-width: 600px;
}

.hero-title {
  font-size: 3.5rem;
  font-weight: 700;
  color: hsl(var(--primary));
  margin: 0 0 16px 0;
  line-height: 1.2;
  letter-spacing: 0.02em;
  text-shadow: 0 2px 4px rgba(90, 125, 110, 0.1);
}

.hero-subtitle {
  font-size: 1.5rem;
  color: hsl(var(--primary) / 0.7);
  margin: 0 0 24px 0;
  font-weight: 400;
  letter-spacing: 0.05em;
}

.hero-description {
  font-size: 1.125rem;
  color: hsl(var(--card-foreground));
  margin: 0 0 32px 0;
  line-height: 1.8;
}

.hero-actions {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  padding: 14px 36px;
  background: hsl(var(--primary));
  color: hsl(var(--primary-foreground));
  text-decoration: none;
  border-radius: var(--radius);
  font-weight: 500;
  font-size: 1rem;
  transition: all 0.3s ease-in-out;
  box-shadow: 0 2px 8px hsl(var(--primary) / 0.2);
}

.btn-primary:hover {
  background: hsl(var(--primary) / 0.9);
  transform: translateY(-2px);
  box-shadow: 0 4px 16px hsl(var(--primary) / 0.3);
}

.btn-primary:active {
  transform: translateY(0);
}

.btn-secondary {
  display: inline-flex;
  align-items: center;
  padding: 14px 36px;
  background: hsl(var(--card));
  color: hsl(var(--foreground));
  text-decoration: none;
  border-radius: var(--radius);
  font-weight: 500;
  font-size: 1rem;
  border: 2px solid hsl(var(--border));
  transition: all 0.3s ease-in-out;
}

.btn-secondary:hover {
  background: hsl(var(--muted));
  border-color: hsl(var(--primary));
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.btn-secondary:active {
  transform: translateY(0);
}

.hero-stats {
  display: flex;
  flex-direction: column;
  gap: 32px;
  background: hsl(var(--card));
  padding: 40px 32px;
  border-radius: var(--radius);
  box-shadow: 0 10px 40px rgba(90, 125, 110, 0.15);
  border: 1px solid hsl(var(--primary) / 0.2);
  position: relative;
  overflow: hidden;
}

/* 添加装饰性渐变背景 */
.hero-stats::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, hsl(var(--primary)), hsl(var(--primary) / 0.5));
}

.stat-item {
  text-align: center;
  padding: 8px 0;
}

.stat-number {
  font-size: 2.75rem;
  font-weight: 700;
  color: hsl(var(--primary));
  margin-bottom: 8px;
  font-family: 'Noto Sans TC', sans-serif;
  line-height: 1;
}

.stat-label {
  font-size: 0.875rem;
  color: hsl(var(--muted-foreground));
  font-weight: 500;
  letter-spacing: 0.05em;
}

/* 公告区域 */
.announcements-section {
  max-width: 1280px;
  margin: 0 auto;
  padding: 32px 24px;
}

/* 主内容区域 */
.content-grid {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 24px 64px;
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 32px;
}

.main-content {
  min-width: 0;
}

.section {
  background: hsl(var(--card));
  border-radius: var(--radius);
  padding: 28px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  border: 1px solid hsl(var(--border));
  transition: all 0.3s ease-in-out;
  position: relative;
}

/* 添加顶部装饰条 */
.section::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, hsl(var(--primary)), transparent);
  border-radius: var(--radius) var(--radius) 0 0;
  opacity: 0;
  transition: opacity 0.3s ease-in-out;
}

.section:hover {
  box-shadow: 0 8px 24px rgba(90, 125, 110, 0.12);
  border-color: hsl(var(--primary) / 0.3);
  transform: translateY(-2px);
}

.section:hover::before {
  opacity: 1;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 2px solid hsl(var(--border));
}

.section-title {
  font-size: 1.5rem;
  font-weight: 600;
  color: hsl(var(--foreground));
  margin: 0;
  letter-spacing: 0.02em;
  position: relative;
  padding-left: 12px;
}

/* 添加标题装饰 */
.section-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 60%;
  background: hsl(var(--primary));
  border-radius: 2px;
}

.more-link {
  display: flex;
  align-items: center;
  gap: 4px;
  color: hsl(var(--primary));
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s ease;
}

.more-link:hover {
  color: hsl(var(--primary) / 0.8);
  gap: 6px;
}

.blog-list,
.question-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 侧边栏 */
.sidebar {
  position: sticky;
  top: 88px; /* Header高度 + 间距 */
  height: fit-content;
  max-height: calc(100vh - 112px);
  overflow-y: auto;
}

/* 自定义侧边栏滚动条 */
.sidebar::-webkit-scrollbar {
  width: 4px;
}

.sidebar::-webkit-scrollbar-track {
  background: transparent;
}

.sidebar::-webkit-scrollbar-thumb {
  background: hsl(var(--muted));
  border-radius: 2px;
}

.sidebar::-webkit-scrollbar-thumb:hover {
  background: hsl(var(--accent));
}

.sidebar-section {
  background: hsl(var(--card));
  border-radius: var(--radius);
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  border: 1px solid hsl(var(--border));
  transition: all 0.3s ease-in-out;
  position: relative;
}

/* 添加左侧装饰条 */
.sidebar-section::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background: linear-gradient(180deg, hsl(var(--primary)), hsl(var(--primary) / 0.3));
  border-radius: var(--radius) 0 0 var(--radius);
  opacity: 0;
  transition: opacity 0.3s ease-in-out;
}

.sidebar-section:hover {
  box-shadow: 0 8px 20px rgba(90, 125, 110, 0.1);
  border-color: hsl(var(--primary) / 0.3);
  transform: translateX(-2px);
}

.sidebar-section:hover::before {
  opacity: 1;
}

.sidebar-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: hsl(var(--foreground));
  margin: 0 0 20px 0;
  padding-bottom: 12px;
  border-bottom: 2px solid hsl(var(--primary) / 0.2);
  letter-spacing: 0.02em;
  position: relative;
}

/* 添加标题下划线动画 */
.sidebar-title::after {
  content: '';
  position: absolute;
  bottom: -2px;
  left: 0;
  width: 40px;
  height: 2px;
  background: hsl(var(--primary));
  border-radius: 1px;
}

/* 专栏列表 */
.column-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px;
  background: linear-gradient(135deg, hsl(var(--primary) / 0.08), hsl(var(--primary) / 0.15));
  border-radius: var(--radius);
  border: 1px solid hsl(var(--primary) / 0.25);
  position: relative;
  overflow: hidden;
  box-shadow: inset 0 1px 3px rgba(90, 125, 110, 0.1);
}

/* 添加装饰性背景图案 */
.column-list::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image: 
    repeating-linear-gradient(
      -45deg,
      transparent,
      transparent 15px,
      hsl(var(--primary) / 0.04) 15px,
      hsl(var(--primary) / 0.04) 30px
    );
  pointer-events: none;
  z-index: 0;
}

.column-item {
  display: flex;
  gap: 14px;
  padding: 14px;
  border-radius: calc(var(--radius) + 2px);
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  border: 1px solid hsl(var(--border));
  background: hsl(var(--card));
  position: relative;
  overflow: hidden;
  z-index: 1;
}

/* 添加悬停背景效果 */
.column-item::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, hsl(var(--secondary)), hsl(var(--primary) / 0.05));
  opacity: 0;
  transition: opacity 0.3s ease;
}

.column-item:hover::before {
  opacity: 1;
}

.column-item:hover {
  transform: translateX(6px);
  border-color: hsl(var(--primary) / 0.4);
  box-shadow: 0 4px 16px hsl(var(--primary) / 0.15);
}

.column-item:active {
  transform: translateX(4px);
}

.column-cover {
  width: 72px;
  height: 72px;
  border-radius: calc(var(--radius) + 2px);
  overflow: hidden;
  flex-shrink: 0;
  background: linear-gradient(135deg, hsl(var(--muted)), hsl(var(--secondary)));
  border: 2px solid hsl(var(--border));
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  z-index: 1;
}

/* 添加封面装饰效果 */
.column-cover::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, transparent, hsl(var(--primary) / 0.1));
  opacity: 0;
  transition: opacity 0.3s ease;
}

.column-item:hover .column-cover::before {
  opacity: 1;
}

.column-item:hover .column-cover {
  border-color: hsl(var(--primary));
  box-shadow: 0 6px 16px hsl(var(--primary) / 0.25);
  transform: scale(1.05) rotate(2deg);
}

.column-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.column-item:hover .column-cover img {
  transform: scale(1.1);
}

.column-cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: hsl(var(--muted-foreground));
  font-size: 32px;
  transition: all 0.3s ease;
}

.column-item:hover .column-cover-placeholder {
  color: hsl(var(--primary));
  transform: scale(1.1);
}

.column-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  position: relative;
  z-index: 1;
}

.column-name {
  font-size: 15px;
  font-weight: 600;
  color: hsl(var(--foreground));
  margin: 0 0 8px 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.3s ease;
  line-height: 1.4;
}

.column-item:hover .column-name {
  color: hsl(var(--primary));
}

.column-stats {
  font-size: 12px;
  color: hsl(var(--muted-foreground));
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: color 0.3s ease;
}

.column-item:hover .column-stats {
  color: hsl(var(--primary) / 0.8);
}

/* 添加统计数字装饰 */
.column-stats::before {
  content: '📚';
  font-size: 14px;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.column-item:hover .column-stats::before {
  opacity: 1;
}

/* 标签容器 */
.tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding: 16px;
  background: linear-gradient(135deg, hsl(var(--primary) / 0.10), hsl(var(--primary) / 0.18));
  border-radius: var(--radius);
  border: 1px solid hsl(var(--primary) / 0.3);
  position: relative;
  overflow: hidden;
  box-shadow: inset 0 1px 3px rgba(90, 125, 110, 0.15);
}

/* 添加装饰性背景图案 */
.tags-container::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image: 
    repeating-linear-gradient(
      45deg,
      transparent,
      transparent 10px,
      hsl(var(--primary) / 0.05) 10px,
      hsl(var(--primary) / 0.05) 20px
    );
  pointer-events: none;
  z-index: 0;
}

.tag-item {
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  border: 1.5px solid hsl(var(--primary) / 0.25);
  background: hsl(var(--card));
  color: hsl(var(--primary));
  font-size: 13px;
  padding: 8px 16px;
  border-radius: 20px;
  font-weight: 500;
  position: relative;
  overflow: hidden;
  box-shadow: 0 2px 4px rgba(90, 125, 110, 0.08);
  z-index: 1;
}

/* 添加悬停渐变效果 */
.tag-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, hsl(var(--primary) / 0.15), transparent);
  transition: left 0.6s ease;
}

.tag-item:hover::before {
  left: 100%;
}

.tag-item:hover {
  background: linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary) / 0.85));
  color: hsl(var(--primary-foreground));
  border-color: hsl(var(--primary));
  transform: translateY(-3px) scale(1.05);
  box-shadow: 0 6px 16px hsl(var(--primary) / 0.35);
}

.tag-item:active {
  transform: translateY(-1px) scale(1.02);
  box-shadow: 0 3px 8px hsl(var(--primary) / 0.3);
}

/* 用户列表 */
.user-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.user-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: var(--radius);
  cursor: pointer;
  transition: all 0.3s ease-in-out;
  border: 1px solid transparent;
  background: transparent;
  position: relative;
}

/* 添加悬停背景渐变 */
.user-item::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, hsl(var(--secondary)), transparent);
  border-radius: var(--radius);
  opacity: 0;
  transition: opacity 0.3s ease-in-out;
}

.user-item:hover::before {
  opacity: 1;
}

.user-item:hover {
  transform: translateX(4px);
  border-color: hsl(var(--primary) / 0.2);
}

.user-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid hsl(var(--border));
  transition: all 0.3s ease-in-out;
  position: relative;
  z-index: 1;
}

.user-item:hover .user-avatar {
  border-color: hsl(var(--primary));
  box-shadow: 0 4px 12px hsl(var(--primary) / 0.3);
  transform: scale(1.05);
}

.user-info {
  flex: 1;
  min-width: 0;
  position: relative;
  z-index: 1;
}

.user-name {
  font-size: 14px;
  font-weight: 600;
  color: hsl(var(--foreground));
  margin: 0 0 4px 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.3s ease-in-out;
}

.user-item:hover .user-name {
  color: hsl(var(--primary));
}

.user-stats {
  font-size: 12px;
  color: hsl(var(--muted-foreground));
  margin: 0;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .content-grid {
    grid-template-columns: 1fr;
  }

  .sidebar {
    position: static;
    max-height: none;
  }

  .hero-content {
    grid-template-columns: 1fr;
    text-align: center;
  }

  .hero-text {
    max-width: 100%;
  }

  .hero-actions {
    justify-content: center;
  }

  .hero-stats {
    flex-direction: row;
    justify-content: center;
    margin: 0 auto;
    max-width: 500px;
  }

  .stat-item {
    flex: 1;
  }
}

@media (max-width: 768px) {
  .hero-section {
    padding: 60px 0 40px;
  }

  .hero-content {
    padding: 0 16px;
    gap: 32px;
  }

  .hero-title {
    font-size: 2.5rem;
  }

  .hero-subtitle {
    font-size: 1.25rem;
  }

  .hero-description {
    font-size: 1rem;
  }

  .btn-primary,
  .btn-secondary {
    padding: 12px 28px;
    font-size: 0.9375rem;
  }

  .hero-stats {
    padding: 32px 24px;
    gap: 24px;
  }

  .stat-number {
    font-size: 2.25rem;
  }

  .announcements-section {
    padding: 24px 16px;
  }

  .content-grid {
    padding: 0 16px 48px;
  }

  .section {
    padding: 20px;
  }

  .section-title {
    font-size: 1.25rem;
  }

  .sidebar-section {
    padding: 20px;
  }
}

@media (max-width: 640px) {
  .hero-title {
    font-size: 2rem;
  }

  .hero-subtitle {
    font-size: 1.125rem;
  }

  .hero-stats {
    flex-direction: column;
    gap: 20px;
    max-width: 100%;
  }

  .btn-primary,
  .btn-secondary {
    width: 100%;
    justify-content: center;
  }

  .stat-number {
    font-size: 2rem;
  }
}
</style>
