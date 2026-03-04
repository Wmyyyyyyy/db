/**
 * Vite 配置文件 - Element Plus 按需引入优化版本
 * 
 * 使用说明：
 * 1. 安装依赖：npm install -D unplugin-vue-components
 * 2. 备份当前 vite.config.js
 * 3. 使用此文件替换 vite.config.js
 * 4. 修改 main.js 移除 Element Plus 完整引入
 * 5. 测试并验证
 */

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { createHtmlPlugin } from 'vite-plugin-html'
import { visualizer } from 'rollup-plugin-visualizer'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import { resolve } from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    
    // Element Plus 按需引入插件
    Components({
      resolvers: [
        // 自动导入 Element Plus 组件
        ElementPlusResolver({
          importStyle: 'css', // 自动导入样式
          resolveIcons: false, // 图标手动按需引入，减少包体积
        }),
      ],
      dts: false, // 不使用 TypeScript 类型声明
      globalComponentsDeclaration: true, // 全局注册组件
      dirs: ['src/components'], // 自定义组件目录
    }),
    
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
    
    // 移除 console 和 debugger
    esbuild: {
      drop: ['console', 'debugger'],
    },

    rollupOptions: {
      output: {
        // 手动分包策略
        manualChunks: {
          'vue-vendor': ['vue', 'vue-router', 'pinia'],
          'element-plus': ['element-plus'],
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
      // 注意：Element Plus 现在按需引入，不需要预构建
      // 'element-plus', // 移除此行
      '@element-plus/icons-vue',
      'echarts'
    ],
    
    // 排除的依赖
    exclude: [
      // 如果有需要排除的依赖
    ]
  },
  
  // CSS 相关配置
  css: {
    // CSS 预处理器
    preprocessorOptions: {
      // 如果需要自定义 Element Plus 主题
      // scss: {
      //   additionalData: `@use "@/styles/element-variables.scss" as *;`,
      // },
    },
  },
  
  // 开发环境配置
  optimizeDeps: {
    // 开发环境优化
  },
})
