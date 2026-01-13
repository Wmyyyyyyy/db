<template>
  <div class="blog-list-page min-h-screen bg-slate-50 pt-16">
    <!-- 页面头部 -->
    <div class="bg-white border-b border-slate-200">
      <div class="max-w-7xl mx-auto px-4 py-6 md:py-8">
        <h1 class="text-3xl font-bold font-serif text-slate-800">博客文章</h1>
<!--        <p class="text-slate-600 mt-2">探索精彩内容，分享知识智慧</p>-->
        <p class="text-slate-600 mt-2">刀刀文殊剑,先向自身砍</p>
      </div>
    </div>

    <!-- 主要内容 -->
    <div class="max-w-7xl mx-auto px-4 py-8">
      <div class="flex gap-8">
        <!-- 左侧内容区 -->
        <div class="flex-1">
          <!-- 筛选和排序 -->
          <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-6">
            <div class="flex flex-wrap items-center gap-4">
              <!-- 排序选择 -->
              <div class="flex items-center gap-2">
                <span class="text-sm text-slate-600">排序：</span>
                <el-radio-group v-model="sortType" size="small" @change="handleSortChange">
                  <el-radio-button value="latest">最新</el-radio-button>
                  <el-radio-button value="popular">热门</el-radio-button>
                </el-radio-group>
              </div>

              <!-- 标签筛选 -->
              <div v-if="selectedTag" class="flex items-center gap-2 ml-auto">
                <span class="text-sm text-slate-600">当前标签：</span>
                <el-tag closable @close="clearTag">{{ selectedTag }}</el-tag>
              </div>
            </div>
          </div>

          <!-- 加载状态 -->
          <div v-if="loading" class="flex justify-center py-20">
            <el-icon class="is-loading text-4xl text-blue-500">
              <Loading />
            </el-icon>
          </div>

          <!-- 博客列表 -->
          <div v-else-if="blogs.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <BlogCard
              v-for="blog in blogs"
              :key="blog.id"
              :blog="blog"
              @click="goToBlogDetail"
            />
          </div>

          <!-- 空状态 -->
          <div v-else class="bg-white rounded-xl shadow-sm border border-slate-200 p-12">
            <el-empty description="暂无文章" />
          </div>

          <!-- 分页 -->
          <div v-if="total > pageSize" class="flex justify-center mt-8">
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
          <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
            <h3 class="text-lg font-semibold font-serif text-slate-800 mb-4">热门标签</h3>
            <div v-if="loadingTags" class="flex justify-center py-4">
              <el-icon class="is-loading text-xl text-blue-500">
                <Loading />
              </el-icon>
            </div>
            <div v-else-if="tags.length > 0" class="flex flex-wrap gap-2">
              <span
                v-for="tag in tags"
                :key="tag.id"
                class="inline-flex items-center px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-sm font-medium hover:bg-blue-100 transition-colors cursor-pointer"
                @click="selectTag(tag.name)"
              >
                {{ tag.name }}
              </span>
            </div>
            <el-empty v-else description="暂无标签" :image-size="60" />
          </div>

          <!-- 创作入口 -->
          <div class="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-sm p-6 text-white">
            <h3 class="text-lg font-semibold mb-2">开始创作</h3>
            <p class="text-blue-100 text-sm mb-4">分享你的知识和见解</p>
            <el-button type="primary" plain class="w-full" @click="goToCreate">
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
import { ElMessage } from 'element-plus'
import { Loading } from '@element-plus/icons-vue'
import BlogCard from '@/components/blog/BlogCard.vue'
import { blogApi } from '@/api/blog'
import { tagApi } from '@/api/tag'
import { getPaginatedData, isSuccess, getData } from '@/utils/response'

const router = useRouter()
const route = useRoute()

// 状态
const blogs = ref([])
const loading = ref(false)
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
    ElMessage.error('加载博客列表失败')
  } finally {
    loading.value = false
  }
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
const handlePageChange = (page) => {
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
const selectTag = (tagName) => {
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
const goToBlogDetail = (blog) => {
  router.push(`/blog/${blog.id}`)
}

// 跳转到创建页面
const goToCreate = () => {
  router.push('/blog/create')
}

// 初始化
onMounted(() => {
  // 从路由参数获取标签
  if (route.query.tag) {
    selectedTag.value = route.query.tag
  }
  
  loadBlogs()
  loadTags()
})
</script>

<style scoped>
/* 响应式调整 */
@media (max-width: 768px) {
  .blog-list-page .grid {
    grid-template-columns: 1fr;
  }
}
</style>
