import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import { createHtmlPlugin } from 'vite-plugin-html'
import { visualizer } from 'rollup-plugin-visualizer'
import { resolve } from 'path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const isTest = mode === 'test'

  return {
    plugins: [
      vue(),
      ...(isTest
        ? []
        : [
            AutoImport({
              imports: ['vue', 'vue-router', 'pinia'],
              resolvers: [ElementPlusResolver()],
              dts: false,
            }),
            Components({
              resolvers: [ElementPlusResolver({ importStyle: 'css' })],
              dts: false,
            }),
          ]),
      createHtmlPlugin({
        minify: true,
        inject: {
          data: {
            title: '静心启慧 - 社区博客平台',
            description: '分享知识，连接思想',
          },
        },
      }),
      visualizer({
        open: false,
        filename: 'bundle-analysis.html',
        gzipSize: true,
      }),
    ],

    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
        lodash: 'lodash-es',
        'lodash-es': resolve(__dirname, 'node_modules/lodash-es'),
      },
    },

    optimizeDeps: {
      include: [
        'vue',
        'vue-router',
        'pinia',
        'axios',
        'element-plus',
        '@element-plus/icons-vue',
        'marked',
        'date-fns',
        'dompurify',
        '@vueuse/head',
        'lodash-es',
      ],
    },

    test: {
      globals: true,
      environment: 'happy-dom',
      setupFiles: ['./tests/setup.js'],
      coverage: {
        provider: 'v8',
        reporter: ['text', 'html', 'json', 'lcov'],
        exclude: [
          'node_modules/',
          'tests/',
          '**/*.test.js',
          '**/*.spec.js',
          '**/dist/',
          'src/main.js',
        ],
        all: true,
      },
    },

    server: {
      port: 5173,
      open: false,
      cors: true,
      proxy: {
        '/api': {
          target: 'http://localhost:8000',
          changeOrigin: true,
        },
        '/media': {
          target: 'http://localhost:8000',
          changeOrigin: true,
        },
        '/ws': {
          target: 'http://localhost:8000',
          ws: true,
          changeOrigin: true,
        },
      },
    },

    esbuild: {
      sourcemap: false,
    },

    preview: {
      port: 5173,
      cors: true,
    },

    build: {
      sourcemap: false,
      outDir: 'dist',
      assetsDir: 'assets',
      chunkSizeWarningLimit: 1500,

      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/vue/dist/') || id.includes('node_modules\\vue\\dist\\')) {
              return 'vue-runtime'
            }
            if (
              id.includes('node_modules/@vue/reactivity/') ||
              id.includes('node_modules\\@vue\\reactivity\\')
            ) {
              return 'vue-reactivity'
            }
            if (
              id.includes('node_modules/@vue/shared/') ||
              id.includes('node_modules\\@vue\\shared\\')
            ) {
              return 'vue-shared'
            }
            if (
              id.includes('node_modules/vue-router/') ||
              id.includes('node_modules\\vue-router\\')
            ) {
              return 'vue-router'
            }
            if (id.includes('node_modules/pinia/') || id.includes('node_modules\\pinia\\')) {
              return 'pinia'
            }
            if (
              id.includes('node_modules/element-plus/') ||
              id.includes('node_modules\\element-plus\\')
            ) {
              return 'element-plus'
            }
            if (
              id.includes('node_modules/@element-plus/icons-vue/') ||
              id.includes('node_modules\\@element-plus\\icons-vue\\')
            ) {
              return 'element-icons'
            }
            if (id.includes('node_modules/vditor/') || id.includes('node_modules\\vditor\\')) {
              return 'vditor'
            }
            if (id.includes('node_modules/marked/') || id.includes('node_modules\\marked\\')) {
              return 'marked'
            }
            if (id.includes('node_modules/axios/') || id.includes('node_modules\\axios\\')) {
              return 'axios'
            }
            if (id.includes('node_modules/date-fns/') || id.includes('node_modules\\date-fns\\')) {
              return 'date-fns'
            }
            if (
              id.includes('node_modules/dompurify/') ||
              id.includes('node_modules\\dompurify\\')
            ) {
              return 'dompurify'
            }
            if (id.includes('node_modules/@vueuse/') || id.includes('node_modules\\@vueuse\\')) {
              return 'vueuse'
            }
            if (
              id.includes('node_modules/lodash-es/') ||
              id.includes('node_modules\\lodash-es\\')
            ) {
              return 'lodash-es'
            }
            if (id.includes('node_modules/echarts/') || id.includes('node_modules\\echarts\\')) {
              return 'echarts'
            }
            if (id.includes('node_modules/zrender/') || id.includes('node_modules\\zrender\\')) {
              return 'zrender'
            }
            if (id.includes('node_modules/@vue/') || id.includes('node_modules\\@vue\\')) {
              return 'vue-vendor'
            }
            if (id.includes('node_modules/')) {
              const match = id.match(/node_modules\/([^/]+)/)
              if (match) {
                return `vendor-${match[1]}`
              }
              const matchWin = id.match(/node_modules\\([^\\]+)/)
              if (matchWin) {
                return `vendor-${matchWin[1]}`
              }
              return 'vendor'
            }
          },

          chunkFileNames: 'js/[name]-[hash].js',
          entryFileNames: 'js/[name]-[hash].js',
          assetFileNames: assetInfo => {
            const info = assetInfo.name.split('.')
            const extType = info[info.length - 1]

            if (/\.(png|jpe?g|gif|svg|webp|ico)$/i.test(assetInfo.name)) {
              return 'images/[name]-[hash][extname]'
            } else if (/\.(woff2?|eot|ttf|otf)$/i.test(assetInfo.name)) {
              return 'fonts/[name]-[hash][extname]'
            } else if (/\.css$/i.test(assetInfo.name)) {
              return 'css/[name]-[hash][extname]'
            }

            return 'assets/[name]-[hash][extname]'
          },
        },
      },

      cssCodeSplit: true,
      minify: 'esbuild',

      esbuild: {
        keepNames: true,
        target: 'es2020',
      },

      brotliSize: true,

      modulePreload: {
        polyfill: true,
      },

      assetsInlineLimit: 2048,
    },

    css: {
      modules: {
        localsConvention: 'camelCase',
      },
      preprocessorOptions: {
        scss: {
          api: 'modern-compiler',
        },
      },
    },

    base: '/',
    reportCompressedSize: true,

    modulePreload: {
      polyfill: true,
    },
  }
})
