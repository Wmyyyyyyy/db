import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import router from './router'
import App from './App.vue'

// 引入Tailwind CSS
import './assets/styles/tailwind.css'

// 引入懒加载指令
import { lazyLoadDirective, lazyBgDirective } from './composables/useLazyLoad'

// 引入点击外部指令
import { clickOutside } from './directives/clickOutside'

// 引入认证插件
import authPlugin from './plugins/auth'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)
app.use(ElementPlus)
app.use(authPlugin)

// 注册全局指令
app.directive('lazy', lazyLoadDirective)
app.directive('lazy-bg', lazyBgDirective)
app.directive('click-outside', clickOutside)

app.mount('#app')
