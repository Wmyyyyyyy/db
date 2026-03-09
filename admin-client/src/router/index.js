import { createRouter, createWebHistory } from "vue-router";
import { useAdminStore } from "@/stores/admin";
import { ElMessage } from "element-plus";
import adminAuthAPI from "@/api/admin/auth";

const routes = [
  {
    path: "/login",
    name: "Login",
    component: () => import(/* webpackChunkName: "auth" */ "@/views/Login.vue"),
    meta: { title: "管理员登录" },
  },
  {
    path: "/",
    component: () =>
      import(
        /* webpackChunkName: "layout" */ "@/components/layout/AdminLayout.vue"
      ),
    meta: { requiresAuth: true, requiresAdmin: true },
    redirect: "/dashboard",
    children: [
      {
        path: "dashboard",
        name: "Dashboard",
        component: () =>
          import(/* webpackChunkName: "dashboard" */ "@/views/Dashboard.vue"),
        meta: { title: "仪表盘", icon: "House" },
      },
      // User management routes (will be added in task 46.3)
      {
        path: "users",
        name: "UserManagement",
        meta: { title: "用户管理", icon: "User" },
        redirect: "/users/list",
        children: [
          {
            path: "list",
            name: "UserList",
            component: () =>
              import(/* webpackChunkName: "users" */ "@/views/users/List.vue"),
            meta: { title: "用户列表" },
          },
          {
            path: "detail/:id",
            name: "UserDetail",
            component: () =>
              import(
                /* webpackChunkName: "users" */ "@/views/users/Detail.vue"
              ),
            meta: {
              title: "用户详情",
              hidden: true,
              activeMenu: "/users/list",
            },
          },
          {
            path: "sessions",
            name: "SessionManagement",
            component: () =>
              import(
                /* webpackChunkName: "users" */ "@/views/users/SessionManagement.vue"
              ),
            meta: {
              title: "会话管理",
              hidden: true,
              activeMenu: "/users/list",
            },
          },
        ],
      },
      // Content management routes (will be added in task 46.4)
      {
        path: "content",
        name: "ContentManagement",
        meta: { title: "内容管理", icon: "Document" },
        redirect: "/content/blogs",
        children: [
          {
            path: "blogs",
            name: "BlogManagement",
            component: () =>
              import(
                /* webpackChunkName: "content" */ "@/views/content/BlogList.vue"
              ),
            meta: { title: "博客管理" },
          },
          {
            path: "comments",
            name: "CommentManagement",
            component: () =>
              import(
                /* webpackChunkName: "content" */ "@/views/content/CommentList.vue"
              ),
            meta: { title: "评论管理" },
          },
        ],
      },
      // Column management routes (will be added in task 46.5)
      {
        path: "columns",
        name: "ColumnManagement",
        component: () =>
          import(/* webpackChunkName: "columns" */ "@/views/columns/List.vue"),
        meta: { title: "专栏管理", icon: "Collection" },
      },
      // Tag management routes (will be added in task 46.6)
      {
        path: "tags",
        name: "TagManagement",
        component: () =>
          import(/* webpackChunkName: "tags" */ "@/views/tags/List.vue"),
        meta: { title: "标签管理", icon: "PriceTag" },
      },
      // Content moderation routes
      {
        path: "moderation",
        name: "ContentModeration",
        meta: { title: "内容审核", icon: "DocumentCheck" },
        redirect: "/moderation/pending",
        children: [
          {
            path: "pending",
            name: "PendingReview",
            component: () =>
              import(
                /* webpackChunkName: "moderation" */ "@/views/moderation/PendingReview.vue"
              ),
            meta: { title: "审核队列" },
          },
        ],
      },
      // System config routes (will be added in task 46.7)
      {
        path: "config",
        name: "SystemConfig",
        component: () =>
          import(
            /* webpackChunkName: "config" */ "@/views/config/SystemConfig.vue"
          ),
        meta: { title: "系统配置", icon: "Setting" },
      },
      // Operation logs routes (will be added in task 46.8)
      {
        path: "logs",
        name: "LogManagement",
        meta: { title: "日志管理", icon: "Tickets" },
        redirect: "/logs/operation",
        children: [
          {
            path: "operation",
            name: "OperationLogs",
            component: () =>
              import(
                /* webpackChunkName: "logs" */ "@/views/logs/OperationLog.vue"
              ),
            meta: { title: "操作日志" },
          },
          {
            path: "login",
            name: "LoginLogs",
            component: () =>
              import(
                /* webpackChunkName: "logs" */ "@/views/logs/LoginLog.vue"
              ),
            meta: { title: "登录日志" },
          },
          {
            path: "moderation",
            name: "ModerationLogs",
            component: () =>
              import(
                /* webpackChunkName: "logs" */ "@/views/logs/ModerationLog.vue"
              ),
            meta: { title: "审核日志" },
          },
        ],
      },
      // Announcement management routes (will be added in task 46.9)
      {
        path: "announcements",
        name: "AnnouncementManagement",
        component: () =>
          import(
            /* webpackChunkName: "announcements" */ "@/views/announcements/List.vue"
          ),
        meta: { title: "公告管理", icon: "Bell" },
      },
      // Report management routes
      {
        path: "reports",
        name: "ReportManagement",
        component: () =>
          import(/* webpackChunkName: "reports" */ "@/views/report/List.vue"),
        meta: { title: "举报处理", icon: "Warning" },
      },
      // Sensitive word management routes
      {
        path: "sensitive-words",
        name: "SensitiveWordManagement",
        component: () =>
          import(
            /* webpackChunkName: "sensitive-words" */ "@/views/sensitive-word/List.vue"
          ),
        meta: { title: "敏感词管理", icon: "WarningFilled" },
      },
      // Feedback management routes
      {
        path: "feedbacks",
        name: "FeedbackManagement",
        component: () =>
          import(
            /* webpackChunkName: "feedbacks" */ "@/views/feedback/List.vue"
          ),
        meta: { title: "反馈建议", icon: "ChatLineRound" },
      },
      // Notification center
      {
        path: "notifications",
        name: "NotificationCenter",
        component: () =>
          import(
            /* webpackChunkName: "notifications" */ "@/views/notification/List.vue"
          ),
        meta: { title: "通知中心", icon: "Bell" },
      },
      {
        path: "profile",
        name: "Profile",
        component: () =>
          import(/* webpackChunkName: "users" */ "@/views/users/Profile.vue"),
        meta: { title: "个人中心", hidden: true, activeMenu: "/users/list" },
      },
      {
        path: "monitoring",
        name: "SystemMonitoring",
        component: () =>
          import(
            /* webpackChunkName: "monitoring" */ "@/views/monitoring/SystemStatus.vue"
          ),
        meta: { title: "系统监控", icon: "Monitor" },
      },
      {
        path: "backups",
        name: "BackupManagement",
        component: () =>
          import(/* webpackChunkName: "backups" */ "@/views/backups/List.vue"),
        meta: { title: "备份管理", icon: "Box" },
      },
    ],
  },
  // 404 page
  {
    path: "/:pathMatch(.*)*",
    name: "NotFound",
    component: () => import("@/views/NotFound.vue"),
    meta: { title: "页面不存在" },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// Navigation guard for admin authentication and authorization
router.beforeEach(async (to, from, next) => {
  const adminStore = useAdminStore();

  // 设置页面标题
  document.title = to.meta.title
    ? `${to.meta.title} - 后台管理系统`
    : "后台管理系统";

  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth);
  const requiresAdmin = to.matched.some((record) => record.meta.requiresAdmin);

  // 【安全加固 P4】处理 Cookie 模式下的会话恢复
  // 在 cookie 模式下，JS 无法直接访问 token，因此刷新页面后 adminStore 中的 isAuthenticated 会为 false
  // 我们需要通过调用后端 profile 接口来确认当前是否有有效的 HttpOnly Cookie 会话
  const authMode = import.meta.env.VITE_AUTH_MODE || "token";
  if (authMode === "cookie" && !adminStore.isAuthenticated) {
    try {
      // 尝试获取当前用户信息以恢复会话状态
      const response = await adminAuthAPI.getProfile();
      // 后端返回结构可能包含在 data 中
      const userData = response.data || response;

      if (userData && userData.role === "admin") {
        // 成功获取管理员信息，更新 store 状态
        adminStore.setAdminUser(userData);
        console.log("会话恢复成功:", userData.username);
      }
    } catch (error) {
      // 恢复失败（如未登录或 Cookie 过期）属于预期行为，不抛出错误，继续执行后续逻辑
      console.debug("未发现有效会话或会话已过期");
    }
  }

  // 检查路由是否需要登录权限
  if (requiresAuth && !adminStore.isAuthenticated) {
    ElMessage.warning("请先登录");
    next({
      name: "Login",
      query: { redirect: to.fullPath },
    });
    return;
  }

  // 检查路由是否需要管理员角色
  if (requiresAdmin && adminStore.isAuthenticated) {
    // 校验 store 中的用户信息是否具备管理员权限
    if (adminStore.adminUser && adminStore.adminUser.role !== "admin") {
      ElMessage.error("无权限访问，需要管理员权限");
      next({ name: "Login" });
      return;
    }
  }

  // 如果已登录且尝试访问登录页，则重定向至仪表盘
  if (to.name === "Login" && adminStore.isAuthenticated) {
    next({ name: "Dashboard" });
    return;
  }

  next();
});

// Global error handler for navigation failures
router.onError((error) => {
  console.error("Router error:", error);
  ElMessage.error("页面加载失败，请刷新重试");
});

export default router;
