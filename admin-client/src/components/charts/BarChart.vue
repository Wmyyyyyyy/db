<template>
  <div ref="chartRef" :style="{ width: width, height: height }"></div>
</template>

<script setup>
  import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'

  let echarts = null

  const loadECharts = async () => {
    if (!echarts) {
      const module = await import('echarts')
      echarts = module.default || module
    }
    return echarts
  }

  /**
   * BarChart - 柱状图组件
   * 用于显示统计对比数据
   *
   * Props:
   * - data: 图表数据 { categories: string[], series: Array<{ name: string, data: number[], color?: string }> }
   * - title: 图表标题
   * - width: 图表宽度
   * - height: 图表高度
   * - horizontal: 是否横向显示
   * - showLegend: 是否显示图例
   * - stack: 是否堆叠显示
   */

  const props = defineProps({
    data: {
      type: Object,
      required: true,
      default: () => ({ categories: [], series: [] }),
    },
    title: {
      type: String,
      default: '',
    },
    width: {
      type: String,
      default: '100%',
    },
    height: {
      type: String,
      default: '300px',
    },
    horizontal: {
      type: Boolean,
      default: false,
    },
    showLegend: {
      type: Boolean,
      default: true,
    },
    stack: {
      type: Boolean,
      default: false,
    },
  })

  const chartRef = ref(null)
  let chartInstance = null

  /**
   * 初始化图表
   */
  const initChart = async () => {
    if (!chartRef.value) {
      return
    }

    await loadECharts()

    if (chartInstance) {
      chartInstance.dispose()
    }

    chartInstance = echarts.init(chartRef.value)
    updateChart()
  }

  /**
   * 更新图表数据
   */
  /* eslint-disable max-lines-per-function */
  const updateChart = () => {
    if (!chartInstance || !props.data) {
      return
    }

    const { categories = [], series = [] } = props.data

    const seriesData = series.map((item, index) => {
      const defaultColors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']
      const color = item.color || defaultColors[index % defaultColors.length]

      const seriesConfig = {
        name: item.name,
        type: 'bar',
        data: item.data || [],
        itemStyle: {
          color: color,
          borderRadius: props.horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0],
        },
        emphasis: {
          focus: 'series',
          itemStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(0, 0, 0, 0.2)',
          },
        },
        barMaxWidth: 40,
      }

      if (props.stack) {
        seriesConfig.stack = 'total'
      }

      return seriesConfig
    })

    const legendData = series.map(item => item.name)

    const xAxisConfig = props.horizontal
      ? {
          type: 'value',
          axisLine: {
            show: false,
          },
          axisTick: {
            show: false,
          },
          axisLabel: {
            color: '#64748b',
            fontSize: 12,
          },
          splitLine: {
            lineStyle: {
              color: '#f1f5f9',
              type: 'dashed',
            },
          },
        }
      : {
          type: 'category',
          data: categories,
          axisLine: {
            lineStyle: {
              color: '#e2e8f0',
            },
          },
          axisLabel: {
            color: '#64748b',
            fontSize: 12,
            interval: 0,
            rotate: categories.length > 10 ? 45 : 0,
          },
        }

    const yAxisConfig = props.horizontal
      ? {
          type: 'category',
          data: categories,
          axisLine: {
            lineStyle: {
              color: '#e2e8f0',
            },
          },
          axisLabel: {
            color: '#64748b',
            fontSize: 12,
          },
        }
      : {
          type: 'value',
          axisLine: {
            show: false,
          },
          axisTick: {
            show: false,
          },
          axisLabel: {
            color: '#64748b',
            fontSize: 12,
          },
          splitLine: {
            lineStyle: {
              color: '#f1f5f9',
              type: 'dashed',
            },
          },
        }

    const option = {
      title: props.title
        ? {
            text: props.title,
            left: 'center',
            textStyle: {
              fontSize: 16,
              fontWeight: 500,
              color: '#1e293b',
            },
          }
        : undefined,
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderColor: '#e2e8f0',
        borderWidth: 1,
        textStyle: {
          color: '#1e293b',
        },
        axisPointer: {
          type: 'shadow',
          shadowStyle: {
            color: 'rgba(0, 0, 0, 0.05)',
          },
        },
      },
      legend:
        props.showLegend && legendData.length > 0
          ? {
              data: legendData,
              bottom: 10,
              textStyle: {
                color: '#64748b',
              },
            }
          : undefined,
      grid: {
        left: '3%',
        right: '4%',
        bottom: props.showLegend ? '15%' : '10%',
        top: props.title ? '15%' : '10%',
        containLabel: true,
      },
      xAxis: xAxisConfig,
      yAxis: yAxisConfig,
      series: seriesData,
    }

    chartInstance.setOption(option, true)
  }
  /* eslint-enable max-lines-per-function */

  /**
   * 处理窗口大小变化
   */
  const handleResize = () => {
    chartInstance?.resize()
  }

  watch(
    () => props.data,
    () => {
      nextTick(() => {
        updateChart()
      })
    },
    { deep: true }
  )

  onMounted(() => {
    nextTick(() => {
      initChart()
    })
    window.addEventListener('resize', handleResize)
  })

  onUnmounted(() => {
    if (chartInstance) {
      chartInstance.dispose()
      chartInstance = null
    }
    window.removeEventListener('resize', handleResize)
  })

  defineExpose({
    resize: handleResize,
    getInstance: () => chartInstance,
  })
</script>

<style scoped></style>
