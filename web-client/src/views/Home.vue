<template>
  <div class="home-page">
      <!-- 英雄区域 -->
      <section class="hero-section">
      <div class="hero-content">
        <div class="hero-text">
          <h1 class="hero-title font-serif">静心启慧</h1>
          <p class="hero-subtitle">心有所静，慧有所启</p>
<!--          <p class="hero-description">-->
<!--            探索中国传统文化的智慧宝库，在这里分享知识、交流思想、启发智慧-->
<!--          </p>-->
<!--          <div class="hero-actions">-->
<!--            <router-link-->
<!--              v-if="!isAuthenticated"-->
<!--              to="/register"-->
<!--              class="btn-primary"-->
<!--            >-->
<!--              立即加入-->
<!--            </router-link>-->
<!--            <router-link-->
<!--              to="/blogs"-->
<!--              class="btn-secondary"-->
<!--            >-->
<!--              浏览文章-->
<!--            </router-link>-->
<!--          </div>-->
        </div>
<!--        <div class="hero-stats">-->
<!--          <div class="stat-item">-->
<!--            <div class="stat-number">{{ stats.totalBlogs || 0 }}</div>-->
<!--            <div class="stat-label">篇文章</div>-->
<!--          </div>-->
<!--          <div class="stat-item">-->
<!--            <div class="stat-number">{{ stats.totalUsers || 0 }}</div>-->
<!--            <div class="stat-label">位作者</div>-->
<!--          </div>-->
<!--          <div class="stat-item">-->
<!--            <div class="stat-number">{{ stats.totalQuestions || 0 }}</div>-->
<!--            <div class="stat-label">个问题</div>-->
<!--          </div>-->
<!--        </div>-->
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
                  :src="column.cover_image"
                  :alt="column.name"
                  loading="lazy"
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

const router = useRouter()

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
    hotBlogs.value = response.data.items || []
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
    latestQuestions.value = response.data.items || []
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
    recommendedColumns.value = response.data.items || []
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
    announcements.value = response.data || []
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
    if (response.data) {
      stats.value = {
        totalBlogs: response.data.total_blogs || 0,
        totalUsers: response.data.total_users || 0,
        totalQuestions: response.data.total_questions || 0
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
    hotTags.value = response.data.items || []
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
    activeUsers.value = response.data.items || []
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
  background: linear-gradient(135deg, var(--background) 0%, var(--muted) 100%);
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
      rgba(255, 255, 255, 0.03) 0px,
      transparent 1px,
      transparent 2px,
      rgba(255, 255, 255, 0.03) 3px
    );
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
  color: var(--foreground);
  margin: 0 0 16px 0;
  line-height: 1.2;
  letter-spacing: 0.02em;
}

.hero-subtitle {
  font-size: 1.5rem;
  color: var(--muted-foreground);
  margin: 0 0 24px 0;
  font-weight: 400;
  letter-spacing: 0.05em;
}

.hero-description {
  font-size: 1.125rem;
  color: var(--card-foreground);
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
  background: var(--primary);
  color: var(--primary-foreground);
  text-decoration: none;
  border-radius: var(--radius-lg);
  font-weight: 500;
  font-size: 1rem;
  transition: all 0.3s ease-in-out;
  box-shadow: 0 2px 8px rgba(90, 125, 110, 0.2);
}

.btn-primary:hover {
  background: var(--primary);
  opacity: 0.9;
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(90, 125, 110, 0.3);
}

.btn-primary:active {
  transform: translateY(0);
}

.btn-secondary {
  display: inline-flex;
  align-items: center;
  padding: 14px 36px;
  background: var(--card);
  color: var(--foreground);
  text-decoration: none;
  border-radius: var(--radius-lg);
  font-weight: 500;
  font-size: 1rem;
  border: 2px solid var(--border);
  transition: all 0.3s ease-in-out;
}

.btn-secondary:hover {
  background: var(--muted);
  border-color: var(--primary);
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
  background: var(--card);
  padding: 40px 32px;
  border-radius: var(--radius-xl);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.08);
  border: 1px solid var(--border);
}

.stat-item {
  text-align: center;
  padding: 8px 0;
}

.stat-number {
  font-size: 2.75rem;
  font-weight: 700;
  color: var(--primary);
  margin-bottom: 8px;
  font-family: 'Noto Sans TC', sans-serif;
  line-height: 1;
}

.stat-label {
  font-size: 0.875rem;
  color: var(--muted-foreground);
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
  background: var(--card);
  border-radius: var(--radius-lg);
  padding: 28px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  border: 1px solid var(--border);
  transition: box-shadow 0.3s ease;
}

.section:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 2px solid var(--border);
}

.section-title {
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--foreground);
  margin: 0;
  letter-spacing: 0.02em;
}

.more-link {
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--primary);
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s ease;
}

.more-link:hover {
  opacity: 0.8;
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
  background: var(--muted);
  border-radius: 2px;
}

.sidebar::-webkit-scrollbar-thumb:hover {
  background: var(--accent);
}

.sidebar-section {
  background: var(--card);
  border-radius: var(--radius-lg);
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  border: 1px solid var(--border);
  transition: box-shadow 0.3s ease-in-out;
}

.sidebar-section:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.sidebar-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--foreground);
  margin: 0 0 20px 0;
  padding-bottom: 12px;
  border-bottom: 2px solid var(--border);
  letter-spacing: 0.02em;
}

/* 专栏列表 */
.column-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.column-item {
  display: flex;
  gap: 12px;
  padding: 12px;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all 0.3s ease-in-out;
  border: 1px solid transparent;
}

.column-item:hover {
  background-color: var(--muted);
  transform: translateX(4px);
  border-color: var(--border);
}

.column-cover {
  width: 64px;
  height: 64px;
  border-radius: var(--radius-md);
  overflow: hidden;
  flex-shrink: 0;
  background-color: var(--muted);
  border: 1px solid var(--border);
}

.column-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.column-cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--muted-foreground);
  font-size: 28px;
}

.column-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.column-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--foreground);
  margin: 0 0 6px 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.column-stats {
  font-size: 12px;
  color: var(--muted-foreground);
  margin: 0;
}

/* 标签容器 */
.tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag-item {
  cursor: pointer;
  transition: all 0.3s ease-in-out;
  border: 1px solid var(--border);
  background: var(--secondary);
  color: var(--secondary-foreground);
  font-size: 13px;
  padding: 6px 14px;
  border-radius: 16px;
}

.tag-item:hover {
  background: var(--primary);
  color: var(--primary-foreground);
  border-color: var(--primary);
  transform: translateY(-2px);
  box-shadow: 0 2px 8px rgba(90, 125, 110, 0.3);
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
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all 0.3s ease-in-out;
  border: 1px solid transparent;
}

.user-item:hover {
  background-color: var(--muted);
  transform: translateX(4px);
  border-color: var(--border);
}

.user-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--border);
  transition: border-color 0.3s ease-in-out;
}

.user-item:hover .user-avatar {
  border-color: var(--primary);
}

.user-info {
  flex: 1;
  min-width: 0;
}

.user-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--foreground);
  margin: 0 0 4px 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-stats {
  font-size: 12px;
  color: var(--muted-foreground);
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
