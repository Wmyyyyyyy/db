<template>
  <div id="app">
    <ErrorHandler @error="handleGlobalError">
      <Header />
      <main id="main-content"
class="outline-none"
tabindex="-1"
role="main">
        <router-view />
      </main>
      <Footer />
    </ErrorHandler>
  </div>
</template>

<script setup>
import { ElMessage } from 'element-plus'
import Header from '@/components/common/Header.vue'
import Footer from '@/components/common/Footer.vue'
import ErrorHandler from '@/components/common/ErrorHandler.vue'

// 全局错误处理
function handleGlobalError({ error, component: _component, info: _info }) {
  console.error('Global error caught:', error)
  ElMessage.error('应用出现错误，请刷新页面重试')
}
</script>

<style>
  #app {
    font-family:
      'Noto Sans TC',
      -apple-system,
      BlinkMacSystemFont,
      'Segoe UI',
      Roboto,
      'Helvetica Neue',
      Arial,
      sans-serif,
      'Apple Color Emoji',
      'Segoe UI Emoji',
      'Segoe UI Symbol',
      'Noto Color Emoji';
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    min-height: 100vh;
    background-color: var(--color-background);
  }

  /* 全局字体设置 */
  .font-serif {
    font-family: 'Noto Serif TC', Georgia, serif;
  }

  /* 全局滚动条样式 */
  ::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  ::-webkit-scrollbar-track {
    background: #f1f5f9;
  }

  ::-webkit-scrollbar-thumb {
    background: #cbd5e1;
    border-radius: 4px;
  }

  ::-webkit-scrollbar-thumb:hover {
    background: #94a3b8;
  }
</style>
