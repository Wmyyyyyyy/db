<template>
  <el-card class="data-table-card" shadow="never">
    <!-- 表格主体：通过 v-bind="$attrs" 转发所有 el-table 的属性 -->
    <el-table
      v-bind="$attrs"
      :data="data"
      v-loading="loading"
      style="width: 100%"
      stripe
    >
      <!-- 转发所有插槽 -->
      <template v-for="(_, name) in $slots" :key="name" #[name]="slotProps">
        <slot :name="name" v-bind="slotProps || {}"></slot>
      </template>
    </el-table>

    <!-- 分页区域 -->
    <div v-if="total > 0" class="pagination-container">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="pageSizes"
        :layout="layout"
        @current-change="emit('change')"
        @size-change="emit('change')"
      />
    </div>
  </el-card>
</template>

<script setup>
/**
 * 通用数据表格组件
 * 封装了 el-table 和 el-pagination，提供统一的样式和分页处理
 */
const props = defineProps({
  // 表格数据
  data: {
    type: Array,
    required: true
  },
  // 加载状态
  loading: {
    type: Boolean,
    default: false
  },
  // 总条数
  total: {
    type: Number,
    default: 0
  },
  // 每页可选条数
  pageSizes: {
    type: Array,
    default: () => [10, 20, 50, 100]
  },
  // 分页布局
  layout: {
    type: String,
    default: 'total, sizes, prev, pager, next, jumper'
  }
})

// 使用 defineModel 实现双向绑定
const currentPage = defineModel('currentPage', { type: Number, default: 1 })
const pageSize = defineModel('pageSize', { type: Number, default: 10 })

const emit = defineEmits(['change'])
</script>

<style scoped>
.data-table-card {
  border: none;
}

:deep(.el-card__body) {
  padding: 0;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
  padding: 0 0 20px;
}
</style>
