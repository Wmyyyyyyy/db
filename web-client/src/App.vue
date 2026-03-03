<template>
  <div id="app">
    <ErrorHandler @error="handleGlobalError">
      <Header />
      <main id="main-content"
class="outline-none pb-20 lg:pb-0"
tabindex="-1"
role="main">
        <router-view />
      </main>
      <Footer />
      <BottomNav />
    </ErrorHandler>
  </div>
</template>

<script setup>
import Header from '@/components/common/Header.vue'
import Footer from '@/components/common/Footer.vue'
import BottomNav from '@/components/common/BottomNav.vue'
import ErrorHandler from '@/components/common/ErrorHandler.vue'

let isHandlingGlobalError = false
function handleGlobalError({ error }) {
  if (isHandlingGlobalError) return
  isHandlingGlobalError = true
  console.error('Global error caught:', error)
  setTimeout(() => {
    isHandlingGlobalError = false
  }, 0)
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

  /* 全局滚动条样�?*/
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
