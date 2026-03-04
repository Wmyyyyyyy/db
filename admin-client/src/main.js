import { createApp } from "vue";
import { createPinia } from "pinia";

/**
 * Element Plus 按需引入优化
 *
 * 组件现在由 unplugin-vue-components 自动导入
 * 无需手动引入组件，减少包体积
 *
 * @see https://github.com/element-plus/element-plus
 * @see https://github.com/unplugin/unplugin-vue-components
 */
// ❌ 已移除完整引入
// import ElementPlus from "element-plus";
// import "element-plus/dist/index.css";

/**
 * 图标按需引入
 * 只引入实际使用的图标，减少包体积
 */
import {
  Search,
  User,
  Delete,
  Edit,
  Refresh,
  Plus,
  ArrowDown,
  WarningFilled,
} from "@element-plus/icons-vue";

import "@/styles/tokens.css";
import router from "./router";
import App from "./App.vue";

// 引入用户同步管理器
import { UserSyncManager } from "./utils/user-sync";

const app = createApp(App);
const pinia = createPinia();

/**
 * 注册全局图标
 * 批量注册常用图标，可在模板中直接使用
 */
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

/**
 * 组件自动导入说明
 * 所有 Element Plus 组件现在由 unplugin-vue-components 自动按需引入
 * 无需 app.use(ElementPlus)
 */

app.use(pinia);
app.use(router);

app.mount("#app");

// 启动用户同步管理器（在应用挂载后）
UserSyncManager.start();
