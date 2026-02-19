import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  base: '/admin-panel/',
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5174,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  // 生产环境构建配置
  build: {
    sourcemap: false, // 生产环境禁用 source map
    // 设置 chunk 大小警告限制为 1000 kB
    chunkSizeWarningLimit: 1000,
    
    // 生产环境代码压缩（使用 esbuild 更快）
    minify: 'esbuild',
    // 如果需要移除 console，使用 esbuild 的 drop 选项
    esbuild: {
      drop: ['console', 'debugger'],
    },
    
    rollupOptions: {
      output: {
        // 手动分包策略
        manualChunks: (id) => {
          // Vue 核心库
          if (id.includes('node_modules/vue') || 
              id.includes('node_modules/vue-router') || 
              id.includes('node_modules/pinia')) {
            return 'vue-vendor'
          }
          
          // Element Plus 核心
          if (id.includes('node_modules/element-plus')) {
            // Element Plus 图标单独分包
            if (id.includes('@element-plus/icons-vue')) {
              return 'element-icons'
            }
            // Element Plus 主题
            if (id.includes('element-plus/theme')) {
              return 'element-theme'
            }
            // Element Plus 核心组件
            return 'element-plus'
          }
          
          // Axios 工具库
          if (id.includes('node_modules/axios')) {
            return 'axios'
          }
          
          // ECharts（如果使用）
          if (id.includes('node_modules/echarts')) {
            return 'echarts'
          }
          
          // 其他第三方库
          if (id.includes('node_modules')) {
            return 'vendor'
          }
        },
        
        // 为每个 chunk 生成独立的文件名
        chunkFileNames: 'js/[name]-[hash].js',
        entryFileNames: 'js/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          // 根据文件类型分类存放
          const info = assetInfo.name.split('.')
          let extType = info[info.length - 1]
          
          if (/(png|jpe?g|gif|svg|webp|ico)$/i.test(assetInfo.name)) {
            return 'images/[name]-[hash][extname]'
          } else if (/(woff2?|eot|ttf|otf)$/i.test(assetInfo.name)) {
            return 'fonts/[name]-[hash][extname]'
          } else if (/\.css$/i.test(assetInfo.name)) {
            return 'css/[name]-[hash][extname]'
          }
          
          return 'assets/[name]-[hash][extname]'
        },
      },
    },
    
    // 启用 CSS 代码分割
    cssCodeSplit: true,
  },

  // 优化依赖预构建
  optimizeDeps: {
    include: [
      'vue',
      'vue-router',
      'pinia',
      'axios',
      'element-plus',
      '@element-plus/icons-vue',
    ],
  },
})
