<template>
  <div class="dynamic-feed-page min-h-screen bg-slate-50 pt-16">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10">
      <!-- 页面标题 -->
      <div class="mb-8">
        <h1 class="text-4xl font-bold font-serif text-slate-800 mb-2">动态广场</h1>
        <p class="text-lg text-slate-600">观心自在，随缘自适</p>
      </div>

      <div class="flex gap-8">
        <!-- 左侧内容区 -->
        <div class="flex-1">
          <!-- 筛选和排序 -->
          <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
            <div class="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
              <!-- 筛选标签 -->
              <div class="flex gap-2">
                <el-radio-group v-model="filterType" @change="handleFilterChange">
                  <el-radio-button value="all">全部</el-radio-button>
                  <el-radio-button value="following">关注</el-radio-button>
                </el-radio-group>
              </div>
              
              <!-- 筛选控件 -->
              <div class="flex gap-2">
                <el-select 
                  v-model="dynamicType" 
                  placeholder="动态类型" 
                  clearable
                  @change="handleTypeChange"
                  style="width: 120px"
                >
                  <el-option label="全部类型" value="" />
                  <el-option label="状态" value="status" />
                  <el-option label="博客" value="blog" />
                  <el-option label="问答" value="question" />
                  <el-option label="回答" value="answer" />
                  <el-option label="关注" value="follow" />
                </el-select>
                
                <el-select 
                  v-model="sortBy" 
                  @change="handleSortChange"
                  style="width: 100px"
                >
                  <el-option label="最新" value="time" />
                  <el-option label="最热" value="hot" />
                </el-select>
              </div>
            </div>
          </div>

        <!-- 发布动态 -->
        <div v-if="authStore.isAuthenticated" class="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
          <div class="flex gap-4 mb-4">
            <UserAvatar 
              :user="authStore.user"
              size="lg"
              bordered
              border-color="slate-200"
            />
            <el-input
              v-model="statusContent"
              type="textarea"
              :rows="3"
              placeholder="分享新鲜事..."
              maxlength="500"
              show-word-limit
              class="flex-1"
            />
          </div>
          <div class="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <el-upload
              v-model:file-list="imageList"
              action="#"
              list-type="picture-card"
              :auto-upload="false"
              :limit="9"
              accept="image/*"
              :on-change="handleImageChange"
              :on-remove="handleImageRemove"
            >
              <el-icon v-if="imageList.length < 9"><Plus /></el-icon>
            </el-upload>
            <div class="flex gap-2">
              <el-select v-model="visibility" placeholder="可见性" style="width: 120px">
                <el-option label="公开" value="public" />
                <el-option label="仅关注者" value="followers" />
                <el-option label="私密" value="private" />
              </el-select>
              <el-button type="primary" @click="publishStatus" :loading="publishing">发布</el-button>
            </div>
          </div>
        </div>

        <!-- 动态列表 -->
        <div v-loading="loading">
          <DynamicCard
            v-for="dynamic in dynamics"
            :key="dynamic.id"
            :dynamic="dynamic"
            @delete="handleDelete"
            @refresh="loadDynamics"
          />
          
          <div v-if="!loading && dynamics.length === 0" class="bg-white rounded-xl shadow-sm border border-slate-200 p-16 text-center">
            <el-empty description="暂无动态">
              <template v-if="filterType === 'following' && !authStore.isAuthenticated">
                <p class="text-slate-500 mb-4">登录后可以查看关注用户的动态</p>
                <el-button type="primary" @click="$router.push('/login')">立即登录</el-button>
              </template>
              <template v-else-if="filterType === 'following' && authStore.isAuthenticated">
                <p class="text-slate-500 mb-4">关注一些用户，查看他们的动态吧</p>
                <el-button type="primary" @click="$router.push('/users')">发现用户</el-button>
              </template>
              <template v-else>
                <p class="text-slate-500 mb-4">还没有人发布动态</p>
                <el-button v-if="authStore.isAuthenticated" type="primary" @click="statusContent = ''">发布第一条动态</el-button>
              </template>
            </el-empty>
          </div>
          
          <div v-if="hasMore && dynamics.length > 0" class="flex justify-center mt-6">
            <el-button @click="loadMore" :loading="loadingMore">加载更多</el-button>
          </div>
        </div>
      </div>

      <!-- 侧边栏 -->
      <div class="hidden lg:block w-80">
        <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6 sticky top-24">
          <h3 class="text-lg font-semibold text-slate-800 mb-4">动态统计</h3>
          <div class="space-y-4">
            <div class="text-center">
              <div class="text-3xl font-bold text-blue-500">{{ totalDynamics }}</div>
              <div class="text-sm text-slate-500 mt-1">动态总数</div>
            </div>
          </div>
        </div>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import UserAvatar from '@/components/common/UserAvatar.vue'
