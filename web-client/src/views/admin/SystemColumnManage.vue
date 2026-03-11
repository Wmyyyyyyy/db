<template>
  <div
    class="system-column-manage min-h-screen bg-gradient-to-br from-gray-950 to-gray-900 text-gray-100 p-6"
  >
    <!-- 页面头部 -->
    <div class="mb-8">
      <div class="flex items-center justify-between mb-4">
        <div>
          <h1
            class="text-3xl font-bold font-mono tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-500"
          >
            系统专栏管理中心
          </h1>
          <p class="text-gray-400 mt-2 font-light">管理系统专栏，监控内容质量与用户互动</p>
        </div>
        <div class="flex items-center space-x-4">
          <el-button
            type="primary"
            size="large"
            class="bg-gradient-to-r from-cyan-600 to-blue-600 border-0 hover:from-cyan-500 hover:to-blue-500 transition-all duration-300 shadow-lg hover:shadow-cyan-500/25"
            @click="handleCreate"
          >
            <el-icon class="mr-2"><Plus /></el-icon>
            新建系统专栏
          </el-button>
          <el-button
            type="info"
            size="large"
            class="bg-gray-800/50 border-gray-700 hover:bg-gray-700/50 backdrop-blur-sm"
            @click="refreshData"
          >
            <el-icon class="mr-2"><Refresh /></el-icon>
            刷新数据
          </el-button>
        </div>
      </div>

      <!-- 统计卡片 -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div
          class="bg-gray-800/30 backdrop-blur-sm rounded-xl p-5 border border-gray-700/50 hover:border-cyan-500/30 transition-all duration-300 group"
        >
          <div class="flex items-center justify-between">
            <div>
              <p class="text-gray-400 text-sm font-medium mb-1">专栏总数</p>
              <p class="text-3xl font-bold font-mono text-cyan-400">
                {{ stats.totalColumns || 0 }}
              </p>
            </div>
            <div
              class="w-12 h-12 rounded-full bg-cyan-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300"
            >
              <el-icon class="text-2xl text-cyan-400"><Collection /></el-icon>
            </div>
          </div>
          <div class="mt-3 pt-3 border-t border-gray-700/50">
            <p class="text-xs text-gray-500">系统级公共专栏</p>
          </div>
        </div>

        <div
          class="bg-gray-800/30 backdrop-blur-sm rounded-xl p-5 border border-gray-700/50 hover:border-blue-500/30 transition-all duration-300 group"
        >
          <div class="flex items-center justify-between">
            <div>
              <p class="text-gray-400 text-sm font-medium mb-1">总文章数</p>
              <p class="text-3xl font-bold font-mono text-blue-400">{{ stats.totalPosts || 0 }}</p>
            </div>
            <div
              class="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300"
            >
              <el-icon class="text-2xl text-blue-400"><Document /></el-icon>
            </div>
          </div>
          <div class="mt-3 pt-3 border-t border-gray-700/50">
            <p class="text-xs text-gray-500">所有专栏文章总和</p>
          </div>
        </div>

        <div
          class="bg-gray-800/30 backdrop-blur-sm rounded-xl p-5 border border-gray-700/50 hover:border-green-500/30 transition-all duration-300 group"
        >
          <div class="flex items-center justify-between">
            <div>
              <p class="text-gray-400 text-sm font-medium mb-1">总订阅数</p>
              <p class="text-3xl font-bold font-mono text-green-400">
                {{ stats.totalSubscribers || 0 }}
              </p>
            </div>
            <div
              class="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300"
            >
              <el-icon class="text-2xl text-green-400"><User /></el-icon>
            </div>
          </div>
          <div class="mt-3 pt-3 border-t border-gray-700/50">
            <p class="text-xs text-gray-500">用户订阅总量</p>
          </div>
        </div>

        <div
          class="bg-gray-800/30 backdrop-blur-sm rounded-xl p-5 border border-gray-700/50 hover:border-purple-500/30 transition-all duration-300 group"
        >
          <div class="flex items-center justify-between">
            <div>
              <p class="text-gray-400 text-sm font-medium mb-1">平均质量分</p>
              <p class="text-3xl font-bold font-mono text-purple-400">
                {{ stats.avgQualityScore ? stats.avgQualityScore.toFixed(1) : '0.0' }}
              </p>
            </div>
            <div
              class="w-12 h-12 rounded-full bg-purple-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300"
            >
              <el-icon class="text-2xl text-purple-400"><TrendCharts /></el-icon>
            </div>
          </div>
          <div class="mt-3 pt-3 border-t border-gray-700/50">
            <p class="text-xs text-gray-500">基于互动数据计算</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 搜索和筛选 -->
    <div class="bg-gray-800/20 backdrop-blur-sm rounded-xl p-5 mb-6 border border-gray-700/30">
      <div class="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div class="flex-1">
          <el-input
            v-model="searchQuery"
            placeholder="搜索专栏名称或描述..."
            clearable
            class="max-w-md"
            size="large"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </div>
        <div class="flex flex-wrap gap-3">
          <el-select
            v-model="filterStatus"
            placeholder="状态筛选"
            clearable
            size="large"
            class="w-32"
          >
            <el-option label="正常" value="active" />
            <el-option label="已删除" value="deleted" />
          </el-select>

          <el-select v-model="sortBy" placeholder="排序方式" size="large" class="w-36">
            <el-option label="创建时间 ▼" value="-created_at" />
            <el-option label="创建时间 ▲" value="created_at" />
            <el-option label="订阅数 ▼" value="-subscriber_count" />
            <el-option label="订阅数 ▲" value="subscriber_count" />
            <el-option label="文章数 ▼" value="-post_count" />
            <el-option label="文章数 ▲" value="post_count" />
          </el-select>
        </div>
      </div>
    </div>

    <!-- 数据表格 -->
    <div
      class="bg-gray-800/20 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/30"
    >
      <el-table
        v-loading="loading"
        :data="filteredColumns"
        class="admin-table"
        :header-cell-style="{
          background: 'rgba(30, 41, 59, 0.5)',
          color: '#94a3b8',
          fontWeight: '600',
          borderBottom: '1px solid rgba(71, 85, 105, 0.3)',
          backdropFilter: 'blur(10px)',
        }"
        :cell-style="{
          background: 'transparent',
          color: '#e2e8f0',
          borderBottom: '1px solid rgba(71, 85, 105, 0.2)',
        }"
        row-class-name="hover-row"
      >
        <el-table-column prop="id" label="ID" width="80">
          <template #default="{ row }">
            <span class="font-mono text-gray-400">#{{ row.id }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="name" label="专栏名称" min-width="200">
          <template #default="{ row }">
            <div class="flex items-center">
              <div class="w-10 h-10 rounded-lg overflow-hidden mr-3 border border-gray-700">
                <img
                  v-if="row.cover_image"
                  :src="row.cover_image"
                  :alt="row.name"
                  class="w-full h-full object-cover"
                />
                <div
                  v-else
                  class="w-full h-full bg-gradient-to-br from-cyan-900/30 to-blue-900/30 flex items-center justify-center"
                >
                  <el-icon class="text-gray-500"><Collection /></el-icon>
                </div>
              </div>
              <div>
                <div class="font-medium text-gray-100">{{ row.name }}</div>
                <div class="text-xs text-gray-500 mt-1 line-clamp-1">
                  {{ row.description || '暂无描述' }}
                </div>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="post_count" label="文章数" width="100" align="center">
          <template #default="{ row }">
            <span
              class="font-mono font-bold"
              :class="{
                'text-green-400': row.post_count > 50,
                'text-blue-400': row.post_count > 10 && row.post_count <= 50,
                'text-gray-400': row.post_count <= 10,
              }"
            >
              {{ row.post_count }}
            </span>
          </template>
        </el-table-column>

        <el-table-column prop="subscriber_count" label="订阅数" width="100" align="center">
          <template #default="{ row }">
            <span
              class="font-mono font-bold"
              :class="{
                'text-purple-400': row.subscriber_count > 100,
                'text-cyan-400': row.subscriber_count > 20 && row.subscriber_count <= 100,
                'text-gray-400': row.subscriber_count <= 20,
              }"
            >
              {{ row.subscriber_count }}
            </span>
          </template>
        </el-table-column>

        <el-table-column prop="view_count" label="浏览量" width="120" align="center">
          <template #default="{ row }">
            <div class="flex items-center justify-center">
              <el-icon class="mr-1 text-yellow-500"><View /></el-icon>
              <span class="font-mono">{{ formatNumber(row.view_count || 0) }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="quality_score" label="质量分" width="100" align="center">
          <template #default="{ row }">
            <div class="relative">
              <div class="w-10 h-10 mx-auto">
                <svg viewBox="0 0 36 36" class="circular-chart">
                  <path
                    class="circle-bg"
                    d="M18 2.0845
                      a 15.9155 15.9155 0 0 1 0 31.831
                      a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="rgba(71, 85, 105, 0.3)"
                    stroke-width="3"
                  />
                  <path
                    class="circle"
                    :stroke-dasharray="`${row.quality_score || 0}, 100`"
                    d="M18 2.0845
                      a 15.9155 15.9155 0 0 1 0 31.831
                      a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    :stroke="getQualityColor(row.quality_score || 0)"
                    stroke-width="3"
                    stroke-linecap="round"
                  />
                </svg>
              </div>
              <span
                class="absolute inset-0 flex items-center justify-center text-xs font-bold"
                :class="`text-${getQualityColor(row.quality_score || 0).replace('text-', '')}`"
              >
                {{ row.quality_score ? row.quality_score.toFixed(0) : '0' }}
              </span>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="last_activity_at" label="最后活跃" width="140">
          <template #default="{ row }">
            <div class="text-sm">
              <div v-if="row.last_activity_at" class="text-gray-300">
                {{ formatDate(row.last_activity_at) }}
              </div>
              <div v-else class="text-gray-500">暂无记录</div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <div class="flex items-center space-x-2">
              <el-button
                size="small"
                class="bg-cyan-600/20 hover:bg-cyan-600/40 border border-cyan-600/30 text-cyan-400"
                @click="handleViewStats(row)"
              >
                <el-icon class="mr-1"><DataAnalysis /></el-icon>
                统计
              </el-button>
              <el-button
                size="small"
                class="bg-blue-600/20 hover:bg-blue-600/40 border border-blue-600/30 text-blue-400"
                @click="handleEdit(row)"
              >
                <el-icon class="mr-1"><Edit /></el-icon>
                编辑
              </el-button>
              <el-button
                size="small"
                class="bg-gray-700/50 hover:bg-gray-600/50 border border-gray-600/30 text-gray-300"
                @click="handleViewDetail(row)"
              >
                <el-icon class="mr-1"><View /></el-icon>
                查看
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="p-4 border-t border-gray-700/30">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          background
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
          class="pagination-custom"
        />
      </div>
    </div>

    <!-- 空状态 -->
    <div v-if="!loading && filteredColumns.length === 0" class="text-center py-16">
      <div
        class="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center border border-gray-700/50"
      >
        <el-icon class="text-4xl text-gray-600"><Collection /></el-icon>
      </div>
      <h3 class="text-xl font-semibold text-gray-300 mb-2">暂无系统专栏</h3>
      <p class="text-gray-500 mb-6">还没有创建任何系统专栏，点击上方按钮创建第一个</p>
      <el-button
        type="primary"
        size="large"
        class="bg-gradient-to-r from-cyan-600 to-blue-600 border-0"
        @click="handleCreate"
      >
        <el-icon class="mr-2"><Plus /></el-icon>
        创建系统专栏
      </el-button>
    </div>
  </div>
</template>

<script setup>
  import { ref, computed, onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { ElMessage } from 'element-plus'
  import { adminColumnApi } from '@/api/admin-column'
  import {
    Plus,
    Refresh,
    Search,
    Collection,
    Document,
    User,
    TrendCharts,
    Edit,
    View,
    DataAnalysis,
  } from '@element-plus/icons-vue'

  const router = useRouter()

  // 响应式数据
  const loading = ref(false)
  const columns = ref([])
  const stats = ref({
    totalColumns: 0,
    totalPosts: 0,
    totalSubscribers: 0,
    avgQualityScore: 0,
  })

  const searchQuery = ref('')
  const filterStatus = ref('active')
  const sortBy = ref('-created_at')
  const currentPage = ref(1)
  const pageSize = ref(20)
  const total = ref(0)

  // 计算属性
  const filteredColumns = computed(() => {
    let filtered = [...columns.value]

    // 搜索过滤
    if (searchQuery.value) {
      const query = searchQuery.value.toLowerCase()
      filtered = filtered.filter(
        col =>
          col.name.toLowerCase().includes(query) ||
          (col.description && col.description.toLowerCase().includes(query))
      )
    }

    // 状态过滤
    if (filterStatus.value) {
      filtered = filtered.filter(col => col.status === filterStatus.value)
    }

    // 排序
    if (sortBy.value) {
      const [field, order] = sortBy.value.startsWith('-')
        ? [sortBy.value.slice(1), 'desc']
        : [sortBy.value, 'asc']

      filtered.sort((a, b) => {
        let aVal = a[field]
        let bVal = b[field]

        // 处理可能的null值
        aVal = aVal === null || aVal === undefined ? 0 : aVal
        bVal = bVal === null || bVal === undefined ? 0 : bVal

        if (order === 'desc') {
          return bVal - aVal
        } else {
          return aVal - bVal
        }
      })
    }

    // 分页
    const start = (currentPage.value - 1) * pageSize.value
    const end = start + pageSize.value
    return filtered.slice(start, end)
  })

  // 方法
  const fetchColumns = async () => {
    loading.value = true
    try {
      // 调用实际API
      const response = await adminColumnApi.getSystemColumns({
        page: currentPage.value,
        page_size: pageSize.value,
        search: searchQuery.value || undefined,
        status: filterStatus.value || undefined,
        ordering: sortBy.value || undefined,
      })

      if (response.data) {
        columns.value = response.data.items || response.data.data || []
        total.value = response.data.total || response.data.count || columns.value.length
      } else {
        columns.value = []
        total.value = 0
      }

      // 计算统计信息
      calculateStats()
    } catch (error) {
      console.error('获取系统专栏失败:', error)
      ElMessage.error('获取系统专栏数据失败')
      columns.value = []
      total.value = 0
    } finally {
      loading.value = false
    }
  }

  const calculateStats = () => {
    const cols = columns.value
    stats.value = {
      totalColumns: cols.length,
      totalPosts: cols.reduce((sum, col) => sum + (col.post_count || 0), 0),
      totalSubscribers: cols.reduce((sum, col) => sum + (col.subscriber_count || 0), 0),
      avgQualityScore:
        cols.length > 0
          ? cols.reduce((sum, col) => sum + (col.quality_score || 0), 0) / cols.length
          : 0,
    }
  }

  const refreshData = () => {
    fetchColumns()
    ElMessage.success('数据已刷新')
  }

  const handleCreate = () => {
    router.push('/admin/columns/system/create')
  }

  const handleEdit = column => {
    router.push(`/admin/columns/system/${column.id}/edit`)
  }

  const handleViewStats = column => {
    router.push(`/admin/columns/${column.id}/stats`)
  }

  const handleViewDetail = column => {
    router.push(`/columns/${column.id}`)
  }

  const handleSizeChange = val => {
    pageSize.value = val
    currentPage.value = 1
  }

  const handleCurrentChange = val => {
    currentPage.value = val
  }

  const formatNumber = num => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
    return num.toString()
  }

  const formatDate = dateString => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now - date
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    if (diffDays === 0) {
      return '今天'
    } else if (diffDays === 1) {
      return '昨天'
    } else if (diffDays < 7) {
      return `${diffDays}天前`
    } else if (diffDays < 30) {
      return `${Math.floor(diffDays / 7)}周前`
    } else {
      return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
    }
  }

  const getQualityColor = score => {
    if (score >= 80) return '#10b981' // green-500
    if (score >= 60) return '#0ea5e9' // blue-500
    if (score >= 40) return '#f59e0b' // yellow-500
    return '#ef4444' // red-500
  }

  // 生命周期
  onMounted(() => {
    fetchColumns()
    document.title = '系统专栏管理 - 管理员后台'
  })
