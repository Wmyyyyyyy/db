# 图表组件使用文档

本目录包含基于 ECharts 封装的可复用图表组件，用于后台管理系统的数据可视化。

## 组件列表

### 1. LineChart（折线图）

用于显示增长趋势数据，支持单条或多条折线。

#### Props

| 属性       | 类型    | 默认值                    | 说明         |
| ---------- | ------- | ------------------------- | ------------ |
| data       | Object  | { dates: [], series: [] } | 图表数据     |
| title      | String  | ''                        | 图表标题     |
| width      | String  | '100%'                    | 图表宽度     |
| height     | String  | '300px'                   | 图表高度     |
| smooth     | Boolean | true                      | 是否平滑曲线 |
| showArea   | Boolean | true                      | 是否显示面积 |
| showLegend | Boolean | true                      | 是否显示图例 |

#### 数据格式

```javascript
{
  dates: ['2024-01-01', '2024-01-02', '2024-01-03'],
  series: [
    {
      name: '新增用户',
      data: [10, 15, 20],
      color: '#3b82f6' // 可选，自定义颜色
    },
    {
      name: '活跃用户',
      data: [8, 12, 18],
      color: '#10b981'
    }
  ]
}
```

#### 使用示例

```vue
<template>
  <LineChart
    :data="userGrowthData"
    title="用户增长趋势"
    height="400px"
    :smooth="true"
    :show-area="true"
  />
</template>

<script setup>
  import { ref } from 'vue'
  import LineChart from '@/components/charts/LineChart.vue'

  const userGrowthData = ref({
    dates: ['2024-01-01', '2024-01-02', '2024-01-03'],
    series: [
      {
        name: '新增用户',
        data: [10, 15, 20],
      },
    ],
  })
</script>
```

### 2. BarChart（柱状图）

用于显示统计对比数据，支持纵向、横向、堆叠等多种展示方式。

#### Props

| 属性       | 类型    | 默认值                         | 说明         |
| ---------- | ------- | ------------------------------ | ------------ |
| data       | Object  | { categories: [], series: [] } | 图表数据     |
| title      | String  | ''                             | 图表标题     |
| width      | String  | '100%'                         | 图表宽度     |
| height     | String  | '300px'                        | 图表高度     |
| horizontal | Boolean | false                          | 是否横向显示 |
| showLegend | Boolean | true                           | 是否显示图例 |
| stack      | Boolean | false                          | 是否堆叠显示 |

#### 数据格式

```javascript
{
  categories: ['周一', '周二', '周三', '周四', '周五'],
  series: [
    {
      name: '博客',
      data: [120, 132, 101, 134, 90],
      color: '#3b82f6' // 可选，自定义颜色
    },
    {
      name: '问题',
      data: [220, 182, 191, 234, 290],
      color: '#10b981'
    }
  ]
}
```

#### 使用示例

**纵向柱状图**

```vue
<template>
  <BarChart :data="contentData" title="内容统计" height="400px" />
</template>

<script setup>
  import { ref } from 'vue'
  import BarChart from '@/components/charts/BarChart.vue'

  const contentData = ref({
    categories: ['周一', '周二', '周三', '周四', '周五'],
    series: [
      {
        name: '博客',
        data: [120, 132, 101, 134, 90],
      },
      {
        name: '问题',
        data: [220, 182, 191, 234, 290],
      },
    ],
  })
</script>
```

**横向柱状图**

```vue
<template>
  <BarChart :data="rankingData" title="用户排行" height="400px" :horizontal="true" />
</template>

<script setup>
  import { ref } from 'vue'
  import BarChart from '@/components/charts/BarChart.vue'

  const rankingData = ref({
    categories: ['用户A', '用户B', '用户C', '用户D', '用户E'],
    series: [
      {
        name: '发帖数',
        data: [320, 280, 250, 220, 200],
      },
    ],
  })
</script>
```

**堆叠柱状图**

```vue
<template>
  <BarChart :data="stackData" title="内容分类统计" height="400px" :stack="true" />
</template>

<script setup>
  import { ref } from 'vue'
  import BarChart from '@/components/charts/BarChart.vue'

  const stackData = ref({
    categories: ['1月', '2月', '3月', '4月', '5月'],
    series: [
      {
        name: '技术',
        data: [120, 132, 101, 134, 90],
      },
      {
        name: '生活',
        data: [220, 182, 191, 234, 290],
      },
      {
        name: '其他',
        data: [150, 232, 201, 154, 190],
      },
    ],
  })
</script>
```

