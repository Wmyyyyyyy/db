<template>
  <PageContainer title="仪表盘">
    <OverviewStats
      :overview="overview"
      :loading="loading.overview"
      @retry="() => loadOverview()"
    />

    <el-row :gutter="20" class="charts-row">
      <el-col :xs="24" :lg="12">
        <el-card
          v-loading="loading.userGrowth"
          class="chart-card"
          shadow="hover"
        >
          <template #header>
            <div class="card-header">
              <span class="card-title">用户增长趋势</span>
              <div class="header-actions">
                <el-tooltip content="刷新" placement="bottom">
                  <el-button
                    :icon="Refresh"
                    circle
                    size="small"
                    :loading="loading.userGrowth"
                    aria-label="刷新用户增长数据"
                    @click="loadUserGrowthChart"
                  />
                </el-tooltip>
                <el-tag size="small">最近30天</el-tag>
              </div>
            </div>
          </template>
          <template v-if="error.userGrowth">
            <div class="error-state" role="alert">
              <el-icon :size="48" color="#ef4444"><WarningFilled /></el-icon>
              <p>{{ error.userGrowth }}</p>
              <el-button
                type="primary"
                size="small"
                @click="loadUserGrowthChart"
              >
                重试
              </el-button>
            </div>
          </template>
          <template v-else-if="userGrowthData.series.length > 0">
            <LineChart
              :data="userGrowthData"
              height="300px"
              :smooth="true"
              :show-area="true"
              :show-legend="false"
            />
          </template>
          <template v-else>
            <el-empty description="暂无数据" :image-size="100" />
          </template>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card
          v-loading="loading.contentGrowth"
          class="chart-card"
          shadow="hover"
        >
          <template #header>
            <div class="card-header">
              <span class="card-title">内容增长趋势</span>
              <div class="header-actions">
                <el-tooltip content="刷新" placement="bottom">
                  <el-button
                    :icon="Refresh"
                    circle
                    size="small"
                    :loading="loading.contentGrowth"
                    aria-label="刷新内容增长数据"
                    @click="loadContentGrowthChart"
                  />
                </el-tooltip>
                <el-tag size="small">最近30天</el-tag>
              </div>
            </div>
          </template>
          <template v-if="error.contentGrowth">
            <div class="error-state" role="alert">
              <el-icon :size="48" color="#ef4444"><WarningFilled /></el-icon>
              <p>{{ error.contentGrowth }}</p>
              <el-button
                type="primary"
                size="small"
                @click="loadContentGrowthChart"
              >
                重试
              </el-button>
            </div>
          </template>
          <template v-else-if="contentGrowthData.series.length > 0">
            <LineChart
              :data="contentGrowthData"
              height="300px"
              :smooth="true"
              :show-area="false"
              :show-legend="true"
            />
          </template>
          <template v-else>
            <el-empty description="暂无数据" :image-size="100" />
          </template>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="rankings-row">
      <el-col :xs="24" :lg="12">
        <el-card class="ranking-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="card-title">活跃用户排行</span>
              <div class="header-actions">
                <el-tooltip content="刷新" placement="bottom">
                  <el-button
                    :icon="Refresh"
                    circle
                    size="small"
                    :loading="loading.activeUsers"
                    aria-label="刷新活跃用户排行"
                    @click="loadActiveUsers"
                  />
                </el-tooltip>
                <el-tag size="small" type="success">Top 10</el-tag>
              </div>
            </div>
          </template>
          <template v-if="error.activeUsers">
            <div class="error-state" role="alert">
              <el-icon :size="48" color="#ef4444"><WarningFilled /></el-icon>
              <p>{{ error.activeUsers }}</p>
              <el-button type="primary" size="small" @click="loadActiveUsers">
                重试
              </el-button>
            </div>
          </template>
          <template v-else-if="activeUsers.length > 0">
            <el-table
              v-loading="loading.activeUsers"
              :data="activeUsers"
              style="width: 100%"
              :show-header="true"
              role="table"
              aria-label="活跃用户排行榜"
            >
              <el-table-column type="index" label="排名" width="60" />
              <el-table-column prop="username" label="用户名" />
              <el-table-column
                prop="total_post_count"
                label="发帖数"
                width="100"
                align="right"
              />
            </el-table>
          </template>
          <template v-else>
            <el-empty description="暂无数据" :image-size="100" />
          </template>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card class="ranking-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="card-title">热门内容排行</span>
              <div class="header-actions">
                <el-tooltip content="刷新" placement="bottom">
                  <el-button
                    :icon="Refresh"
                    circle
                    size="small"
                    :loading="loading.hotContent"
                    aria-label="刷新热门内容排行"
                    @click="loadHotContent"
                  />
                </el-tooltip>
                <el-tag size="small" type="warning">Top 10</el-tag>
              </div>
            </div>
          </template>
          <template v-if="error.hotContent">
            <div class="error-state" role="alert">
              <el-icon :size="48" color="#ef4444"><WarningFilled /></el-icon>
              <p>{{ error.hotContent }}</p>
              <el-button type="primary" size="small" @click="loadHotContent">
                重试
              </el-button>
            </div>
          </template>
          <template v-else-if="hotContent.length > 0">
            <el-table
              v-loading="loading.hotContent"
              :data="hotContent"
              style="width: 100%"
              :show-header="true"
              role="table"
              aria-label="热门内容排行榜"
            >
              <el-table-column type="index" label="排名" width="60" />
              <el-table-column
                prop="title"
                label="标题"
                show-overflow-tooltip
              />
              <el-table-column
                prop="hot_score"
                label="热度"
                width="80"
                align="right"
              >
                <template #default="{ row }">
                  <el-tag size="small" type="danger" effect="plain">
                    {{ Math.round(row.hot_score) }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="互动" width="100" align="center">
                <template #default="{ row }">
                  <el-tooltip content="浏览/评论/收藏" placement="top">
                    <span class="interaction-stats">
                      {{ row.view_count }}/{{ row.comment_count }}/{{
                        row.collection_count
                      }}
                    </span>
                  </el-tooltip>
                </template>
              </el-table-column>
            </el-table>
          </template>
          <template v-else>
            <el-empty description="暂无数据" :image-size="100" />
          </template>
        </el-card>
      </el-col>
    </el-row>

    <div class="dashboard-footer">
      <el-button
        type="primary"
        :icon="Refresh"
        :loading="isRefreshing"
        aria-label="刷新所有数据"
        @click="refreshAll"
      >
        刷新全部数据
      </el-button>
      <span v-if="lastUpdateTime" class="last-update">
        上次更新: {{ lastUpdateTime }}
      </span>
    </div>
  </PageContainer>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import { ElMessage } from "element-plus";
import { Refresh, WarningFilled } from "@element-plus/icons-vue";
import statisticsAPI from "@/api/admin/statistics";
import {
  handleError,
  withErrorHandling,
  ErrorLevel,
} from "@/utils/errorHandler";
import PageContainer from "@/components/common/PageContainer.vue";
import LineChart from "@/components/charts/LineChart.vue";
import OverviewStats from "@/components/dashboard/OverviewStats.vue";

const AUTO_REFRESH_INTERVAL = 5 * 60 * 1000;

const loading = ref({
  overview: false,
  userGrowth: false,
  contentGrowth: false,
  activeUsers: false,
  hotContent: false,
});

const error = ref({
  overview: null,
  userGrowth: null,
  contentGrowth: null,
  activeUsers: null,
  hotContent: null,
});

const overview = ref({});
const userGrowthData = ref({ dates: [], series: [] });
const contentGrowthData = ref({ dates: [], series: [] });
const activeUsers = ref([]);
const hotContent = ref([]);
const isRefreshing = ref(false);
const lastUpdateTime = ref(null);
let autoRefreshTimer = null;

const updateLastTime = () => {
  const now = new Date();
  lastUpdateTime.value = now.toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

const loadOverview = async () => {
  loading.value.overview = true;
  error.value.overview = null;
  try {
    const response = await statisticsAPI.getOverview();
    if (response) {
      overview.value = response;
    } else {
      // 错误已由 API 层的 withErrorHandling 处理
      error.value.overview = "加载统计数据失败";
    }
  } catch (err) {
    handleError(err, {
      context: "加载统计数据",
      defaultMessage: "加载统计数据失败",
      showMessage: false, // 在 UI 中显示错误，不弹窗
      level: ErrorLevel.ERROR,
    });
    error.value.overview = "加载统计数据失败";
  } finally {
    loading.value.overview = false;
  }
};

const loadUserGrowthChart = async () => {
  loading.value.userGrowth = true;
  error.value.userGrowth = null;
  try {
    const response = await statisticsAPI.getUserGrowth({ days: 30 });
    if (response) {
      const growthData = response.growth_data || [];
      userGrowthData.value = {
        dates: growthData.map((item) => item.date),
        series: [
          {
            name: "新增用户",
            data: growthData.map((item) => item.count),
            color: "#3b82f6",
          },
        ],
      };
    } else {
      error.value.userGrowth = "加载用户增长数据失败";
    }
  } catch (err) {
    handleError(err, {
      context: "加载用户增长数据",
      defaultMessage: "加载用户增长数据失败",
      showMessage: false,
      level: ErrorLevel.ERROR,
    });
    error.value.userGrowth = "加载用户增长数据失败";
  } finally {
    loading.value.userGrowth = false;
  }
};

const loadContentGrowthChart = async () => {
  loading.value.contentGrowth = true;
  error.value.contentGrowth = null;
  try {
    const response = await statisticsAPI.getContentGrowth({ days: 30 });
    if (response) {
      const blogGrowth = response.blog_growth || [];
      contentGrowthData.value = {
        dates: blogGrowth.map((item) => item.date),
        series: [
          {
            name: "博客",
            data: blogGrowth.map((item) => item.count),
            color: "#3b82f6",
          },
        ],
      };
    } else {
      error.value.contentGrowth = "加载内容增长数据失败";
    }
  } catch (err) {
    handleError(err, {
      context: "加载内容增长数据",
      defaultMessage: "加载内容增长数据失败",
      showMessage: false,
      level: ErrorLevel.ERROR,
    });
    error.value.contentGrowth = "加载内容增长数据失败";
  } finally {
    loading.value.contentGrowth = false;
  }
};

const loadActiveUsers = async () => {
  loading.value.activeUsers = true;
  error.value.activeUsers = null;
  try {
    const response = await statisticsAPI.getActiveUsers({ limit: 10 });
    if (response) {
      activeUsers.value = response.users || [];
    } else {
      error.value.activeUsers = "加载活跃用户失败";
      activeUsers.value = [];
    }
  } catch (err) {
    handleError(err, {
      context: "加载活跃用户",
      defaultMessage: "加载活跃用户失败",
      showMessage: false,
      level: ErrorLevel.ERROR,
    });
    error.value.activeUsers = "加载活跃用户失败";
    activeUsers.value = [];
  } finally {
    loading.value.activeUsers = false;
  }
};

const loadHotContent = async () => {
  loading.value.hotContent = true;
  error.value.hotContent = null;
  try {
    const response = await statisticsAPI.getHotContent({
      limit: 10,
      content_type: "blog",
      sort_by: "hot_score",
      days: 30,
    });
    if (response) {
      hotContent.value = response.content || [];
    } else {
      error.value.hotContent = "加载热门内容失败";
      hotContent.value = [];
    }
  } catch (err) {
    handleError(err, {
      context: "加载热门内容",
      defaultMessage: "加载热门内容失败",
      showMessage: false,
      level: ErrorLevel.ERROR,
    });
    error.value.hotContent = "加载热门内容失败";
    hotContent.value = [];
  } finally {
    loading.value.hotContent = false;
  }
};

const loadAllData = async () => {
  await Promise.all([
    loadOverview(),
    loadUserGrowthChart(),
    loadContentGrowthChart(),
    loadActiveUsers(),
    loadHotContent(),
  ]);
  updateLastTime();
};

const refreshAll = async () => {
  isRefreshing.value = true;
  try {
    await loadAllData();
    ElMessage.success("数据已刷新");
  } catch (err) {
    handleError(err, {
      context: "刷新仪表盘",
      defaultMessage: "刷新失败，请重试",
      showMessage: true,
      level: ErrorLevel.ERROR,
    });
  } finally {
    isRefreshing.value = false;
  }
};

const startAutoRefresh = () => {
  stopAutoRefresh();
  autoRefreshTimer = setInterval(() => {
    loadAllData();
  }, AUTO_REFRESH_INTERVAL);
};

const stopAutoRefresh = () => {
  if (autoRefreshTimer) {
    clearInterval(autoRefreshTimer);
    autoRefreshTimer = null;
  }
};

onMounted(() => {
  loadAllData();
  startAutoRefresh();
});

onUnmounted(() => {
  stopAutoRefresh();
});
</script>

<style scoped>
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

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.rankings-row {
  margin-bottom: 24px;
}

.ranking-card {
  margin-bottom: 20px;
}

.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  text-align: center;
}

.error-state p {
  margin: 16px 0;
  color: #64748b;
  font-size: 14px;
}

.interaction-stats {
  font-size: 12px;
  color: #64748b;
  cursor: help;
}

.dashboard-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 20px 0;
  border-top: 1px solid #e2e8f0;
  margin-top: 20px;
}

.last-update {
  font-size: 12px;
  color: #94a3b8;
}

@media (max-width: 768px) {
  .header-actions {
    flex-wrap: wrap;
  }

  .dashboard-footer {
    flex-direction: column;
  }
}
</style>
