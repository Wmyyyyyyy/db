<template>
  <el-card class="search-filter-card" shadow="never">
    <el-form
      :inline="true"
      :model="modelValue"
      class="search-form"
      @keyup.enter="emit('search')"
    >
      <!-- 表单项插槽 -->
      <slot></slot>

      <!-- 操作按钮区域 -->
      <el-form-item class="search-actions">
        <el-button type="primary" :icon="Search" @click="emit('search')"
          >查询</el-button
        >
        <el-button :icon="Refresh" @click="emit('reset')">重置</el-button>
        <slot name="extra-actions"></slot>
      </el-form-item>
    </el-form>
  </el-card>
</template>

<script setup>
import { Search, Refresh } from "@element-plus/icons-vue";

/**
 * 通用搜索过滤栏组件
 * 提供统一的搜索表单布局和操作按钮
 */
defineProps({
  // 表单数据模型
  modelValue: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(["search", "reset", "update:modelValue"]);
</script>

<style scoped>
.search-filter-card {
  margin-bottom: 20px;
  background-color: #f5f7fa;
  border: none;
  overflow: visible;
}

:deep(.el-card__body) {
  padding: 18px 20px;
  overflow: visible;
}

.search-form {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: flex-start;
}

:deep(.el-form-item) {
  margin-bottom: 0;
  margin-right: 0;
}

:deep(.el-select) {
  min-width: 120px;
}

:deep(.el-select .el-select__wrapper) {
  min-width: 120px;
}

.search-actions {
  margin-left: auto;
}
</style>
