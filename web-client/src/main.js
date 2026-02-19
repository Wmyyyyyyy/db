import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createHead } from '@vueuse/head'
import ElementPlus from 'element-plus'

// 引入Tailwind CSS
import './assets/styles/tailwind.css'

// 引入主题样式（必须在 Element Plus 之前）
import './styles/theme.css'

// 引入 Element Plus 样式
import 'element-plus/dist/index.css'

// 引入 Element Plus 主题覆盖（必须在 Element Plus 样式之后）
import './styles/element-overrides.css'

// 引入响应式样式
import './styles/responsive.css'

// 引入懒加载指令
import { lazyLoadDirective, lazyBgDirective } from './composables/useLazyLoad'

// 引入点击外部指令
import { clickOutside } from './directives/clickOutside'

// 引入认证插件
import authPlugin from './plugins/auth'

// 引入用户同步管理器
import { userSyncManager } from './utils/user-sync'

// 引入安全工具
import { enableSecurityMeasures } from './utils/security'

import router from './router'
import App from './App.vue'

const app = createApp(App)
const pinia = createPinia()

// 创建 Head 管理器（用于 SEO）
const head = createHead()

app.use(pinia)
app.use(router)

window.__PINIA__ = pinia
window.__VUE_ROUTER__ = router
app.use(head)

// 配置 Element Plus 主题
app.use(ElementPlus, {
  // 使用禅意绿主题
  size: 'default',
  zIndex: 3000,
})

app.use(authPlugin)

// 注册全局指令
app.directive('lazy', lazyLoadDirective)
app.directive('lazy-bg', lazyBgDirective)
app.directive('click-outside', clickOutside)

app.mount('#app')

// 启用安全措施
enableSecurityMeasures()

// 启动用户同步管理器（在应用挂载后）
userSyncManager.init()
userSyncManager.startAutoSync()

window.__USER_SYNC_MANAGER__ = userSyncManager
