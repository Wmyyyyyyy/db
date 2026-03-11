<template>
  <el-card class="data-table-card" shadow="never">
    <!-- 表格主体：通过 v-bind="$attrs" 转发所有 el-table 的属性 -->
    <el-table
      v-loading="loading"
      v-bind="$attrs"
      :data="data"
      style="width: 100%"
      stripe
      :header-cell-style="headerCellStyle"
      :cell-style="cellStyle"
    >
      <!-- 转发所有插槽 -->
      <template v-for="(_, name) in $slots" :key="name" #[name]="slotProps">
        <slot :name="name" v-bind="slotProps || {}"></slot>
      </template>
    </el-table>

    <!-- 分页区域 -->
    <div v-if="total > 0" class="pagination-container">
      <el-pagination
        v-model:current-page="internalPage"
        v-model:page-size="internalLimit"
        :total="total"
        :page-sizes="pageSizes"
        :layout="layout"
        @current-change="handlePageChange"
        @size-change="handleSizeChange"
      />
    </div>
  </el-card>
</template>

<script setup>
  /**
   * 通用数据表格组件
   * 封装了 el-table 和 el-pagination，提供统一的样式和分页处理
   */
  import { ref, watch } from 'vue'

  // 表格样式配置
  const headerCellStyle = {
    backgroundColor: 'var(--color-bg-muted)',
    color: 'var(--color-text-primary)',
    fontWeight: 600,
    fontSize: '14px',
  }

  const cellStyle = {
    padding: '10px 0',
    fontSize: '14px',
  }

  // eslint-disable-next-line no-unused-vars
  const props = defineProps({
    data: {
      type: Array,
      required: true,
    },
    loading: {
      type: Boolean,
      default: false,
    },
    total: {
      type: Number,
      default: 0,
    },
    pageSizes: {
      type: Array,
      default: () => [10, 20, 50, 100],
    },
    layout: {
      type: String,
      default: 'total, sizes, prev, pager, next, jumper',
    },
  })

  const page = defineModel('page', { type: Number, default: 1 })
  const limit = defineModel('limit', { type: Number, default: 10 })

  const internalPage = ref(page.value)
  const internalLimit = ref(limit.value)

  watch(
    () => page.value,
    val => {
      internalPage.value = val
    }
  )

  watch(
    () => limit.value,
    val => {
      internalLimit.value = val
    }
  )

  const emit = defineEmits(['change', 'page-change'])

  const handlePageChange = val => {
    page.value = val
    emit('change')
    emit('page-change')
  }

  const handleSizeChange = val => {
    limit.value = val
    page.value = 1
    internalPage.value = 1
    emit('change')
    emit('page-change')
  }
</script>

<style scoped>
  .data-table-card {
    border: none;
    border-radius: 8px;
  }

  :deep(.el-card__body) {
    padding: 0;
  }

  /* 表格样式优化 */
  :deep(.el-table) {
    font-size: 14px;

    .el-table__header th.el-table__cell {
      background-color: var(--color-bg-muted);
      color: var(--color-text-primary);
      font-weight: 600;
      font-size: 14px;
      border-bottom: 1px solid var(--color-border-light);
    }

    .el-table__body td.el-table__cell {
      padding: 10px 0;
      font-size: 14px;
      color: var(--color-text-regular);
      border-bottom: 1px solid var(--color-border-lighter);
    }

    /* 悬停效果 */
    .el-table__body tr:hover > td {
      background-color: var(--color-bg-subtle);
    }

    /* 条纹样式 */
    &.el-table--striped .el-table__body tr.el-table__row--striped td {
      background-color: var(--color-bg-subtle);
    }
  }

  /* 分页区域 */
  .pagination-container {
    margin-top: 16px;
    display: flex;
    justify-content: flex-end;
    padding: 0 0 16px;
  }

  /* 响应式设计 */
  @media (max-width: 767px) {
    .pagination-container {
      justify-content: center;
      padding-bottom: 12px;
    }

    :deep(.el-table) {
      font-size: 13px;
    }
  }
</style>