</script>

<style scoped>
  .system-column-manage {
    font-family:
      'Inter',
      'SF Pro Text',
      -apple-system,
      sans-serif;
  }

  .admin-table :deep(.hover-row) {
    transition: all 0.2s ease;
  }

  .admin-table :deep(.hover-row:hover > td) {
    background: rgba(56, 189, 248, 0.05) !important;
    backdrop-filter: blur(10px);
  }

  .admin-table :deep(.el-table__inner-wrapper::before) {
    display: none;
  }

  .admin-table :deep(.el-table__header) {
    border-radius: 12px 12px 0 0;
  }

  .admin-table :deep(.el-table__body tr:last-child td) {
    border-bottom: none;
  }

  .circular-chart {
    width: 100%;
    height: 100%;
    transform: rotate(-90deg);
  }

  .circle {
    stroke-dasharray: 0 100;
    transition: stroke-dasharray 0.8s ease;
  }

  .pagination-custom :deep(.btn-prev),
  .pagination-custom :deep(.btn-next),
  .pagination-custom :deep(.number) {
    background: rgba(30, 41, 59, 0.5) !important;
    border: 1px solid rgba(71, 85, 105, 0.3) !important;
    color: #94a3b8 !important;
    backdrop-filter: blur(10px);
  }

  .pagination-custom :deep(.number:hover) {
    background: rgba(56, 189, 248, 0.1) !important;
    border-color: rgba(56, 189, 248, 0.3) !important;
    color: #38bdf8 !important;
  }

  .pagination-custom :deep(.number.active) {
    background: linear-gradient(135deg, #0ea5e9, #3b82f6) !important;
    border-color: transparent !important;
    color: white !important;
    font-weight: 600;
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

  /* 动画效果 */
  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .system-column-manage > * {
    animation: fadeIn 0.5s ease-out;
  }

  .system-column-manage > *:nth-child(1) {
    animation-delay: 0.1s;
  }
  .system-column-manage > *:nth-child(2) {
    animation-delay: 0.2s;
  }
  .system-column-manage > *:nth-child(3) {
    animation-delay: 0.3s;
  }
  .system-column-manage > *:nth-child(4) {
    animation-delay: 0.4s;
  }
</style>
