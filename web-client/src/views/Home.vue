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
      <div class="sidebar-mobile mt-8">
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
  import { ref, onMounted, onUnmounted, computed } from 'vue'
  import { useRouter } from 'vue-router'
  import { ArrowRight, Collection } from '@element-plus/icons-vue'
  import BlogCard from '@/components/blog/BlogCard.vue'
  import UserInfo from '@/components/common/UserInfo.vue'
  import { blogApi } from '@/api/blog'
  import { columnApi } from '@/api/column'
  import { tagApi } from '@/api/tag'
  import { userApi } from '@/api/user'
  import { isSuccess, getData } from '@/utils/response'
  import { getImageUrl } from '@/utils/image'
  import { useHomeDataCache } from '@/composables/useHomeDataCache'

  const router = useRouter()
  const { getCache, setCache } = useHomeDataCache()

  // 设置页面标题和 meta 标签
  onMounted(() => {
    document.title = '首页 - 静心启慧'

    // 设置 meta 标签
    const setMeta = (name, content) => {
      let meta = document.querySelector(`meta[name="${name}"]`)
      if (!meta) {
        meta = document.createElement('meta')
        meta.name = name
        document.head.appendChild(meta)
      }
      meta.content = content
    }

    setMeta('description', '静心启慧 - 心有所静，慧有所启。')
    setMeta('keywords', '传统文化,博客,专栏,社区,静心启慧')

    // 加载数据
    loadHotBlogs()
    loadRecommendedColumns()
    loadHotTags()
    loadActiveUsers()
  })

  // 清理
  onUnmounted(() => {
    document.title = '静心启慧'
  })

  const hotBlogs = ref([])
  const recommendedColumns = ref([])
  const hotTags = ref([])
  const activeUsers = ref([])

  const loadingBlogs = ref(false)
  const loadingColumns = ref(false)
  const loadingTags = ref(false)
  const loadingActiveUsers = ref(false)

  const loadHotBlogs = async (forceRefresh = false) => {
    if (!forceRefresh) {
      const cached = getCache()
      if (cached?.hotBlogs && Array.isArray(cached.hotBlogs)) {
        hotBlogs.value = [...cached.hotBlogs]
        return
      }
    }

    loadingBlogs.value = true
    try {
      const response = await blogApi.getBlogs({
        page: 1,
        page_size: 6,
        sort: 'popular',
      })
      if (isSuccess(response)) {
        const data = getData(response)
        hotBlogs.value = Array.isArray(data?.items) ? [...data.items] : []
        updateCache({ hotBlogs: hotBlogs.value })
      } else {
        console.error('加载热门文章失败:', response)
      }
    } catch (error) {
      console.error('加载热门文章失败:', error)
    } finally {
      loadingBlogs.value = false
    }
  }

  const loadRecommendedColumns = async (forceRefresh = false) => {
    if (!forceRefresh) {
      const cached = getCache()
      if (cached?.recommendedColumns && Array.isArray(cached.recommendedColumns)) {
        recommendedColumns.value = [...cached.recommendedColumns]
        return
      }
    }

    loadingColumns.value = true
    try {
      const response = await columnApi.getColumns({
        page: 1,
        page_size: 5,
        is_recommended: true,
      })
      if (isSuccess(response)) {
        const data = getData(response)
        recommendedColumns.value = Array.isArray(data?.items) ? [...data.items] : []
        updateCache({ recommendedColumns: recommendedColumns.value })
      } else {
        console.error('加载推荐专栏失败:', response)
      }
    } catch (error) {
      console.error('加载推荐专栏失败:', error)
    } finally {
      loadingColumns.value = false
    }
  }

  const goToBlogDetail = blogId => {
    router.push(`/blog/${blogId}`)
  }

  const goToColumnDetail = columnId => {
    router.push(`/columns/${columnId}`)
  }

  const loadHotTags = async (forceRefresh = false) => {
    if (!forceRefresh) {
      const cached = getCache()
      if (cached?.hotTags && Array.isArray(cached.hotTags)) {
        hotTags.value = [...cached.hotTags]
        return
      }
    }

    loadingTags.value = true
    try {
      const response = await tagApi.getTags({
        page: 1,
        page_size: 20,
        sort: 'popular',
      })
      if (isSuccess(response)) {
        const data = getData(response)
        hotTags.value = Array.isArray(data?.items) ? [...data.items] : []
        updateCache({ hotTags: hotTags.value })
      } else {
        console.error('加载热门标签失败:', response)
      }
    } catch (error) {
      console.error('加载热门标签失败:', error)
    } finally {
      loadingTags.value = false
    }
  }

  const loadActiveUsers = async (forceRefresh = false) => {
    if (!forceRefresh) {
      const cached = getCache()
      if (cached?.activeUsers && Array.isArray(cached.activeUsers)) {
        activeUsers.value = [...cached.activeUsers]
        return
      }
    }

    loadingActiveUsers.value = true
    try {
      const response = await userApi.getUsers({
        page: 1,
        page_size: 8,
        sort: 'active',
      })
      if (isSuccess(response)) {
        const data = getData(response)
        activeUsers.value = Array.isArray(data?.items) ? [...data.items] : []
        updateCache({ activeUsers: activeUsers.value })
      } else {
        console.error('加载活跃用户失败:', response)
      }
    } catch (error) {
      console.error('加载活跃用户失败:', error)
    } finally {
      loadingActiveUsers.value = false
    }
  }

  const updateCache = newData => {
    const cached = getCache() || {}
    setCache({ ...cached, ...newData })
  }

  /**
   * 跳转到标签搜索
   */
  const goToTagSearch = tagName => {
    router.push({
      path: '/search',
      query: { q: tagName, type: 'blog' },
    })
  }

  /**
   * 跳转到用户主页
   */
  const goToUserProfile = userId => {
    router.push(`/user/${userId}`)
  }

  /**
   * 处理专栏封面加载失败
   */
  const handleColumnCoverError = e => {
    // 使用占位图标，不设置src避免再次触发错误
    e.target.style.display = 'none'
    e.target.parentElement.classList.add('column-cover-placeholder')
    e.target.onerror = null
  }

  // 强制内联样式：当全局 CSS 干扰组件 scoped 样式时，使用 inline style 覆盖
  const windowWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 1200)

  const updateWidth = () => {
    windowWidth.value = window.innerWidth
  }

  onMounted(() => {
    window.addEventListener('resize', updateWidth)
  })

  onUnmounted(() => {
    window.removeEventListener('resize', updateWidth)
  })

  const contentGridStyle = computed(() => {
    const w = windowWidth.value
    let cols = '1fr'
    if (w >= 1024) cols = '3fr 1fr'
    else if (w >= 768) cols = '2fr 1fr'
    return {
      display: 'grid',
      gridTemplateColumns: cols,
      gap: w >= 1024 ? '40px' : w >= 768 ? '32px' : '24px',
      alignItems: 'start',
      width: '100%',
      boxSizing: 'border-box',
    }
  })
