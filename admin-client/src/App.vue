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
    font-family: var(--font-family-base);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    min-height: 100vh;
  }

  .el-input__wrapper,
  .el-textarea__inner {
    background-color: var(--color-bg-muted) !important;
    border: 1px solid var(--color-border) !important;
    border-radius: var(--radius-md) !important;
    padding: 8px 12px !important;
    box-shadow: none !important;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
  }

  .el-input__wrapper:hover {
    background-color: var(--color-bg-surface) !important;
    border-color: var(--color-border-strong) !important;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03) !important;
  }

  .el-input__wrapper.is-focus,
  .el-textarea__inner:focus {
    background-color: var(--color-bg-surface) !important;
    border-color: var(--color-primary) !important;
    box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.12) !important;
    transform: translateY(-1px);
  }

  .el-input__inner {
    color: var(--color-text-primary) !important;
    font-size: 14px !important;
    font-weight: 450 !important;
  }

  .el-input__inner::placeholder {
    color: var(--color-text-muted) !important;
    font-weight: 400;
  }
</style>
