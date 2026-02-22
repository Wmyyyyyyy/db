<template>
  <div class="page-container">
    <!-- 页面头部：包含标题和操作按钮 -->
    <div v-if="title || $slots.actions" class="page-header">
      <div class="title-section">
        <h2 v-if="title" class="page-title">{{ title }}</h2>
        <p v-if="description" class="page-description">{{ description }}</p>
      </div>
      <div class="action-section">
        <slot name="actions"></slot>
      </div>
    </div>

    <!-- 页面主体内容 -->
    <div class="page-content">
      <slot></slot>
    </div>
  </div>
</template>

<script setup>
/**
 * 通用页面容器组件
 * 用于统一管理后台页面的布局、标题和操作区域
 */
defineProps({
  // 页面标题
  title: {
    type: String,
    default: "",
  },
  // 页面描述信息
  description: {
    type: String,
    default: "",
  },
});
</script>

<style scoped>
.page-container {
  padding: 20px;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8px;
}

.page-title {
  margin: 0;
  font-size: 24px;
  font-weight: 600;
  color: #303133;
}

.page-description {
  margin: 4px 0 0;
  font-size: 14px;
  color: #909399;
}

.action-section {
  display: flex;
  gap: 12px;
}

.page-content {
  flex: 1;
}
</style>
