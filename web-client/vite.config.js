// 1. 补充 loadEnv 导入，必须从 vite 中导入
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import { createHtmlPlugin } from 'vite-plugin-html'
import { visualizer } from 'rollup-plugin-visualizer'
import { resolve } from 'path'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // 2. 加载对应环境的变量文件（根目录 + 环境模式）
  // 第三个参数 '' 表示加载所有前缀的环境变量（默认仅加载 VITE_ 前缀）
  const env = loadEnv(mode, process.cwd(), '')
  const isTest = mode === 'test'

  // 3. 所有配置必须放在返回的对象内（修正核心语法错误）
  return {
    // 插件配置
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
            description: '分享知识，连接思想'
          }
        }
      }),
      visualizer({
        open: true,
        filename: 'bundle-analysis.html',
        gzipSize: true
      })
    ],

    // 路径别名配置（生产/开发环境共用）
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
        lodash: 'lodash-es',
        'lodash-es': resolve(__dirname, 'node_modules/lodash-es'),
      },
    },

    // 依赖优化配置 - 解决 lodash 版本冲突问题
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

    // 开发环境专属配置（仅 npm run dev 生效，生产构建时自动忽略）
    server: {
      port: 5173, // 开发环境端口
      open: false, // 启动时是否自动打开浏览器
      cors: true, // 允许跨域
      proxy: {
        // 开发环境 API 代理（避免跨域，生产环境无需代理，直接访问域名）
        '/api': {
          target: 'http://localhost:8000', // 后端开发环境地址
          changeOrigin: true, // 开启跨域模拟
          // 不重写路径，保持 /api/v1/ 完整路径
        },
        // 开发环境媒体文件代理（可选，避免 localhost:8000 跨域）
        '/media': {
          target: 'http://localhost:8000',
          changeOrigin: true,
        },
        // WebSocket 代理配置
        '/ws': {
          target: 'http://localhost:8000', // WebSocket 后端地址
          ws: true, // 启用 WebSocket 代理
          changeOrigin: true,
        },
      },
    },
    
    // 开发环境 sourcemap 配置 - 为解决源代码映射错误暂时禁用
    esbuild: {
      sourcemap: false,
    },

    // 预览服务器配置（npm run preview）
    preview: {
      port: 5173,
      cors: true,
    },

    // 生产环境构建配置（核心！npm run build 生效）
    build: {
      // 1. 为了解决错误，启用 sourcemap 便于调试
      sourcemap: true,

      // 2. 打包输出目录（默认 dist，可自定义）
      outDir: 'dist',

      // 3. 静态资源存放目录（默认 assets，按类型分类）
      assetsDir: 'assets',

      // 4. _chunk 大小警告限制（提高阈值，Element Plus 核心包较大是正常的）
      chunkSizeWarningLimit: 1000,

      // 5. Rollup 打包优化（更细粒度的分包策略）
      rollupOptions: {
        output: {
          // 手动分包策略（更细致的分包，提升缓存效率）
          manualChunks(id) {
            // Vue 核心运行时
            if (id.includes('node_modules/vue/dist/') || id.includes('node_modules\\vue\\dist\\')) {
              return 'vue-runtime'
            }
            // Vue 路由
            if (id.includes('node_modules/vue-router/') || id.includes('node_modules\\vue-router\\')) {
              return 'vue-router'
            }
            // 状态管理
            if (id.includes('node_modules/pinia/') || id.includes('node_modules\\pinia\\')) {
              return 'pinia'
            }
            // Element Plus UI 框架 - 保持整体打包避免初始化顺序问题
            if (id.includes('node_modules/element-plus/') || id.includes('node_modules\\element-plus\\')) {
              return 'element-plus'
            }
            // Element Plus 图标库
            if (id.includes('node_modules/@element-plus/icons-vue/') || id.includes('node_modules\\@element-plus\\icons-vue\\')) {
              return 'element-icons'
            }
            // 富文本编辑器
            if (id.includes('node_modules/vditor/') || id.includes('node_modules\\vditor\\')) {
              return 'vditor'
            }
            // Markdown 解析器
            if (id.includes('node_modules/marked/') || id.includes('node_modules\\marked\\')) {
              return 'marked'
            }
            // HTTP 客户端
            if (id.includes('node_modules/axios/') || id.includes('node_modules\\axios\\')) {
              return 'axios'
            }
            // 日期处理库
            if (id.includes('node_modules/date-fns/') || id.includes('node_modules\\date-fns\\')) {
              return 'date-fns'
            }
            // XSS 防护
            if (id.includes('node_modules/dompurify/') || id.includes('node_modules\\dompurify\\')) {
              return 'dompurify'
            }
            // SEO 管理
            if (id.includes('node_modules/@vueuse/head/') || id.includes('node_modules\\@vueuse\\head\\')) {
              return 'vueuse-head'
            }
            // 其他 node_modules 依赖
            if (id.includes('node_modules/') || id.includes('node_modules\\')) {
              return 'vendor'
            }
          },

          // 打包后的文件名配置（添加 hash 防止浏览器缓存）
          chunkFileNames: 'js/[name]-[hash].js', // 分包文件名
          entryFileNames: 'js/[name]-[hash].js', // 入口文件名
          assetFileNames: assetInfo => {
            // 静态资源按类型分类存放（更清晰的目录结构）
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

      // 6. 启用 CSS 代码分割（单独打包 CSS 文件，不内嵌到 JS 中）
      cssCodeSplit: true,

      // 7. 生产环境压缩（使用 esbuild 代替 terser 以避免函数名压缩问题）
      minify: 'esbuild',
          
      // 添加esbuild配置来避免_defineProperty问题
      esbuild: {
        // 保留函数名，避免压缩导致的问题
        keepNames: true,
        // 禁用某些可能导致问题的转换
        target: 'es2020',
      },

      // 8. 启用 brotli 压缩（比 gzip 更好）
      brotliSize: true,

      // 9. 预加载关键资源
      modulePreload: {
        polyfill: true,
      },

      // 10. 优化静态资源内联策略
      assetsInlineLimit: 2048, // 降低阈值，减少内联资源大小
    },

    // 10. CSS 预处理器配置（生产/开发环境共用）
    css: {
      // 禁用内联CSS以避免构建错误
      modules: {
        localsConvention: 'camelCase',
      },
      preprocessorOptions: {
        scss: {
          // 使用现代 Sass API，避免 legacy-js-api 警告
          api: 'modern-compiler',
          // 可选：全局注入 SCSS 变量（无需在每个组件中导入）
          // additionalData: `@use "@/styles/variables.scss" as *;`
        },
      },
    },

    // 11. 生产环境基础路径（关键！若站点部署在根目录，设为 '/'；若部署在子目录，设为 '/subdir/'）
    base: '/',

    // 12. 构建报告
    reportCompressedSize: true,

    // 13. 启用模块预加载
    modulePreload: {
      polyfill: true,
    },
  }
})
