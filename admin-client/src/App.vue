<template>
  <div id="app">
    <router-view />
  </div>
</template>

<script setup>
// Admin app component
</script>

<style>
#app {
  font-family:
    -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue",
    Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji",
    "Segoe UI Symbol", "Noto Color Emoji";
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  height: 100vh;
  margin: 0;
}

/* 全局覆盖 Element Plus 输入框样式 - 2025 极简主义设计 */

/* 1. 基础容器样式优化 */
.el-input__wrapper,
.el-textarea__inner {
  background-color: #f8fafc !important; /* 浅灰蓝色背景，减少视觉疲劳 */
  border: 1px solid #e2e8f0 !important; /* 细边框 */
  border-radius: 10px !important; /* 适中的圆角 */
  padding: 8px 12px !important;
  box-shadow: none !important; /* 去除默认投影 */
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
}

/* 2. 鼠标悬停态 - 渐变边框效果 */
.el-input__wrapper:hover {
  background-color: #ffffff !important;
  border-color: #cbd5e1 !important;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03) !important;
}

/* 3. 聚焦态 - 极简呼吸灯效果 */
.el-input__wrapper.is-focus,
.el-textarea__inner:focus {
  background-color: #ffffff !important;
  border-color: #6366f1 !important; /* Indigo 靛蓝色，现代感强 */
  /* 使用极细的扩散阴影模拟呼吸感，而非粗糙的蓝色框 */
  box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.1) !important;
  transform: translateY(-1px); /* 微小的上浮感，增加交互反馈 */
}

/* 4. 输入文字样式 */
.el-input__inner {
  color: #1e293b !important;
  font-size: 14px !important;
  font-weight: 450 !important;
}

/* 5. Placeholder 样式 */
.el-input__inner::placeholder {
  color: #94a3b8 !important;
  font-weight: 400;
}
</style>