import DynamicCard from '@/components/dynamic/DynamicCard.vue'
import { getDynamicFeed, createStatus } from '@/api/dynamic'
import { uploadImages } from '@/api/upload'
import { isSuccess, getData } from '@/utils/response'

const authStore = useAuthStore()

const dynamics = ref([])
const loading = ref(false)
const loadingMore = ref(false)
const page = ref(1)
const pageSize = ref(20)
const totalDynamics = ref(0)
const hasMore = ref(true)

const statusContent = ref('')
const imageList = ref([])
const visibility = ref('public')
const publishing = ref(false)

// 筛选和排序
const filterType = ref('all') // following=关注的, all=全部（默认显示全部）
const dynamicType = ref('') // 动态类型筛选
const sortBy = ref('time') // time=时间, hot=热度

onMounted(() => {
  // 默认加载全部动态，无需登录
  loadDynamics()
})

const loadDynamics = async (isLoadMore = false) => {
  if (isLoadMore) {
    loadingMore.value = true
  } else {
    loading.value = true
    page.value = 1
  }

  try {
    const response = await getDynamicFeed({
      page: page.value,
      page_size: pageSize.value,
      filter: filterType.value,
      type: dynamicType.value,
      sort: sortBy.value
    })

    if (isSuccess(response)) {
      const data = getData(response)
      
      if (isLoadMore) {
        dynamics.value.push(...data.items)
      } else {
        dynamics.value = data.items
      }
      
      totalDynamics.value = data.total
      hasMore.value = dynamics.value.length < data.total
    }
  } catch (error) {
    console.error('加载动态失败:', error)
    ElMessage.error('加载动态失败')
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

// 切换筛选类型
const handleFilterChange = (value) => {
  // 如果切换到"关注"但未登录，提示登录
  if (value === 'following' && !authStore.isAuthenticated) {
    ElMessage.warning('请先登录后查看关注的动态')
    filterType.value = 'all' // 保持在"全部"
    return
  }
  
  filterType.value = value
  page.value = 1
  loadDynamics()
}

// 切换动态类型
const handleTypeChange = (value) => {
  dynamicType.value = value
  page.value = 1
  loadDynamics()
}

// 切换排序方式
const handleSortChange = (value) => {
  sortBy.value = value
  page.value = 1
  loadDynamics()
}

const loadMore = () => {
  page.value++
  loadDynamics(true)
}

const publishStatus = async () => {
  if (!statusContent.value.trim() && imageList.value.length === 0) {
    ElMessage.warning('请输入内容或上传图片')
    return
  }

  publishing.value = true
  try {
    let imageUrls = []
    
    // 上传图片
    if (imageList.value.length > 0) {
      const files = imageList.value.map(item => item.raw).filter(Boolean)
      
      if (files.length > 0) {
        const uploadResponse = await uploadImages(files)
        
        if (isSuccess(uploadResponse)) {
          const uploadData = getData(uploadResponse)
          imageUrls = uploadData.urls || []
          
          if (uploadData.errors && uploadData.errors.length > 0) {
            ElMessage.warning(`部分图片上传失败：${uploadData.errors.join(', ')}`)
          }
        } else {
          ElMessage.error('图片上传失败')
          return
        }
      }
    }

    // 发布动态
    const response = await createStatus({
      content: statusContent.value,
      images: imageUrls,
      visibility: visibility.value
    })

    if (isSuccess(response)) {
      ElMessage.success('发布成功')
      statusContent.value = ''
      imageList.value = []
      visibility.value = 'public'
      
      // 重新加载动态列表
      page.value = 1
      loadDynamics()
    }
  } catch (error) {
    console.error('发布失败:', error)
    ElMessage.error('发布失败，请重试')
  } finally {
    publishing.value = false
  }
}

const handleImageChange = (file, fileList) => {
  // 验证文件类型
  const isImage = file.raw.type.startsWith('image/')
  if (!isImage) {
    ElMessage.error('只能上传图片文件')
    imageList.value = fileList.filter(f => f.uid !== file.uid)
    return
  }
  
  // 验证文件大小（5MB）
  const isLt5M = file.raw.size / 1024 / 1024 < 5
  if (!isLt5M) {
    ElMessage.error('图片大小不能超过5MB')
    imageList.value = fileList.filter(f => f.uid !== file.uid)
    return
  }
  
  imageList.value = fileList
}

const handleImageRemove = (file, fileList) => {
  imageList.value = fileList
}

const handleDelete = (dynamicId) => {
  dynamics.value = dynamics.value.filter(d => d.id !== dynamicId)
  totalDynamics.value--
}
</script>

<style scoped>
/* 动态页面样式已统一到全局布局，无需额外样式 */
</style>
