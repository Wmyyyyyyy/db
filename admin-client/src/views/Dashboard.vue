<template>
  <div class="dashboard">
    <h1 class="page-title">仪表盘</h1>
    
    <!-- Overview Statistics -->
    <el-row :gutter="20" class="stats-row">
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon user-icon">
              <el-icon><User /></el-icon>
            </div>
            <div class="stat-info">
              <p class="stat-label">总用户数</p>
              <h3 class="stat-value">{{ overview.total_users || 0 }}</h3>
              <p class="stat-change">
                今日新增: <span class="increase">+{{ overview.today_new_users || 0 }}</span>
              </p>
            </div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon blog-icon">
              <el-icon><Document /></el-icon>
            </div>
            <div class="stat-info">
              <p class="stat-label">总文章数</p>
              <h3 class="stat-value">{{ overview.total_blogs || 0 }}</h3>
              <p class="stat-change">
                今日新增: <span class="increase">+{{ overview.today_new_blogs || 0 }}</span>
              </p>
            </div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon question-icon">
              <el-icon><QuestionFilled /></el-icon>
            </div>
            <div class="stat-info">
              <p class="stat-label">总问题数</p>
              <h3 class="stat-value">{{ overview.total_questions || 0 }}</h3>
              <p class="stat-change">
                今日新增: <span class="increase">+{{ overview.today_new_questions || 0 }}</span>
              </p>
            </div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon comment-icon">
              <el-icon><ChatDotRound /></el-icon>
            </div>
            <div class="stat-info">
              <p class="stat-label">总评论数</p>
              <h3 class="stat-value">{{ overview.total_comments || 0 }}</h3>
              <p class="stat-change">
                今日新增: <span class="increase">+{{ overview.today_new_comments || 0 }}</span>
              </p>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
    
    <!-- Charts Row -->
    <el-row :gutter="20" class="charts-row">
      <el-col :xs="24" :lg="12">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="card-title">用户增长趋势</span>
              <el-tag size="small">最近30天</el-tag>
            </div>
          </template>
          <div ref="userChartRef" class="chart-container"></div>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :lg="12">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="card-title">内容增长趋势</span>
              <el-tag size="small">最近30天</el-tag>
            </div>
          </template>
          <div ref="contentChartRef" class="chart-container"></div>
        </el-card>
      </el-col>
    </el-row>
    
    <!-- Rankings Row -->
    <el-row :gutter="20" class="rankings-row">
      <el-col :xs="24" :lg="12">
        <el-card class="ranking-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="card-title">活跃用户排行</span>
              <el-tag size="small" type="success">Top 10</el-tag>
            </div>
          </template>
          <el-table
            :data="activeUsers"
            style="width: 100%"
            :show-header="true"
            v-loading="loadingActiveUsers"
          >
            <el-table-column type="index" label="排名" width="60" />
            <el-table-column prop="username" label="用户名" />
            <el-table-column prop="total_post_count" label="发帖数" width="100" align="right" />
          </el-table>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :lg="12">
        <el-card class="ranking-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="card-title">热门内容排行</span>
              <el-tag size="small" type="warning">Top 10</el-tag>
            </div>
          </template>
          <el-table
            :data="hotContent"
            style="width: 100%"
            :show-header="true"
            v-loading="loadingHotContent"
          >
            <el-table-column type="index" label="排名" width="60" />
            <el-table-column prop="title" label="标题" show-overflow-tooltip />
            <el-table-column prop="view_count" label="浏览量" width="100" align="right" />
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import {
  User,
  Document,
  QuestionFilled,
  ChatDotRound,
} from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import statisticsAPI from '@/api/admin/statistics'

// Refs
const userChartRef = ref(null)
const contentChartRef = ref(null)

// Data
const overview = ref({})
const activeUsers = ref([])
const hotContent = ref([])

// Loading states
const loadingActiveUsers = ref(false)
const loadingHotContent = ref(false)

// Chart instances
let userChart = null
let contentChart = null

/**
 * Load overview statistics
 */
const loadOverview = async () => {
  try {
    const response = await statisticsAPI.getOverview()
    if (response.code === 200) {
      overview.value = response.data
    }
  } catch (error) {
    console.error('Failed to load overview:', error)
    ElMessage.error('加载统计数据失败')
  }
}

/**
 * Load user growth chart
 */
const loadUserGrowthChart = async () => {
  try {
    const response = await statisticsAPI.getUserGrowth({ days: 30 })
    if (response.code === 200) {
      const data = response.data
      initUserChart(data)
    }
  } catch (error) {
    console.error('Failed to load user growth:', error)
  }
}

/**
 * Load content growth chart
 */
