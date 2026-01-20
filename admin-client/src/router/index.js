import { createRouter, createWebHistory } from 'vue-router'
import { useAdminStore } from '@/stores/admin'
import { ElMessage } from 'element-plus'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { title: '管理员登录' },
  },
  {
    path: '/',
    component: () => import('@/components/layout/AdminLayout.vue'),
    meta: { requiresAuth: true, requiresAdmin: true },
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue'),
        meta: { title: '仪表盘', icon: 'House' },
      },
      // User management routes (will be added in task 46.3)
      {
        path: 'users',
        name: 'UserManagement',
        meta: { title: '用户管理', icon: 'User' },
        redirect: '/users/list',
        children: [
          {
            path: 'list',
            name: 'UserList',
            component: () => import('@/views/users/UserList.vue'),
            meta: { title: '用户列表' },
          },
          {
            path: 'detail/:id',
            name: 'UserDetail',
            component: () => import('@/views/users/UserDetail.vue'),
            meta: { title: '用户详情', hidden: true },
          },
          {
            path: 'sessions',
            name: 'SessionManagement',
            component: () => import('@/views/users/SessionManagement.vue'),
            meta: { title: '会话管理', hidden: true },
          },
        ],
      },
      // Content management routes (will be added in task 46.4)
      {
        path: 'content',
        name: 'ContentManagement',
        meta: { title: '内容管理', icon: 'Document' },
        redirect: '/content/blogs',
        children: [
          {
            path: 'blogs',
            name: 'BlogManagement',
            component: () => import('@/views/content/BlogList.vue'),
            meta: { title: '博客管理' },
          },
          {
            path: 'questions',
            name: 'QuestionManagement',
            component: () => import('@/views/content/QuestionList.vue'),
            meta: { title: '问题管理' },
          },
          {
            path: 'comments',
            name: 'CommentManagement',
            component: () => import('@/views/content/CommentList.vue'),
            meta: { title: '评论管理' },
          },
        ],
      },
      // Column management routes (will be added in task 46.5)
      {
        path: 'columns',
        name: 'ColumnManagement',
        component: () => import('@/views/columns/ColumnList.vue'),
        meta: { title: '专栏管理', icon: 'Collection' },
      },
      // Tag management routes (will be added in task 46.6)
      {
        path: 'tags',
        name: 'TagManagement',
        component: () => import('@/views/tags/TagManage.vue'),
        meta: { title: '标签管理', icon: 'PriceTag' },
      },
      // System config routes (will be added in task 46.7)
      {
        path: 'config',
        name: 'SystemConfig',
        component: () => import('@/views/config/SystemConfig.vue'),
        meta: { title: '系统配置', icon: 'Setting' },
      },
      // Operation logs routes (will be added in task 46.8)
      {
        path: 'logs',
        name: 'LogManagement',
        meta: { title: '日志管理', icon: 'Document' },
        redirect: '/logs/operation',
        children: [
          {
            path: 'operation',
            name: 'OperationLogs',
            component: () => import('@/views/logs/OperationLog.vue'),
            meta: { title: '操作日志' },
          },
          {
            path: 'login',
            name: 'LoginLogs',
            component: () => import('@/views/logs/LoginLog.vue'),
            meta: { title: '登录日志' },
          },
        ],
      },
      // Announcement management routes (will be added in task 46.9)
      {
        path: 'announcements',
        name: 'AnnouncementManagement',
        component: () => import('@/views/announcements/AnnouncementManage.vue'),
        meta: { title: '公告管理', icon: 'Bell' },
      },
      // Report management routes
      {
        path: 'reports',
        name: 'ReportManagement',
        component: () => import('@/views/report/ReportList.vue'),
        meta: { title: '举报处理', icon: 'Warning' },
      },
      // Notification center
      {
        path: 'notifications',
        name: 'NotificationCenter',
        component: () => import('@/views/notification/NotificationCenter.vue'),
        meta: { title: '通知中心', icon: 'Bell' },
      },
    ],
  },
  // 404 page
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFound.vue'),
    meta: { title: '页面不存在' },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// Navigation guard for admin authentication and authorization
router.beforeEach(async (to, from, next) => {
  const adminStore = useAdminStore()
  
  // Set page title
  document.title = to.meta.title ? `${to.meta.title} - 后台管理系统` : '后台管理系统'
  
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  const requiresAdmin = to.matched.some(record => record.meta.requiresAdmin)
  
  // Check if route requires authentication
  if (requiresAuth && !adminStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    next({ 
      name: 'Login', 
      query: { redirect: to.fullPath } 
    })
    return
  }
  
  // Check if route requires admin role
  if (requiresAdmin && adminStore.isAuthenticated) {
    // Verify admin role from stored user data
    if (adminStore.adminUser && adminStore.adminUser.role !== 'admin') {
      ElMessage.error('无权限访问，需要管理员权限')
      next({ name: 'Login' })
      return
    }
  }
  
  // Redirect to dashboard if already logged in and trying to access login page
  if (to.name === 'Login' && adminStore.isAuthenticated) {
    next({ name: 'Dashboard' })
    return
  }
  
  next()
})

// Global error handler for navigation failures
router.onError((error) => {
  console.error('Router error:', error)
  ElMessage.error('页面加载失败，请刷新重试')
})

export default router
