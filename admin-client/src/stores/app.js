import { defineStore } from "pinia";
import { ref } from "vue";

/**
 * 应用配置与全局 UI 状态库
 */
export const useAppStore = defineStore("app", () => {
  // 侧边栏折叠状态
  const sidebarCollapse = ref(
    localStorage.getItem("admin_sidebar_collapse") === "true",
  );

  /**
   * 切换侧边栏折叠状态
   */
  function toggleSidebar() {
    sidebarCollapse.value = !sidebarCollapse.value;
    localStorage.setItem(
      "admin_sidebar_collapse",
      sidebarCollapse.value.toString(),
    );
  }

  /**
   * 设置侧边栏折叠状态
   * @param {boolean} collapse - 是否折叠
   */
  function setSidebar(collapse) {
    sidebarCollapse.value = collapse;
    localStorage.setItem("admin_sidebar_collapse", collapse.toString());
  }

  return {
    sidebarCollapse,
    toggleSidebar,
    setSidebar,
  };
});
