<template>
  <div class="dynamic-feed-page">
    <!-- <div class="mb-8">
      <h1 class="text-4xl font-bold font-serif text-slate-800 mb-2">问答社区</h1>
      <p class="text-lg text-slate-600">心静能通万事理,心平能愈三千疾</p>
    </div> -->
      <!-- 页面标题 -->
    <div class="mb-8">
        <h1 class="text-4xl font-bold font-serif text-slate-800 mb-2">问答社区</h1>
        <p class="text-lg text-slate-600">心静能通万事理,心平能愈三千疾</p>
    </div>

    <div class="container">
      <div class="main-content">
        <!-- 筛选栏 -->
        <div class="filter-bar">
          <div class="filter-tabs">
            <div 
              class="filter-tab"
              :class="{ active: filterType === 'following' }"
              @click="handleFilterChange('following')"
            >
              <span>关注</span>
            </div>
            <div 
              class="filter-tab"
              :class="{ active: filterType === 'all' }"
              @click="handleFilterChange('all')"
            >
              <span>全部</span>
            </div>
          </div>
          
          <div class="filter-controls">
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

        <!-- 发布动态 -->
        <div v-if="authStore.isAuthenticated" class="publish-box">
          <div class="publish-header">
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
              class="publish-input"
            />
          </div>
          <div class="publish-actions">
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
              <el-icon><Plus /></el-icon>
            </el-upload>
            <div class="action-buttons">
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
        <div v-loading="loading" class="dynamic-list">
          <DynamicCard
            v-for="dynamic in dynamics"
            :key="dynamic.id"
            :dynamic="dynamic"
            @delete="handleDelete"
            @refresh="loadDynamics"
          />
          
          <el-empty v-if="!loading && dynamics.length === 0" description="暂无动态" class="empty-state">
            <template v-if="!authStore.isAuthenticated">
              <el-button type="primary" @click="$router.push('/login')">登录查看动态</el-button>
            </template>
            <template v-else>
              <p class="empty-tip">关注一些用户，查看他们的动态吧</p>
              <el-button type="primary" @click="$router.push('/users')">发现用户</el-button>
            </template>
          </el-empty>
          
          <div v-if="hasMore && dynamics.length > 0" class="load-more">
            <el-button @click="loadMore" :loading="loadingMore">加载更多</el-button>
          </div>
        </div>
      </div>

      <!-- 侧边栏 -->
      <div class="sidebar">
        <el-card class="info-card">
          <template #header>
            <div class="card-header">
              <span>动态</span>
            </div>
          </template>
          <div class="info-content">
            <p>在这里查看你关注的人的最新动态</p>
            <el-divider />
            <div class="stats">
              <div class="stat-item">
                <div class="stat-value">{{ totalDynamics }}</div>
                <div class="stat-label">动态总数</div>
              </div>
            </div>
          </div>
        </el-card>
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
const filterType = ref('following') // following=关注的, all=全部
const dynamicType = ref('') // 动态类型筛选
const sortBy = ref('time') // time=时间, hot=热度

onMounted(() => {
  if (authStore.isAuthenticated) {
    loadDynamics()
  }
})

