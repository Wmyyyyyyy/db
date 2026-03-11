/**
 * Vite 配置文件
 *
 * 包含以下优化：
 * - Element Plus 按需引入（使用 unplugin-vue-components）
 * - 代码分割优化
 * - 构建产物优化
 * - 开发服务器配置
 */

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { createHtmlPlugin } from 'vite-plugin-html'
import { visualizer } from 'rollup-plugin-visualizer'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import { resolve } from 'path'

const CHUNK_MAPPINGS = [
  { patterns: ['node_modules/echarts/', 'node_modules\\echarts\\'], name: 'echarts-core' },
  { patterns: ['node_modules/zrender/', 'node_modules\\zrender\\'], name: 'zrender' },
  { patterns: ['node_modules/vue/', 'node_modules\\vue\\'], name: 'vue' },
  { patterns: ['node_modules/vue-router/', 'node_modules\\vue-router\\'], name: 'vue-router' },
  { patterns: ['node_modules/pinia/', 'node_modules\\pinia\\'], name: 'pinia' },
  { patterns: ['node_modules/axios/', 'node_modules\\axios\\'], name: 'axios' },
  {
    patterns: ['node_modules/@element-plus/', 'node_modules\\@element-plus\\'],
    name: 'element-plus',
  },
  {
    patterns: ['node_modules/element-plus/', 'node_modules\\element-plus\\'],
    name: 'element-plus',
  },
  { patterns: ['node_modules/dayjs/', 'node_modules\\dayjs\\'], name: 'dayjs' },
  { patterns: ['node_modules/lodash/', 'node_modules\\lodash\\'], name: 'lodash' },
  { patterns: ['node_modules/', 'node_modules\\'], name: 'vendor' },
]

function getChunkName(id) {
  for (const { patterns, name } of CHUNK_MAPPINGS) {
    if (patterns.some(p => id.includes(p))) {
      return name
    }
  }
  return undefined
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue(),

    /**
     * Element Plus 按需引入插件
     * 自动导入组件和样式，减少包体积
     */
    Components({
      resolvers: [
        /**
         * Element Plus 解析器
         * @property {string} importStyle - 自动导入样式 ('css' | 'sass')
         * @property {boolean} resolveIcons - 是否解析图标（设为 false 手动按需引入）
         */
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
          description: '管理社区博客平台的后台管理系统',
        },
      },
    }),
    visualizer({
      open: false,
      filename: 'bundle-analysis.html',
      gzipSize: true,
    }),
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
    // 设置 chunk 大小警告限制为 1500 kB
    chunkSizeWarningLimit: 1500,

    // 生产环境代码压缩（使用 esbuild 更快）
    minify: 'esbuild',
    // 如果需要移除 console，使用 esbuild 的 drop 选项
    esbuild: {
      drop: ['console', 'debugger'],
    },

    rollupOptions: {
      output: {
        // 手动分包策略 - 更细粒度分割
        manualChunks(id) {
          return getChunkName(id)
        },

        // 为每个 chunk 生成独立的文件名
        chunkFileNames: 'js/[name]-[hash].js',
        entryFileNames: 'js/[name]-[hash].js',
        assetFileNames: assetInfo => {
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
      // Element Plus 现在按需引入，不需要预构建完整包
      '@element-plus/icons-vue',
      'echarts',
    ],
  },
})
