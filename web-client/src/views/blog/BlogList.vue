<template>
  <div class="blog-list-page min-h-screen bg-background pt-16">
    <div class="container-responsive py-6 md:py-8 lg:py-10">
      <PageHeading title="博客文章" subtitle="刀刀文殊剑，先向自身砍" />

      <!-- 主要内容 -->
      <div class="flex flex-col lg:flex-row gap-4 lg:gap-8">
        <!-- 左侧内容区 -->
        <div class="flex-1 w-full">
          <!-- 筛选和排序 -->
          <div
            class="bg-card rounded-xl shadow-sm border border-border p-4 md:p-5 mb-4 md:mb-6 transition-shadow duration-300 ease-in-out"
          >
            <div
              class="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between"
            >
              <!-- 排序选择 -->
              <div class="flex items-center gap-2 w-full sm:w-auto">
                <el-radio-group
                  v-model="sortType"
                  @change="handleSortChange"
                  class="w-full sm:w-auto"
                >
                  <el-radio-button value="latest">最新</el-radio-button>
                  <el-radio-button value="popular">热门</el-radio-button>
                </el-radio-group>
              </div>

              <!-- 标签筛选 -->
              <div v-if="selectedTag" class="flex items-center gap-2">
                <span class="text-sm text-muted-foreground">当前标签：</span>
                <el-tag closable @close="clearTag" class="!text-sm">{{ selectedTag }}</el-tag>
              </div>
            </div>
          </div>

          <!-- 加载状态：骨架屏 -->
          <div v-if="loading" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <SkeletonCard v-for="i in 6" :key="i" />
          </div>

          <!-- 错误状态 -->
          <div
            v-else-if="loadError"
            class="bg-card rounded-xl shadow-sm border border-border p-8 md:p-12"
          >
            <ErrorState
              title="加载失败"
              description="网络不太稳定，请检查网络后重试"
              retry-text="重新加载"
              :show-back-home="true"
              :show-back="false"
              @retry="handleRetry"
            />
          </div>

          <!-- 博客列表 -->
          <div
            v-else-if="blogs.length > 0"
            class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            <BlogCard
              v-for="blog in blogs"
              :key="blog.id"
              :blog="blog"
              @click="goToBlogDetail"
              @update="handleBlogUpdate"
            />
          </div>

          <!-- 空状态 -->
          <div v-else class="bg-card rounded-xl shadow-sm border border-border p-8 md:p-12">
            <el-empty description="暂无文章">
              <el-button type="primary" size="large" class="!min-h-[44px]" @click="goToCreate"
                >去写第一篇文章</el-button
              >
            </el-empty>
          </div>

          <!-- 分页 -->
          <div v-if="!loadError && total > pageSize" class="flex justify-center mt-6 lg:mt-8">
            <el-pagination
              v-model:current-page="currentPage"
              :page-size="pageSize"
              :total="total"
              layout="prev, pager, next, jumper"
              @current-change="handlePageChange"
            />
          </div>
        </div>

        <!-- 右侧边栏 -->
        <div class="hidden lg:block w-80">
          <!-- 热门标签 -->
          <div
            class="bg-card rounded-xl shadow-sm border border-border p-5 mb-6 transition-shadow duration-300 ease-in-out"
          >
            <h3 class="text-lg font-semibold font-serif text-foreground mb-4">热门标签</h3>
            <div v-if="loadingTags" class="flex justify-center py-4">
              <Loading size="sm" text="加载标签…" />
            </div>
            <div v-else-if="tags.length > 0" class="flex flex-wrap gap-2">
              <span
                v-for="tag in tags"
                :key="tag.id"
                class="inline-flex items-center px-3 py-2 !min-h-[40px] bg-secondary text-secondary-foreground rounded-full text-sm font-medium hover:bg-primary hover:text-primary-foreground transition-all duration-300 ease-in-out cursor-pointer select-none"
                @click.stop="selectTag(tag.name)"
                @keydown.enter.stop="selectTag(tag.name)"
                tabindex="0"
                role="button"
                :aria-label="`选择标签 ${tag.name}`"
              >
                {{ tag.name }}
              </span>
            </div>
            <el-empty v-else description="暂无标签" :image-size="60" />
          </div>

          <!-- 创作入口 -->
          <div
            class="bg-gradient-to-br from-primary/90 to-primary rounded-xl shadow-sm p-6 text-primary-foreground transition-all duration-300 ease-in-out hover:shadow-md"
          >
            <h3 class="text-lg font-semibold mb-2">开始创作</h3>
            <p class="text-primary-foreground/80 text-sm mb-4">分享你的知识和见解</p>
            <el-button
              class="w-full !bg-card !text-primary !border-card hover:!bg-card/90 hover:!text-primary/90 transition-all duration-300 ease-in-out !min-h-[44px] font-medium"
              @click="goToCreate"
            >
              写文章
            </el-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { ref, onMounted } from 'vue'
  import { useRouter, useRoute } from 'vue-router'
  import BlogCard from '@/components/blog/BlogCard.vue'
  import SkeletonCard from '@/components/common/SkeletonCard.vue'
  import ErrorState from '@/components/common/ErrorState.vue'
  import Loading from '@/components/common/Loading.vue'
  import PageHeading from '@/components/common/PageHeading.vue'
  import { blogApi } from '@/api/blog'
  import { tagApi } from '@/api/tag'
  import { getPaginatedData, isSuccess, getData } from '@/utils/response'
  import { toBlogDetailLocation } from '@/utils/semantic-url'

  const router = useRouter()
  const route = useRoute()

  // 状态
  const blogs = ref([])
  const loading = ref(false)
  const loadError = ref(false)
  const total = ref(0)
  const currentPage = ref(1)
  const pageSize = ref(20)
  const sortType = ref('latest')
  const selectedTag = ref('')

  // 标签相关
  const tags = ref([])
  const loadingTags = ref(false)

  // 加载博客列表
  const loadBlogs = async () => {
    loading.value = true
    loadError.value = false
    try {
      const params = {
        page: currentPage.value,
        page_size: pageSize.value,
        sort: sortType.value,
      }

      if (selectedTag.value) {
        params.tag = selectedTag.value
      }

      const response = await blogApi.getBlogs(params)
      if (isSuccess(response)) {
        const { items, total: totalCount } = getPaginatedData(response)
        blogs.value = items
        total.value = totalCount
      }
    } catch (error) {
      console.error('加载博客列表失败:', error)
      loadError.value = true
    } finally {
      loading.value = false
    }
  }

  // 错误态重试
  const handleRetry = () => {
    loadBlogs()
  }

  // 加载标签列表
  const loadTags = async () => {
    loadingTags.value = true
    try {
      const response = await tagApi.getTags({ sort: 'popular' })
      if (isSuccess(response)) {
        const data = getData(response)
        tags.value = Array.isArray(data) ? data.slice(0, 20) : (data?.items || []).slice(0, 20)
      }
    } catch (error) {
      console.error('加载标签列表失败:', error)
    } finally {
      loadingTags.value = false
    }
  }

  // 处理分页变化
  const handlePageChange = page => {
    currentPage.value = page
    loadBlogs()
    // 滚动到顶部
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // 处理排序变化
  const handleSortChange = () => {
    currentPage.value = 1
    loadBlogs()
  }

  // 选择标签
  const selectTag = tagName => {
    selectedTag.value = tagName
    currentPage.value = 1
    loadBlogs()
  }

  // 清除标签筛选
  const clearTag = () => {
    selectedTag.value = ''
    currentPage.value = 1
    loadBlogs()
  }

  // 跳转到博客详情
  const goToBlogDetail = async blog => {
    try {
      const target = toBlogDetailLocation(blog)
      if (!target) return
      await router.push(target)
    } catch (error) {
      console.error('导航到博客详情失败:', error)
    }
  }

  // 跳转到创建页面
  const goToCreate = () => {
    router.push('/blog/create')
  }

  // 处理博客更新（点赞、收藏等）
  const handleBlogUpdate = (blogId, action) => {
    // 由于使用了 Pinia Store 和乐观更新，这里不需要额外处理
    // Store 会自动更新全局状态
    console.log(`博客 ${blogId} 发生 ${action} 操作`)
  }

  // 初始化
  onMounted(() => {
    // 设置页面标题（与首页保持风格一致）
    document.title = '博客列表 - 静心启慧'

    // 从路由参数获取标签
    if (route.query.tag) {
      selectedTag.value = route.query.tag
    }

    loadBlogs()
    loadTags()
  })
</script>

<style scoped>
  /* 移动端优化 */
  @media (max-width: 767px) {
    .blog-list-page {
      padding-top: 64px;
    }

    .container-responsive {
      padding: 0 1rem;
    }
  }

  /* 小屏移动端 */
  @media (max-width: 374px) {
    .container-responsive {
      padding: 0 0.75rem;
    }
  }
</style>