const loadContentGrowthChart = async () => {
  try {
    const response = await statisticsAPI.getContentGrowth({ days: 30 })
    if (response.code === 200) {
      const data = response.data
      initContentChart(data)
    }
  } catch (error) {
    console.error('Failed to load content growth:', error)
  }
}

/**
 * Load active users ranking
 */
const loadActiveUsers = async () => {
  loadingActiveUsers.value = true
  try {
    const response = await statisticsAPI.getActiveUsers({ limit: 10 })
    if (response.code === 200) {
      // 后端返回的数据在 data.users 中
      activeUsers.value = response.data?.users || []
    }
  } catch (error) {
    console.error('Failed to load active users:', error)
    activeUsers.value = []
  } finally {
    loadingActiveUsers.value = false
  }
}

/**
 * Load hot content ranking
 */
const loadHotContent = async () => {
  loadingHotContent.value = true
  try {
    const response = await statisticsAPI.getHotContent({ limit: 10, type: 'blog' })
    if (response.code === 200) {
      // 后端返回的数据在 data.content 中
      hotContent.value = response.data?.content || []
    }
  } catch (error) {
    console.error('Failed to load hot content:', error)
    hotContent.value = []
  } finally {
    loadingHotContent.value = false
  }
}

/**
 * Initialize user growth chart
 */
const initUserChart = (data) => {
  if (!userChartRef.value) return
  
  userChart = echarts.init(userChartRef.value)
  
  const option = {
    tooltip: {
      trigger: 'axis',
    },
    xAxis: {
      type: 'category',
      data: data.dates || [],
      boundaryGap: false,
    },
    yAxis: {
      type: 'value',
    },
    series: [
      {
        name: '新增用户',
        type: 'line',
        data: data.counts || [],
        smooth: true,
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(59, 130, 246, 0.3)' },
              { offset: 1, color: 'rgba(59, 130, 246, 0.05)' },
            ],
          },
        },
        itemStyle: {
          color: '#3b82f6',
        },
      },
    ],
  }
  
  userChart.setOption(option)
}

/**
 * Initialize content growth chart
 */
const initContentChart = (data) => {
  if (!contentChartRef.value) return
  
  contentChart = echarts.init(contentChartRef.value)
  
  const option = {
    tooltip: {
      trigger: 'axis',
    },
    legend: {
      data: ['博客', '问题'],
    },
    xAxis: {
      type: 'category',
      data: data.dates || [],
      boundaryGap: false,
    },
    yAxis: {
      type: 'value',
    },
    series: [
      {
        name: '博客',
        type: 'line',
        data: data.blog_counts || [],
        smooth: true,
        itemStyle: {
          color: '#3b82f6',
        },
      },
      {
        name: '问题',
        type: 'line',
        data: data.question_counts || [],
        smooth: true,
        itemStyle: {
          color: '#10b981',
        },
      },
    ],
  }
  
  contentChart.setOption(option)
}

/**
 * Handle window resize
 */
const handleResize = () => {
  userChart?.resize()
  contentChart?.resize()
}

// Lifecycle hooks
onMounted(() => {
  loadOverview()
  loadUserGrowthChart()
  loadContentGrowthChart()
  loadActiveUsers()
  loadHotContent()
  
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  userChart?.dispose()
  contentChart?.dispose()
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.dashboard {
  padding: 24px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 24px 0;
  font-family: 'Noto Serif TC', serif;
}

/* Stats Row */
.stats-row {
  margin-bottom: 24px;
}

.stat-card {
  margin-bottom: 20px;
  transition: transform 0.2s;
}

.stat-card:hover {
  transform: translateY(-4px);
}

.stat-content {
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: white;
}

.user-icon {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.blog-icon {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.question-icon {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
}

.comment-icon {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
}

.stat-info {
  flex: 1;
}

.stat-label {
  font-size: 14px;
  color: #64748b;
  margin: 0 0 4px 0;
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 4px 0;
}

.stat-change {
  font-size: 12px;
  color: #64748b;
  margin: 0;
}

.stat-change .increase {
  color: #10b981;
  font-weight: 500;
}

/* Charts Row */
.charts-row {
  margin-bottom: 24px;
}

.chart-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-size: 16px;
  font-weight: 500;
  color: #1e293b;
}

.chart-container {
  width: 100%;
  height: 300px;
}

/* Rankings Row */
.rankings-row {
  margin-bottom: 24px;
}

.ranking-card {
  margin-bottom: 20px;
}

/* Responsive */
@media (max-width: 768px) {
  .dashboard {
    padding: 16px;
  }
  
  .page-title {
    font-size: 20px;
    margin-bottom: 16px;
  }
  
  .stat-value {
    font-size: 24px;
  }
  
  .chart-container {
    height: 250px;
  }
}
</style>
