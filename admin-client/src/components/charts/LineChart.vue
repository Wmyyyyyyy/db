<template>
  <div ref="chartRef" :style="{ width: width, height: height }"></div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick } from "vue";
import * as echarts from "echarts";

/**
 * LineChart - 折线图组件
 * 用于显示增长趋势数据
 *
 * Props:
 * - data: 图表数据 { dates: string[], series: Array<{ name: string, data: number[], color?: string }> }
 * - title: 图表标题
 * - width: 图表宽度
 * - height: 图表高度
 * - smooth: 是否平滑曲线
 * - showArea: 是否显示面积
 * - showLegend: 是否显示图例
 */

const props = defineProps({
  data: {
    type: Object,
    required: true,
    default: () => ({ dates: [], series: [] }),
  },
  title: {
    type: String,
    default: "",
  },
  width: {
    type: String,
    default: "100%",
  },
  height: {
    type: String,
    default: "300px",
  },
  smooth: {
    type: Boolean,
    default: true,
  },
  showArea: {
    type: Boolean,
    default: true,
  },
  showLegend: {
    type: Boolean,
    default: true,
  },
});

const chartRef = ref(null);
let chartInstance = null;

/**
 * 初始化图表
 */
const initChart = () => {
  if (!chartRef.value) return;

  // 销毁已存在的实例
  if (chartInstance) {
    chartInstance.dispose();
  }

  chartInstance = echarts.init(chartRef.value);
  updateChart();
};

/**
 * 更新图表数据
 */
const updateChart = () => {
  if (!chartInstance || !props.data) return;

  const { dates = [], series = [] } = props.data;

  // 构建系列数据
  const seriesData = series.map((item, index) => {
    const defaultColors = [
      "#3b82f6",
      "#10b981",
      "#f59e0b",
      "#ef4444",
      "#8b5cf6",
    ];
    const color = item.color || defaultColors[index % defaultColors.length];

    const seriesConfig = {
      name: item.name,
      type: "line",
      data: item.data || [],
      smooth: props.smooth,
      itemStyle: {
        color: color,
      },
      lineStyle: {
        width: 2,
      },
      emphasis: {
        focus: "series",
      },
    };

    // 添加面积样式
    if (props.showArea) {
      seriesConfig.areaStyle = {
        color: {
          type: "linear",
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: `${color}4D` }, // 30% opacity
            { offset: 1, color: `${color}0D` }, // 5% opacity
          ],
        },
      };
    }

    return seriesConfig;
  });

  // 构建图例数据
  const legendData = series.map((item) => item.name);

  const option = {
    title: props.title
      ? {
          text: props.title,
          left: "center",
          textStyle: {
            fontSize: 16,
            fontWeight: 500,
            color: "#1e293b",
          },
        }
      : undefined,
    tooltip: {
      trigger: "axis",
      backgroundColor: "rgba(255, 255, 255, 0.95)",
      borderColor: "#e2e8f0",
      borderWidth: 1,
      textStyle: {
        color: "#1e293b",
      },
      axisPointer: {
        type: "cross",
        label: {
          backgroundColor: "#64748b",
        },
      },
    },
    legend:
      props.showLegend && legendData.length > 0
        ? {
            data: legendData,
            bottom: 10,
            textStyle: {
              color: "#64748b",
            },
          }
        : undefined,
    grid: {
      left: "3%",
      right: "4%",
      bottom: props.showLegend ? "15%" : "10%",
      top: props.title ? "15%" : "10%",
      containLabel: true,
    },
    xAxis: {
      type: "category",
      data: dates,
      boundaryGap: false,
      axisLine: {
        lineStyle: {
          color: "#e2e8f0",
        },
      },
      axisLabel: {
        color: "#64748b",
        fontSize: 12,
      },
    },
    yAxis: {
      type: "value",
      axisLine: {
        show: false,
      },
      axisTick: {
        show: false,
      },
      axisLabel: {
        color: "#64748b",
        fontSize: 12,
      },
      splitLine: {
        lineStyle: {
          color: "#f1f5f9",
          type: "dashed",
        },
      },
    },
    series: seriesData,
  };

  chartInstance.setOption(option, true);
};

/**
 * 处理窗口大小变化
 */
const handleResize = () => {
  chartInstance?.resize();
};

// 监听数据变化
watch(
  () => props.data,
  () => {
    nextTick(() => {
      updateChart();
    });
  },
  { deep: true },
);

// 生命周期
onMounted(() => {
  nextTick(() => {
    initChart();
  });
  window.addEventListener("resize", handleResize);
});

onUnmounted(() => {
  if (chartInstance) {
    chartInstance.dispose();
    chartInstance = null;
  }
  window.removeEventListener("resize", handleResize);
});

// 暴露方法供父组件调用
defineExpose({
  resize: handleResize,
  getInstance: () => chartInstance,
});
</script>

<style scoped>
/* 图表容器样式由父组件通过 width 和 height props 控制 */
</style>