const loadDynamics = async (isLoadMore = false) => {
  if (!authStore.isAuthenticated) return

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

<style scoped lang="scss">
.dynamic-feed-page {
  min-height: 100vh;
  background: #f8fafc;
  // Header 高度是 64px，添加顶部间距
  padding-top: 80px; // 64px header + 16px spacing
  padding-bottom: 24px;

  // 移动端优化
  @media (max-width: 768px) {
    padding-top: 72px; // 移动端 header 稍小
    padding-bottom: 16px;
  }

  .container {
    max-width: 1200px;
    margin: 0 auto;
    display: grid;
    grid-template-columns: 1fr 320px;
    gap: 24px;
    padding: 0 16px;

    // 平板布局
    @media (max-width: 1024px) {
      grid-template-columns: 1fr 280px;
      gap: 16px;
      padding: 0 12px;
    }

    // 移动端布局
    @media (max-width: 768px) {
      grid-template-columns: 1fr;
      padding: 0 12px;
      gap: 0;
      
      .sidebar {
        display: none;
      }
    }

    // 小屏手机
    @media (max-width: 480px) {
      padding: 0 8px;
    }
  }

  .main-content {
    .filter-bar {
      background: white;
      border-radius: 16px;
      padding: 16px 24px;
      margin-bottom: 20px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
      border: 1px solid #f1f5f9;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;

      @media (max-width: 768px) {
        flex-direction: column;
        align-items: stretch;
        padding: 12px 16px;
        gap: 12px;
      }

      .filter-tabs {
        display: flex;
        gap: 8px;

        .filter-tab {
          padding: 8px 20px;
          border-radius: 8px;
          cursor: pointer;
          font-size: 15px;
          font-weight: 500;
          color: #64748b;
          transition: all 0.2s;
          user-select: none;

          &:hover {
            background: #f1f5f9;
            color: #475569;
          }

          &.active {
            background: #3b82f6;
            color: white;
          }

          @media (max-width: 768px) {
            flex: 1;
            text-align: center;
            padding: 10px 16px;
          }
        }
      }

      .filter-controls {
        display: flex;
        gap: 12px;
        align-items: center;

        @media (max-width: 768px) {
          width: 100%;
          
          .el-select {
            flex: 1;
            width: auto !important;
          }
        }

        :deep(.el-input__wrapper) {
          border-radius: 8px;
        }
      }
    }

    .publish-box {
      background: white;
      border-radius: 16px;
      padding: 24px;
      margin-bottom: 20px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
      border: 1px solid #f1f5f9;
      transition: all 0.2s;

      &:hover {
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
      }

      // 移动端优化
      @media (max-width: 768px) {
        border-radius: 12px;
        padding: 16px;
        margin-bottom: 16px;
      }

      .publish-header {
        display: flex;
        gap: 16px;
        margin-bottom: 20px;
        align-items: flex-start;

        // 移动端优化
        @media (max-width: 768px) {
          gap: 12px;
          margin-bottom: 16px;
        }

        .publish-input {
          flex: 1;

          :deep(.el-textarea__inner) {
            border-color: #e2e8f0;
            border-radius: 12px;
            padding: 12px 16px;
            font-size: 15px;
            line-height: 1.6;
            resize: none;
            transition: all 0.2s;

            &:focus {
              border-color: #3b82f6;
              box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
            }

            &::placeholder {
              color: #94a3b8;
            }

            // 移动端字体调整
            @media (max-width: 768px) {
              font-size: 14px;
              padding: 10px 12px;
            }
          }
        }
      }

      .publish-actions {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        gap: 16px;
        flex-wrap: wrap;

        // 移动端布局调整
        @media (max-width: 768px) {
          flex-direction: column;
          align-items: stretch;
          gap: 12px;
        }

        :deep(.el-upload-list) {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        :deep(.el-upload--picture-card) {
          width: 100px;
          height: 100px;
          border-radius: 12px;
          border: 2px dashed #cbd5e1;
          transition: all 0.2s;

          &:hover {
            border-color: #3b82f6;
            background: #f0f7ff;
          }

          // 移动端尺寸调整
          @media (max-width: 768px) {
            width: 80px;
            height: 80px;
          }

          @media (max-width: 480px) {
            width: 70px;
            height: 70px;
          }
        }

        :deep(.el-upload-list__item) {
          width: 100px;
          height: 100px;
          border-radius: 12px;

          @media (max-width: 768px) {
            width: 80px;
            height: 80px;
          }

          @media (max-width: 480px) {
            width: 70px;
            height: 70px;
          }
        }

        .action-buttons {
          display: flex;
          gap: 12px;
          align-items: center;
          margin-left: auto;

          // 移动端全宽
          @media (max-width: 768px) {
            width: 100%;
            margin-left: 0;
            justify-content: space-between;
          }

          .el-select {
            :deep(.el-input__wrapper) {
              border-radius: 8px;
            }

            // 移动端宽度调整
            @media (max-width: 768px) {
              flex: 1;
              width: auto !important;
            }
          }

          .el-button {
            border-radius: 8px;
            padding: 10px 24px;
            font-weight: 500;

            // 移动端按钮调整
            @media (max-width: 768px) {
              flex: 1;
              padding: 10px 16px;
            }
          }
        }
      }
    }

    .dynamic-list {
      min-height: 400px;

      // 移动端最小高度调整
      @media (max-width: 768px) {
        min-height: 300px;
      }

      .empty-state {
        background: white;
        border-radius: 16px;
        padding: 60px 20px;
        border: 1px solid #f1f5f9;

        // 移动端优化
        @media (max-width: 768px) {
          border-radius: 12px;
          padding: 40px 16px;
        }

        .empty-tip {
          color: #64748b;
          font-size: 15px;
          margin: 16px 0 24px;

          @media (max-width: 768px) {
            font-size: 14px;
            margin: 12px 0 20px;
          }
        }

        :deep(.el-empty__description) {
          color: #475569;
          font-size: 16px;

          @media (max-width: 768px) {
            font-size: 15px;
          }
        }

        :deep(.el-button) {
          @media (max-width: 768px) {
            width: 100%;
            max-width: 200px;
          }
        }
      }

      .load-more {
        text-align: center;
        padding: 32px 0;

        @media (max-width: 768px) {
          padding: 24px 0;
        }

        .el-button {
          border-radius: 8px;
          padding: 10px 32px;

          @media (max-width: 768px) {
            width: 100%;
            max-width: 300px;
          }
        }
      }
    }
  }

  .sidebar {
    .info-card {
      position: sticky;
      top: 96px; // 64px header + 32px spacing
      border-radius: 16px;
      border: 1px solid #f1f5f9;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);

      // 平板优化
      @media (max-width: 1024px) {
        top: 88px;
      }

      :deep(.el-card__header) {
        padding: 20px 24px;
        border-bottom: 1px solid #f1f5f9;

        @media (max-width: 1024px) {
          padding: 16px 20px;
        }
      }

      :deep(.el-card__body) {
        padding: 24px;

        @media (max-width: 1024px) {
          padding: 20px;
        }
      }

      .card-header {
        font-weight: 600;
        font-size: 17px;
        color: #1e293b;
        font-family: 'Noto Serif TC', serif;

        @media (max-width: 1024px) {
          font-size: 16px;
        }
      }

      .info-content {
        p {
          color: #64748b;
          line-height: 1.8;
          margin: 0;
          font-size: 14px;

          @media (max-width: 1024px) {
            font-size: 13px;
          }
        }

        .el-divider {
          margin: 20px 0;

          @media (max-width: 1024px) {
            margin: 16px 0;
          }
        }

        .stats {
          display: flex;
          justify-content: center;

          .stat-item {
            text-align: center;

            .stat-value {
              font-size: 32px;
              font-weight: 700;
              color: #3b82f6;
              font-family: 'Noto Sans TC', sans-serif;

              @media (max-width: 1024px) {
                font-size: 28px;
              }
            }

            .stat-label {
              font-size: 13px;
              color: #64748b;
              margin-top: 8px;
              font-weight: 500;

              @media (max-width: 1024px) {
                font-size: 12px;
                margin-top: 6px;
              }
            }
          }
        }
      }
    }
  }
}
</style>