## 在 Dashboard 中使用

可以将 Dashboard.vue 中的图表代码重构为使用这些组件：

```vue
<template>
  <div class="dashboard">
    <!-- 用户增长趋势 -->
    <el-card>
      <template #header>
        <span>用户增长趋势</span>
      </template>
      <LineChart :data="userGrowthData" height="300px" />
    </el-card>

    <!-- 内容增长趋势 -->
    <el-card>
      <template #header>
        <span>内容增长趋势</span>
      </template>
      <LineChart :data="contentGrowthData" height="300px" />
    </el-card>

    <!-- 活跃用户排行 -->
    <el-card>
      <template #header>
        <span>活跃用户排行</span>
      </template>
      <BarChart :data="activeUsersData" height="300px" :horizontal="true" :show-legend="false" />
    </el-card>
  </div>
</template>

<script setup>
  import { ref, onMounted } from 'vue'
  import LineChart from '@/components/charts/LineChart.vue'
  import BarChart from '@/components/charts/BarChart.vue'
  import statisticsAPI from '@/api/admin/statistics'

  const userGrowthData = ref({ dates: [], series: [] })
  const contentGrowthData = ref({ dates: [], series: [] })
  const activeUsersData = ref({ categories: [], series: [] })

  const loadUserGrowth = async () => {
    const response = await statisticsAPI.getUserGrowth({ days: 30 })
    if (response.code === 200) {
      userGrowthData.value = {
        dates: response.data.dates,
        series: [
          {
            name: '新增用户',
            data: response.data.counts,
          },
        ],
      }
    }
  }

  const loadContentGrowth = async () => {
    const response = await statisticsAPI.getContentGrowth({ days: 30 })
    if (response.code === 200) {
      contentGrowthData.value = {
        dates: response.data.dates,
        series: [
          {
            name: '博客',
            data: response.data.blog_counts,
          },
          {
            name: '问题',
            data: response.data.question_counts,
          },
        ],
      }
    }
  }

  const loadActiveUsers = async () => {
    const response = await statisticsAPI.getActiveUsers({ limit: 10 })
    if (response.code === 200) {
      activeUsersData.value = {
        categories: response.data.map(u => u.username),
        series: [
          {
            name: '发帖数',
            data: response.data.map(u => u.post_count),
          },
        ],
      }
    }
  }

  onMounted(() => {
    loadUserGrowth()
    loadContentGrowth()
    loadActiveUsers()
  })
</script>
```

## 高级用法

### 暴露的方法

两个组件都暴露了以下方法，可以通过 ref 访问：

```vue
<template>
  <LineChart ref="chartRef" :data="data" />
</template>

<script setup>
  import { ref } from 'vue'
  import LineChart from '@/components/charts/LineChart.vue'

  const chartRef = ref(null)

  // 手动触发图表大小调整
  const resizeChart = () => {
    chartRef.value?.resize()
  }

  // 获取 ECharts 实例
  const getChartInstance = () => {
    return chartRef.value?.getInstance()
  }
</script>
```

### 自定义颜色

可以为每个系列指定自定义颜色：

```javascript
const data = {
  dates: ['2024-01-01', '2024-01-02'],
  series: [
    {
      name: '系列1',
      data: [10, 20],
      color: '#ff6b6b', // 自定义红色
    },
    {
      name: '系列2',
      data: [15, 25],
      color: '#4ecdc4', // 自定义青色
    },
  ],
}
```

### 响应式设计

图表组件会自动响应窗口大小变化，无需手动处理。

## 注意事项

1. **数据格式**：确保传入的数据格式正确，dates/categories 和 series 数组长度应匹配
2. **性能**：大数据量时建议使用数据采样或分页
3. **颜色**：默认提供5种颜色循环使用，可通过 color 属性自定义
4. **响应式**：组件会自动处理窗口大小变化，但如果容器大小变化需要手动调用 resize()

## 扩展建议

如需更多图表类型，可以参考这两个组件的实现方式，创建：

- PieChart（饼图）- 用于显示占比数据
- RadarChart（雷达图）- 用于多维度对比
- ScatterChart（散点图）- 用于相关性分析
- HeatmapChart（热力图）- 用于时间分布分析

所有图表组件都应遵循相同的设计模式，保持 API 一致性。
