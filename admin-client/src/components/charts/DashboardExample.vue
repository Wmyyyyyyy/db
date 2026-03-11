<template>
  <div class="dashboard-example">
    <h2>图表组件使用示例</h2>
    <p class="description">
      这是一个展示如何使用 LineChart 和 BarChart 组件的示例页面。 可以参考这个示例来重构
      Dashboard.vue 中的图表。
    </p>

    <!-- 折线图示例 -->
    <el-row :gutter="20" style="margin-bottom: 20px">
      <el-col :xs="24" :lg="12">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="card-title">折线图示例 - 单条线</span>
              <el-tag size="small">LineChart</el-tag>
            </div>
          </template>
          <LineChart
            :data="singleLineData"
            height="300px"
            :smooth="true"
            :show-area="true"
            :show-legend="false"
          />
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="card-title">折线图示例 - 多条线</span>
              <el-tag size="small">LineChart</el-tag>
            </div>
          </template>
          <LineChart
            :data="multiLineData"
            height="300px"
            :smooth="true"
            :show-area="false"
            :show-legend="true"
          />
        </el-card>
      </el-col>
    </el-row>

    <!-- 柱状图示例 -->
    <el-row :gutter="20" style="margin-bottom: 20px">
      <el-col :xs="24" :lg="12">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="card-title">柱状图示例 - 纵向</span>
              <el-tag size="small" type="success">BarChart</el-tag>
            </div>
          </template>
          <BarChart
            :data="verticalBarData"
            height="300px"
            :horizontal="false"
            :show-legend="true"
          />
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="card-title">柱状图示例 - 横向</span>
              <el-tag size="small" type="success">BarChart</el-tag>
            </div>
          </template>
          <BarChart
            :data="horizontalBarData"
            height="300px"
            :horizontal="true"
            :show-legend="false"
          />
        </el-card>
      </el-col>
    </el-row>

    <!-- 堆叠柱状图示例 -->
    <el-row :gutter="20">
      <el-col :xs="24">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="card-title">柱状图示例 - 堆叠</span>
              <el-tag size="small" type="warning">BarChart (Stack)</el-tag>
            </div>
          </template>
          <BarChart
            :data="stackBarData"
            height="300px"
            :horizontal="false"
            :show-legend="true"
            :stack="true"
          />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
  import { ref } from 'vue'
  import LineChart from './LineChart.vue'
  import BarChart from './BarChart.vue'

  // 单条折线数据
  const singleLineData = ref({
    dates: ['1月', '2月', '3月', '4月', '5月', '6月', '7月'],
    series: [
      {
        name: '新增用户',
        data: [120, 132, 101, 134, 90, 230, 210],
        color: '#3b82f6',
      },
    ],
  })

  // 多条折线数据
  const multiLineData = ref({
    dates: ['1月', '2月', '3月', '4月', '5月', '6月', '7月'],
    series: [
      {
        name: '博客',
        data: [120, 132, 101, 134, 90, 230, 210],
        color: '#3b82f6',
      },
      {
        name: '问题',
        data: [220, 182, 191, 234, 290, 330, 310],
        color: '#10b981',
      },
      {
        name: '评论',
        data: [150, 232, 201, 154, 190, 330, 410],
        color: '#f59e0b',
      },
    ],
  })

  // 纵向柱状图数据
  const verticalBarData = ref({
    categories: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
    series: [
      {
        name: '博客',
        data: [120, 132, 101, 134, 90, 230, 210],
        color: '#3b82f6',
      },
      {
        name: '问题',
        data: [220, 182, 191, 234, 290, 330, 310],
        color: '#10b981',
      },
    ],
  })

  // 横向柱状图数据（排行榜）
  const horizontalBarData = ref({
    categories: ['用户A', '用户B', '用户C', '用户D', '用户E'],
    series: [
      {
        name: '发帖数',
        data: [320, 280, 250, 220, 200],
        color: '#3b82f6',
      },
    ],
  })

  // 堆叠柱状图数据
  const stackBarData = ref({
    categories: ['1月', '2月', '3月', '4月', '5月', '6月'],
    series: [
      {
        name: '技术',
        data: [120, 132, 101, 134, 90, 230],
        color: '#3b82f6',
      },
      {
        name: '生活',
        data: [220, 182, 191, 234, 290, 330],
        color: '#10b981',
      },
      {
        name: '娱乐',
        data: [150, 232, 201, 154, 190, 330],
        color: '#f59e0b',
      },
      {
        name: '其他',
        data: [98, 77, 101, 99, 40, 120],
        color: '#ef4444',
      },
    ],
  })
</script>

<style scoped>
  .dashboard-example {
    padding: 24px;
  }

  h2 {
    font-size: 24px;
    font-weight: 600;
    color: #1e293b;
    margin: 0 0 12px 0;
    font-family: 'Noto Serif TC', serif;
  }

  .description {
    font-size: 14px;
    color: #64748b;
    margin: 0 0 24px 0;
    line-height: 1.6;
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
</style>
