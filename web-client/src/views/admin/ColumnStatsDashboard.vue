<template>
  <div
    class="stats-dashboard min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-gray-100 p-6"
  >
    <!-- 返回和标题 -->
    <div class="mb-8">
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center">
          <el-button type="text" class="text-gray-400 hover:text-gray-300 mr-4" @click="handleBack">
            <el-icon class="mr-2"><ArrowLeft /></el-icon>
            返回
          </el-button>
          <div>
            <h1
              class="text-3xl font-bold font-mono bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-500"
            >
              {{ columnName }} - 数据仪表板
            </h1>
            <p class="text-gray-400 mt-2 font-light">深度分析专栏表现与用户互动</p>
          </div>
        </div>
        <div class="flex items-center space-x-3">
          <el-button
            type="info"
            size="large"
            class="bg-gray-800/50 border-gray-700 hover:bg-gray-700/50 backdrop-blur-sm"
            @click="refreshData"
          >
            <el-icon class="mr-2"><Refresh /></el-icon>
            刷新
          </el-button>
          <el-button
            type="primary"
            size="large"
            class="bg-gradient-to-r from-cyan-600 to-blue-600 border-0"
            @click="handleExport"
          >
            <el-icon class="mr-2"><Download /></el-icon>
            导出数据
          </el-button>
        </div>
      </div>

      <!-- 时间范围选择 -->
      <div class="mb-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center space-x-4">
            <div class="text-sm text-gray-400">时间范围:</div>
            <el-radio-group v-model="timeRange" @change="handleTimeRangeChange">
              <el-radio-button label="7d">最近7天</el-radio-button>
              <el-radio-button label="30d">最近30天</el-radio-button>
              <el-radio-button label="90d">最近90天</el-radio-button>
              <el-radio-button label="all">全部时间</el-radio-button>
            </el-radio-group>
          </div>
          <div class="flex items-center space-x-3">
            <el-date-picker
              v-model="dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              size="large"
              class="custom-datepicker"
              @change="handleDateRangeChange"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- 关键指标卡片 -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      <div
        class="bg-gray-800/30 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50 hover:border-cyan-500/30 transition-all duration-300 group"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-400 text-sm font-medium mb-1">总浏览量</p>
            <p class="text-3xl font-bold font-mono text-cyan-400">
              {{ formatNumber(stats.total_views) }}
            </p>
          </div>
          <div
            class="w-12 h-12 rounded-full bg-cyan-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300"
          >
            <el-icon class="text-2xl text-cyan-400"><View /></el-icon>
          </div>
        </div>
        <div class="mt-4 pt-4 border-t border-gray-700/50">
          <div class="flex items-center justify-between">
            <span class="text-xs text-gray-500">较上周</span>
            <span
              :class="[
                'text-xs font-medium',
                stats.views_change >= 0 ? 'text-green-400' : 'text-red-400',
              ]"
            >
              {{ stats.views_change >= 0 ? '+' : '' }}{{ stats.views_change }}%
            </span>
          </div>
        </div>
      </div>

      <div
        class="bg-gray-800/30 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50 hover:border-blue-500/30 transition-all duration-300 group"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-400 text-sm font-medium mb-1">总文章数</p>
            <p class="text-3xl font-bold font-mono text-blue-400">{{ stats.total_posts }}</p>
          </div>
          <div
            class="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300"
          >
            <el-icon class="text-2xl text-blue-400"><Document /></el-icon>
          </div>
        </div>
        <div class="mt-4 pt-4 border-t border-gray-700/50">
          <div class="flex items-center justify-between">
            <span class="text-xs text-gray-500">较上周</span>
            <span
              :class="[
                'text-xs font-medium',
                stats.posts_change >= 0 ? 'text-green-400' : 'text-red-400',
              ]"
            >
              {{ stats.posts_change >= 0 ? '+' : '' }}{{ stats.posts_change }}%
            </span>
          </div>
        </div>
      </div>

      <div
        class="bg-gray-800/30 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50 hover:border-green-500/30 transition-all duration-300 group"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-400 text-sm font-medium mb-1">互动率</p>
            <p class="text-3xl font-bold font-mono text-green-400">{{ stats.engagement_rate }}%</p>
          </div>
          <div
            class="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300"
          >
            <el-icon class="text-2xl text-green-400"><TrendCharts /></el-icon>
          </div>
        </div>
        <div class="mt-4 pt-4 border-t border-gray-700/50">
          <div class="flex items-center justify-between">
            <span class="text-xs text-gray-500">(点赞+评论)/浏览量</span>
            <span
              :class="[
                'text-xs font-medium',
                stats.engagement_change >= 0 ? 'text-green-400' : 'text-red-400',
              ]"
            >
              {{ stats.engagement_change >= 0 ? '+' : '' }}{{ stats.engagement_change }}%
            </span>
          </div>
        </div>
      </div>

      <div
        class="bg-gray-800/30 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50 hover:border-purple-500/30 transition-all duration-300 group"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-400 text-sm font-medium mb-1">质量评分</p>
            <p class="text-3xl font-bold font-mono text-purple-400">{{ stats.quality_score }}</p>
          </div>
          <div
            class="w-12 h-12 rounded-full bg-purple-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300"
          >
            <el-icon class="text-2xl text-purple-400"><Star /></el-icon>
          </div>
        </div>
        <div class="mt-4 pt-4 border-t border-gray-700/50">
          <div class="flex items-center justify-between">
            <span class="text-xs text-gray-500">基于综合指标</span>
            <span class="text-xs text-gray-500">满分100</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 图表区域 -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      <!-- 流量趋势图 -->
      <div class="bg-gray-800/20 backdrop-blur-sm rounded-xl p-6 border border-gray-700/30">
        <div class="flex items-center justify-between mb-6">
          <div>
            <h3 class="text-lg font-semibold text-gray-100">流量趋势</h3>
            <p class="text-sm text-gray-400">浏览量、点赞数、评论数随时间变化</p>
          </div>
          <el-select v-model="trafficChartType" size="small" class="w-32">
            <el-option label="折线图" value="line" />
            <el-option label="面积图" value="area" />
            <el-option label="柱状图" value="bar" />
          </el-select>
        </div>
        <div ref="trafficChart" class="h-80"></div>
      </div>

      <!-- 文章分布图 -->
      <div class="bg-gray-800/20 backdrop-blur-sm rounded-xl p-6 border border-gray-700/30">
        <div class="flex items-center justify-between mb-6">
          <div>
            <h3 class="text-lg font-semibold text-gray-100">文章互动分布</h3>
            <p class="text-sm text-gray-400">按互动量分类的文章数量</p>
          </div>
          <el-select v-model="distributionType" size="small" class="w-32">
            <el-option label="饼图" value="pie" />
            <el-option label="环形图" value="doughnut" />
            <el-option label="玫瑰图" value="rose" />
          </el-select>
        </div>
        <div ref="distributionChart" class="h-80"></div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      <!-- 作者贡献榜 -->
      <div class="bg-gray-800/20 backdrop-blur-sm rounded-xl p-6 border border-gray-700/30">
        <div class="flex items-center justify-between mb-6">
          <div>
            <h3 class="text-lg font-semibold text-gray-100">作者贡献榜</h3>
            <p class="text-sm text-gray-400">Top 10 贡献作者及其文章数</p>
          </div>
          <el-button type="text" size="small" class="text-cyan-400"> 查看全部 </el-button>
        </div>
        <div class="space-y-3">
          <div
            v-for="author in topAuthors"
            :key="author.id"
            class="flex items-center justify-between p-3 rounded-lg hover:bg-gray-700/30 transition-colors duration-200"
          >
            <div class="flex items-center">
              <div
                class="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-900/30 to-blue-900/30 flex items-center justify-center mr-3"
              >
                <span class="text-sm font-medium text-cyan-300">{{ author.name.charAt(0) }}</span>
              </div>
              <div>
                <div class="font-medium text-gray-100">{{ author.name }}</div>
                <div class="text-xs text-gray-500">{{ author.email }}</div>
              </div>
            </div>
            <div class="text-right">
              <div class="text-lg font-bold text-cyan-400">{{ author.post_count }} 篇</div>
              <div class="text-xs text-gray-500">{{ author.total_views }} 浏览</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 热门文章 -->
      <div class="bg-gray-800/20 backdrop-blur-sm rounded-xl p-6 border border-gray-700/30">
        <div class="flex items-center justify-between mb-6">
          <div>
            <h3 class="text-lg font-semibold text-gray-100">热门文章</h3>
            <p class="text-sm text-gray-400">浏览量最高的文章</p>
          </div>
          <el-button type="text" size="small" class="text-blue-400"> 查看全部 </el-button>
        </div>
        <div class="space-y-3">
          <div
            v-for="post in topPosts"
            :key="post.id"
            class="flex items-start p-3 rounded-lg hover:bg-gray-700/30 transition-colors duration-200"
          >
            <div class="flex-1 min-w-0">
              <div class="font-medium text-gray-100 truncate mb-1">{{ post.title }}</div>
              <div class="flex items-center text-xs text-gray-500 space-x-3">
                <span class="flex items-center">
                  <el-icon class="mr-1"><Calendar /></el-icon>
                  {{ formatDate(post.published_at) }}
                </span>
                <span class="flex items-center">
                  <el-icon class="mr-1"><View /></el-icon>
                  {{ formatNumber(post.view_count) }}
                </span>
                <span class="flex items-center">
                  <el-icon class="mr-1"><Star /></el-icon>
                  {{ formatNumber(post.like_count) }}
                </span>
              </div>
            </div>
            <div class="ml-3 text-right">
              <el-tag size="small" :type="post.view_count > 1000 ? 'success' : 'info'">
                {{ post.view_count > 1000 ? '爆款' : '热门' }}
              </el-tag>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 详细数据表格 -->
    <div class="bg-gray-800/20 backdrop-blur-sm rounded-xl p-6 border border-gray-700/30 mb-8">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h3 class="text-lg font-semibold text-gray-100">月度详细数据</h3>
          <p class="text-sm text-gray-400">每月数据统计与趋势分析</p>
        </div>
        <el-button type="primary" size="small" @click="exportMonthlyData">
          <el-icon class="mr-2"><Download /></el-icon>
          导出CSV
        </el-button>
      </div>
      <el-table
        :data="monthlyData"
        class="detailed-table"
        :header-cell-style="{
          background: 'rgba(30, 41, 59, 0.5)',
          color: '#94a3b8',
          fontWeight: '600',
          borderBottom: '1px solid rgba(71, 85, 105, 0.3)',
        }"
        :cell-style="{
          background: 'transparent',
          color: '#e2e8f0',
          borderBottom: '1px solid rgba(71, 85, 105, 0.2)',
        }"
      >
        <el-table-column prop="month" label="月份" width="120">
          <template #default="{ row }">
            <span class="font-mono text-gray-300">{{ row.month }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="post_count" label="文章数" width="100" align="center">
          <template #default="{ row }">
            <span
              class="font-bold"
              :class="row.post_count > 10 ? 'text-green-400' : 'text-blue-400'"
            >
              {{ row.post_count }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="view_count" label="浏览量" width="120" align="center">
          <template #default="{ row }">
            <span class="font-mono">{{ formatNumber(row.view_count) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="like_count" label="点赞数" width="100" align="center">
          <template #default="{ row }">
            <span class="font-mono text-yellow-400">{{ formatNumber(row.like_count) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="comment_count" label="评论数" width="100" align="center">
          <template #default="{ row }">
            <span class="font-mono text-cyan-400">{{ formatNumber(row.comment_count) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="avg_engagement" label="互动率" width="100" align="center">
          <template #default="{ row }">
            <span
              class="font-bold"
              :class="row.avg_engagement > 5 ? 'text-green-400' : 'text-gray-400'"
            >
              {{ row.avg_engagement.toFixed(1) }}%
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="growth" label="增长率" width="100" align="center">
          <template #default="{ row }">
            <span :class="['font-bold', row.growth >= 0 ? 'text-green-400' : 'text-red-400']">
              {{ row.growth >= 0 ? '+' : '' }}{{ row.growth }}%
            </span>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 加载状态 -->
    <div
      v-if="loading"
      class="fixed inset-0 bg-gray-950/80 backdrop-blur-sm flex items-center justify-center z-50"
    >
      <div class="text-center">
        <div
          class="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4"
        ></div>
        <p class="text-gray-300">加载数据中...</p>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { ref, reactive, onMounted, onUnmounted, nextTick, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { ElMessage } from 'element-plus'
  import { adminColumnApi } from '@/api/admin-column'
  import {
    ArrowLeft,
    Refresh,
    Download,
    View,
    Document,
    TrendCharts,
    Star,
    Calendar,
  } from '@element-plus/icons-vue'

  let echarts = null

  const loadECharts = async () => {
    if (!echarts) {
      const module = await import('echarts')
      echarts = module.default || module
    }
    return echarts
  }

  const router = useRouter()
  const route = useRoute()

  // 响应式数据
  const loading = ref(false)
  const columnName = ref('系统专栏')
  const timeRange = ref('30d')
  const dateRange = ref([])
  const trafficChartType = ref('line')
  const distributionType = ref('doughnut')

  // 图表引用
  const trafficChart = ref(null)
  const distributionChart = ref(null)
  let trafficChartInstance = null
  let distributionChartInstance = null

  // 统计数据
  const stats = reactive({
    total_views: 0,
    total_posts: 0,
    engagement_rate: 0,
    quality_score: 0,
    views_change: 0,
    posts_change: 0,
    engagement_change: 0,
  })

  const topAuthors = ref([])
  const topPosts = ref([])
  const monthlyData = ref([])

  // 初始化图表
  const initCharts = async () => {
    if (!trafficChart.value || !distributionChart.value) return

    await loadECharts()

    // 销毁旧实例
    if (trafficChartInstance) {
      trafficChartInstance.dispose()
    }
    if (distributionChartInstance) {
      distributionChartInstance.dispose()
    }

    // 创建新实例
    trafficChartInstance = echarts.init(trafficChart.value)
    distributionChartInstance = echarts.init(distributionChart.value)

    // 设置图表主题
    echarts.registerTheme('dark', {
      backgroundColor: 'transparent',
      textStyle: {
        color: '#94a3b8',
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '10%',
        top: '15%',
        containLabel: true,
      },
    })

    updateTrafficChart()
    updateDistributionChart()
  }

  // 更新流量趋势图
  const updateTrafficChart = () => {
    if (!trafficChartInstance) return

    // 从月度数据中提取图表数据
    const months = monthlyData.value.map(item => {
      // 将月份格式化为中文显示，如 "2024-01" -> "1月"
      const match = item.month ? item.month.match(/^(\d{4})-(\d{2})$/) : null
      if (match) {
        const monthNum = parseInt(match[2])
        return `${monthNum}月`
      }
      return item.month || ''
    })

    const viewData = monthlyData.value.map(item => item.view_count || 0)
    const likeData = monthlyData.value.map(item => item.like_count || 0)
    const commentData = monthlyData.value.map(item => item.comment_count || 0)

    const option = {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        borderColor: 'rgba(71, 85, 105, 0.5)',
        textStyle: {
          color: '#e2e8f0',
        },
        axisPointer: {
          type: 'shadow',
          shadowStyle: {
            color: 'rgba(56, 189, 248, 0.1)',
          },
        },
      },
      legend: {
        data: ['浏览量', '点赞数', '评论数'],
        textStyle: {
          color: '#94a3b8',
        },
        top: '0%',
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '10%',
        top: '15%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data:
          months.length > 0
            ? months
            : [
                '1月',
                '2月',
                '3月',
                '4月',
                '5月',
                '6月',
                '7月',
                '8月',
                '9月',
                '10月',
                '11月',
                '12月',
              ],
        axisLine: {
          lineStyle: {
            color: 'rgba(71, 85, 105, 0.5)',
          },
        },
        axisLabel: {
          color: '#94a3b8',
        },
      },
      yAxis: {
        type: 'value',
        axisLine: {
          lineStyle: {
            color: 'rgba(71, 85, 105, 0.5)',
          },
        },
        axisLabel: {
          color: '#94a3b8',
          formatter: value => {
            if (value >= 1000) return (value / 1000).toFixed(0) + 'K'
            return value
          },
        },
        splitLine: {
          lineStyle: {
            color: 'rgba(71, 85, 105, 0.2)',
            type: 'dashed',
          },
        },
      },
      series: [
        {
          name: '浏览量',
          type: trafficChartType.value === 'bar' ? 'bar' : 'line',
          data: viewData.length > 0 ? viewData : Array(12).fill(0),
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#0ea5e9' },
              { offset: 1, color: '#3b82f6' },
            ]),
          },
          areaStyle:
            trafficChartType.value === 'area'
              ? {
                  color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                    { offset: 0, color: 'rgba(14, 165, 233, 0.3)' },
                    { offset: 1, color: 'rgba(14, 165, 233, 0.05)' },
                  ]),
                }
              : null,
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
        },
        {
          name: '点赞数',
          type: trafficChartType.value === 'bar' ? 'bar' : 'line',
          data: likeData.length > 0 ? likeData : Array(12).fill(0),
          itemStyle: {
            color: '#10b981',
          },
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
        },
        {
          name: '评论数',
          type: trafficChartType.value === 'bar' ? 'bar' : 'line',
          data: commentData.length > 0 ? commentData : Array(12).fill(0),
          itemStyle: {
            color: '#8b5cf6',
          },
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
        },
      ],
    }

    trafficChartInstance.setOption(option)
  }

  // 更新分布图
  const updateDistributionChart = () => {
    if (!distributionChartInstance) return

    // 基于topPosts计算文章互动分布
    const calculateDistribution = () => {
      if (!topPosts.value || topPosts.value.length === 0) {
        // 如果没有数据，返回默认分布
        return [
          { value: 0, name: '高互动文章', itemStyle: { color: '#10b981' } },
          { value: 0, name: '中等互动文章', itemStyle: { color: '#0ea5e9' } },
          { value: 0, name: '低互动文章', itemStyle: { color: '#8b5cf6' } },
          { value: 0, name: '新发布文章', itemStyle: { color: '#f59e0b' } },
          { value: 0, name: '无互动文章', itemStyle: { color: '#ef4444' } },
        ]
      }

      // 计算分类
      const highInteraction = topPosts.value.filter(
        post => (post.like_count || 0) > 50 || (post.comment_count || 0) > 20
      ).length

      const mediumInteraction = topPosts.value.filter(post => {
        const likes = post.like_count || 0
        const comments = post.comment_count || 0
        return (likes > 20 && likes <= 50) || (comments > 10 && comments <= 20)
      }).length

      const lowInteraction = topPosts.value.filter(post => {
        const likes = post.like_count || 0
        const comments = post.comment_count || 0
        return (likes > 0 && likes <= 20) || (comments > 0 && comments <= 10)
      }).length

      // 新发布文章（最近7天内）
      const sevenDaysAgo = new Date()
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

      const newPosts = topPosts.value.filter(post => {
        if (!post.published_at) return false
        const publishedDate = new Date(post.published_at)
        return publishedDate > sevenDaysAgo
      }).length

      // 无互动文章
      const noInteraction = topPosts.value.filter(
        post => (post.like_count || 0) === 0 && (post.comment_count || 0) === 0
      ).length

      return [
        { value: highInteraction, name: '高互动文章', itemStyle: { color: '#10b981' } },
        { value: mediumInteraction, name: '中等互动文章', itemStyle: { color: '#0ea5e9' } },
        { value: lowInteraction, name: '低互动文章', itemStyle: { color: '#8b5cf6' } },
        { value: newPosts, name: '新发布文章', itemStyle: { color: '#f59e0b' } },
        { value: noInteraction, name: '无互动文章', itemStyle: { color: '#ef4444' } },
      ]
    }

    const distributionData = calculateDistribution()

    const option = {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        borderColor: 'rgba(71, 85, 105, 0.5)',
        textStyle: {
          color: '#e2e8f0',
        },
        formatter: '{a} <br/>{b}: {c} ({d}%)',
      },
      legend: {
        orient: 'vertical',
        right: 10,
        top: 'center',
        textStyle: {
          color: '#94a3b8',
        },
      },
      series: [
        {
          name: '文章互动分布',
          type: 'pie',
          radius: distributionType.value === 'doughnut' ? ['40%', '70%'] : '70%',
          roseType: distributionType.value === 'rose' ? 'area' : null,
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 8,
            borderColor: 'rgba(15, 23, 42, 0.9)',
            borderWidth: 2,
          },
          label: {
            show: true,
            color: '#e2e8f0',
            formatter: '{b}: {c}',
          },
          emphasis: {
            label: {
              show: true,
              fontSize: '16',
              fontWeight: 'bold',
            },
          },
          labelLine: {
            show: true,
          },
          data: distributionData,
        },
      ],
    }

    distributionChartInstance.setOption(option)
  }

  // 加载数据
  const loadData = async () => {
    loading.value = true
    try {
      const columnId = parseInt(route.params.id)

      if (!columnId) {
        ElMessage.error('无效的专栏ID')
        return
      }

      // 并发获取所有数据
      const [
        statsResponse,
        analyticsResponse,
        monthlyStatsResponse,
        authorRankingResponse,
        topPostsResponse,
      ] = await Promise.all([
        adminColumnApi.getSystemColumnStats(columnId, {
          time_range: timeRange.value,
          start_date: dateRange.value?.[0],
          end_date: dateRange.value?.[1],
        }),
        adminColumnApi.getSystemColumnAnalytics(columnId, {
          time_range: timeRange.value,
        }),
        adminColumnApi.getMonthlyStats(columnId, {
          months: 6, // 获取最近6个月的数据
        }),
        adminColumnApi.getAuthorRanking(columnId),
        adminColumnApi.getTopPosts(columnId, {
          limit: 5,
        }),
      ])

      // 更新统计数据
      if (statsResponse.data) {
        const statsData = statsResponse.data
        Object.assign(stats, {
          total_views: statsData.total_views || 0,
          total_posts: statsData.total_posts || 0,
          engagement_rate: statsData.engagement_rate || 0,
          quality_score: statsData.quality_score || 0,
          views_change: statsData.views_change || 0,
          posts_change: statsData.posts_change || 0,
          engagement_change: statsData.engagement_change || 0,
        })
      }

      // 更新作者数据
      if (authorRankingResponse.data) {
        topAuthors.value = authorRankingResponse.data
      }

      // 更新文章数据
      if (topPostsResponse.data) {
        topPosts.value = topPostsResponse.data
      }

      // 更新月度数据
      if (monthlyStatsResponse.data) {
        monthlyData.value = monthlyStatsResponse.data
      }

      // 设置专栏名称
      if (analyticsResponse.data && analyticsResponse.data.name) {
        columnName.value = analyticsResponse.data.name
      }

      // 更新图表
      nextTick(() => {
        initCharts()
      })
    } catch (error) {
      console.error('加载统计数据失败:', error)
      ElMessage.error('加载统计数据失败')
    } finally {
      loading.value = false
    }
  }

  // 事件处理
  const handleBack = () => {
    router.push('/admin/columns')
  }

  const refreshData = () => {
    loadData()
    ElMessage.success('数据已刷新')
  }

  const handleExport = () => {
    ElMessage.info('导出功能开发中...')
  }

  const exportMonthlyData = () => {
    ElMessage.info('CSV导出功能开发中...')
  }

  const handleTimeRangeChange = () => {
    loadData()
  }

  const handleDateRangeChange = () => {
    if (dateRange.value && dateRange.value.length === 2) {
      loadData()
    }
  }

  // 工具函数
  const formatNumber = num => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
    return num.toString()
  }

  const formatDate = dateString => {
    if (!dateString) return '未知'
    const date = new Date(dateString)
    return date.toLocaleDateString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // 响应图表类型变化
  watch(trafficChartType, () => {
    updateTrafficChart()
  })

  watch(distributionType, () => {
    updateDistributionChart()
  })

  // 生命周期
  onMounted(() => {
    loadData()
    document.title = '数据仪表板 - 管理员后台'

    // 监听窗口大小变化，重新渲染图表
    const handleResize = () => {
      if (trafficChartInstance) {
        trafficChartInstance.resize()
      }
      if (distributionChartInstance) {
        distributionChartInstance.resize()
      }
    }
    window.addEventListener('resize', handleResize)
  })

  onUnmounted(() => {
    if (trafficChartInstance) {
      trafficChartInstance.dispose()
    }
    if (distributionChartInstance) {
      distributionChartInstance.dispose()
    }
  })
</script>

<style scoped>
  .stats-dashboard {
    font-family:
      'Inter',
      'SF Pro Text',
      -apple-system,
      sans-serif;
  }

  .custom-datepicker :deep(.el-input__wrapper) {
    background: rgba(30, 41, 59, 0.5);
    border: 1px solid rgba(71, 85, 105, 0.3);
    backdrop-filter: blur(10px);
  }

  .custom-datepicker :deep(.el-input__inner) {
    color: #e2e8f0;
  }

  .detailed-table :deep(.hover-row) {
    transition: all 0.2s ease;
  }

  .detailed-table :deep(.hover-row:hover > td) {
    background: rgba(56, 189, 248, 0.05) !important;
    backdrop-filter: blur(10px);
  }

  /* 图表容器样式 */
  .traffic-chart,
  .distribution-chart {
    width: 100%;
    height: 100%;
  }

  /* 动画效果 */
  @keyframes fadeInUp {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .stats-dashboard > * {
    animation: fadeInUp 0.5s ease-out;
  }

  .stats-dashboard > *:nth-child(1) {
    animation-delay: 0.1s;
  }
  .stats-dashboard > *:nth-child(2) {
    animation-delay: 0.2s;
  }
  .stats-dashboard > *:nth-child(3) {
    animation-delay: 0.3s;
  }
  .stats-dashboard > *:nth-child(4) {
    animation-delay: 0.4s;
  }

  /* 滚动条样式 */
  ::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  ::-webkit-scrollbar-track {
    background: rgba(30, 41, 59, 0.3);
    border-radius: 4px;
  }

  ::-webkit-scrollbar-thumb {
    background: rgba(71, 85, 105, 0.5);
    border-radius: 4px;
  }

  ::-webkit-scrollbar-thumb:hover {
    background: rgba(100, 116, 139, 0.7);
  }
</style>
