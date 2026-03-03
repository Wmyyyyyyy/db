import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { createHtmlPlugin } from 'vite-plugin-html'
import { visualizer } from 'rollup-plugin-visualizer'
import { resolve } from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    createHtmlPlugin({
      minify: true,
      inject: {
        data: {
          title: '后台管理系统 - 静心启慧',
          description: '管理社区博客平台的后台管理系统'
        }
      }
    }),
    visualizer({
      open: true,
      filename: 'bundle-analysis.html',
      gzipSize: true
    })
  ],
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
      '/media': {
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
        manualChunks: {
          'vue-vendor': ['vue', 'vue-router', 'pinia'],
          'element-plus': ['element-plus', '@element-plus/icons-vue'],
          'utility': ['axios'],
          'charts': ['echarts']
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
      'echarts'
    ],
  },
})