</script>

<style scoped>
  .home-page {
    min-height: calc(100vh - 64px);
    padding-top: 64px; /* Header高度 */
  }

  /* 高优先级覆盖：确保本页网格不被全局样式破坏 */
  .home-page .content-grid {
    display: grid !important;
    grid-auto-flow: row !important;
    align-items: start !important;
    width: 100% !important;
    box-sizing: border-box !important;
  }

  .home-page .sidebar {
    box-sizing: border-box !important;
  }

  /* 主内容区域 - 优化的响应式布局 */
  .content-grid {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 16px 64px;
    display: grid;
    /* 默认单列，移动端堆叠 */
    grid-template-columns: 1fr;
    grid-auto-flow: row;
    align-items: start;
    gap: 24px;
    width: 100%;
    box-sizing: border-box;
  }

  .main-content {
    min-width: 0;
    width: 100%;
    grid-column: 1 / -1; /* 默认主内容占满一行，避免侧栏错位 */
  }

  .section {
    background: hsl(var(--card));
    border-radius: var(--radius);
    padding: 28px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
    border: 1px solid hsl(var(--border));
    transition: all 0.3s ease-in-out;
    position: relative;
    width: 100%;
    box-sizing: border-box;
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
    width: 100%;
    box-sizing: border-box;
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
    white-space: nowrap;
  }

  .more-link:hover {
    color: hsl(var(--primary) / 0.8);
    gap: 6px;
  }

  .blog-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: 100%;
    box-sizing: border-box;
  }

  /* 侧边栏 */
  .sidebar {
    display: none !important; /* 默认隐藏 - 移动端 */
    position: sticky;
    top: 88px; /* Header高度 + 间距 */
    height: fit-content;
    max-height: calc(100vh - 112px);
    overflow-y: auto;
    width: 100%;
    box-sizing: border-box;
    /* 明确网格列位置，平板及以上会覆盖为右侧 */
    grid-column: 2 / 3;
  }

  /* 移动端侧边栏 */
  .sidebar-mobile {
    display: block !important; /* 默认显示 - 移动端 */
    width: 100%;
    box-sizing: border-box;
  }

  /* 工具类 */
  .mt-6 {
    margin-top: 1.5rem;
  }

  .mt-8 {
    margin-top: 2rem;
  }

  .space-y-6 > * + * {
    margin-top: 1.5rem;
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
    width: 100%;
    box-sizing: border-box;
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
    width: 100%;
    box-sizing: border-box;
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
    width: 100%;
    box-sizing: border-box;
  }

  /* 添加装饰性背景图案 */
  .column-list::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image: repeating-linear-gradient(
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
    width: 100%;
    box-sizing: border-box;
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
    background: linear-gradient(135deg, hsl(var(--primary) / 0.1), hsl(var(--primary) / 0.18));
    border-radius: var(--radius);
    border: 1px solid hsl(var(--primary) / 0.3);
    position: relative;
    overflow: hidden;
    box-shadow: inset 0 1px 3px rgba(90, 125, 110, 0.15);
    width: 100%;
    box-sizing: border-box;
  }

  /* 添加装饰性背景图案 */
  .tags-container::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image: repeating-linear-gradient(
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
    white-space: nowrap;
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
    width: 100%;
    box-sizing: border-box;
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
    width: 100%;
    box-sizing: border-box;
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
    flex-shrink: 0;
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

  /* 响应式设计 - 使用 !important 确保优先级 */

  /* 平板端优化 (768px-1024px) */
  @media (min-width: 768px) {
    .content-grid {
      grid-template-columns: 2fr 1fr !important;
      gap: 32px !important;
      padding: 0 24px 64px !important;
      display: grid !important;
      align-items: start !important;
    }

    .sidebar {
      display: block !important; /* 平板端显示侧边栏 */
      position: sticky !important;
      top: 88px !important;
      height: fit-content !important;
      max-height: calc(100vh - 112px) !important;
    }

    .sidebar-mobile {
      display: none !important; /* 平板端隐藏移动端侧边栏 */
    }

    /* 平板布局：主内容和侧边栏明确列位置 */
    .main-content {
      grid-column: 1 / 2 !important;
      width: 100% !important;
    }

    .sidebar {
      grid-column: 2 / 3 !important;
      width: auto !important;
      max-width: 360px !important;
      margin-left: 0 !important;
      justify-self: end !important;
    }
  }

  /* 桌面端优化 (1024px+) */
  @media (min-width: 1024px) {
    .content-grid {
      grid-template-columns: 3fr 1fr !important;
      gap: 40px !important;
      padding: 0 32px 64px !important;
      max-width: 1280px !important;
      display: grid !important;
    }

    /* 桌面布局：确保列占位正确 */
    .main-content {
      grid-column: 1 / 2 !important;
      width: 100% !important;
    }

    .sidebar {
      grid-column: 2 / 3 !important;
      width: auto !important;
      max-width: 380px !important;
      justify-self: end !important;
    }
  }

  /* 超宽屏优化 (1536px+) */
  @media (min-width: 1536px) {
    .content-grid {
      max-width: 1400px !important;
      gap: 48px !important;
    }
  }

  /* 移动端优化 */
  @media (max-width: 767px) {
    .content-grid {
      padding: 0 16px 48px !important;
    }

    .section {
      padding: 20px !important;
    }

    .section-title {
      font-size: 1.25rem !important;
    }

    .sidebar {
      display: none !important; /* 移动端隐藏右侧边栏 */
    }

    .sidebar-mobile {
      display: block !important; /* 移动端显示底部侧边栏 */
    }

    .sidebar-section {
      padding: 20px !important;
    }
  }
</style>
