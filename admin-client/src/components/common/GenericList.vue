<template>
  <PageContainer :title="title">
    <template v-if="$slots.actions" #actions>
      <slot name="actions"></slot>
    </template>

    <!-- 搜索筛选区域 -->
    <SearchFilter
      v-if="showSearch && hasSearchSlots"
      v-model="filter"
      @search="handleSearch"
      @reset="handleReset"
    >
      <slot name="search"></slot>
    </SearchFilter>

    <!-- 数据表格 -->
    <DataTable
      v-model:page="pagination.page"
      v-model:limit="pagination.page_size"
      :data="data"
      :loading="loading"
      :total="pagination.total"
      @change="handlePageChange"
    >
      <!-- 允许父组件自定义表格列 -->
      <slot name="columns"></slot>
    </DataTable>

    <!-- 空状态 -->
    <template v-if="!loading && data.length === 0">
      <slot name="empty">
        <el-empty :description="emptyText" />
      </slot>
    </template>
  </PageContainer>
</template>

<script setup>
  import { computed, useSlots } from 'vue'
  import PageContainer from '@/components/common/PageContainer.vue'
  import SearchFilter from '@/components/common/SearchFilter.vue'
  import DataTable from '@/components/common/DataTable.vue'

  /**
   * GenericList 通用列表组件
   * 用于快速构建标准的列表页面
   *
   * @typedef {Object} Props
   * @property {string} title - 页面标题
   * @property {boolean} [showSearch=true] - 是否显示搜索区域
   * @property {string} [emptyText="暂无数据"] - 空状态提示文本
   */

  // eslint-disable-next-line no-unused-vars
  const props = defineProps({
    /** 页面标题 */
    title: {
      type: String,
      required: true,
    },
    /** 是否显示搜索区域 */
    showSearch: {
      type: Boolean,
      default: true,
    },
    /** 空状态提示文本 */
    emptyText: {
      type: String,
      default: '暂无数据',
    },
  })

  /**
   * 定义组件事件
   * @event search 搜索事件
   * @event reset 重置事件
   * @event page-change 分页变化事件
   */
  const emit = defineEmits(['search', 'reset', 'page-change'])

  const slots = useSlots()

  // 检查是否有搜索插槽内容
  const hasSearchSlots = computed(() => {
    return !!slots.search
  })

  // 从父组件获取状态和方法（通过 provide/inject 或 props）
  const loading = defineModel('loading', { type: Boolean, default: false })
  const data = defineModel('data', { type: Array, default: () => [] })
  const pagination = defineModel('pagination', {
    type: Object,
    default: () => ({ page: 1, page_size: 20, total: 0 }),
  })
  const filter = defineModel('filter', { type: Object, default: () => ({}) })

  /**
   * 处理搜索
   */
  const handleSearch = () => {
    emit('search')
  }

  /**
   * 处理重置
   */
  const handleReset = () => {
    emit('reset')
  }

  /**
   * 处理分页变化
   */
  const handlePageChange = newPagination => {
    emit('page-change', newPagination)
  }
</script>

<style scoped>
  /* 空状态样式 */
  :deep(.el-empty) {
    padding: 40px 0;
  }
</style>
