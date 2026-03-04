/**
 * Main.js - Element Plus 按需引入优化版本
 * 
 * 使用说明：
 * 1. 备份当前 main.js
 * 2. 使用此文件替换 main.js
 * 3. 测试并验证所有组件正常工作
 */

import { createApp } from "vue";
import { createPinia } from "pinia";

// Element Plus 按需引入 - 不再需要完整引入
// import ElementPlus from "element-plus";
// import "element-plus/dist/index.css";

// 图标按需引入 - 只引入需要的图标
import { 
  Search,
  User,
  Delete,
  Edit,
  Refresh,
  Plus,
  ArrowDown,
  WarningFilled,
} from '@element-plus/icons-vue';

// 基础样式（可选，如果需要自定义主题）
// import 'element-plus/theme-chalk/src/message.scss'
// import 'element-plus/theme-chalk/src/notification.scss'

import "@/styles/tokens.css";
import router from "./router";
import App from "./App.vue";

// 引入用户同步管理器
import { UserSyncManager } from "./utils/user-sync";

const app = createApp(App);
const pinia = createPinia();

// 注册全局图标（只注册需要的）
const globalIcons = {
  Search,
  User,
  Delete,
  Edit,
  Refresh,
  Plus,
  ArrowDown,
  WarningFilled,
};

for (const [key, component] of Object.entries(globalIcons)) {
  app.component(key, component);
}

// 不再使用 app.use(ElementPlus)
// 组件现在由 unplugin-vue-components 自动按需引入

app.use(pinia);
app.use(router);

app.mount("#app");

// 启动用户同步管理器（在应用挂载后）
UserSyncManager.start();
