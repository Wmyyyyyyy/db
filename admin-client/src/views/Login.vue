<template>
  <div class="admin-login-container">
    <!-- 背景网格 -->
    <div class="background-grid"></div>

    <!-- 装饰元素 -->
    <div class="decoration-elements">
      <div class="decoration-dot dot-1"></div>
      <div class="decoration-dot dot-2"></div>
      <div class="decoration-dot dot-3"></div>
      <div class="decoration-line line-1"></div>
      <div class="decoration-line line-2"></div>
    </div>

    <el-card class="admin-login-card" :class="{ shake: showShake }">
      <!-- 头部 -->
      <div class="admin-login-header">
        <div class="admin-logo">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="3" y="3" width="7" height="7" rx="1" stroke="currentColor" stroke-width="2" />
            <rect x="14" y="3" width="7" height="7" rx="1" stroke="currentColor" stroke-width="2" />
            <rect x="3" y="14" width="7" height="7" rx="1" stroke="currentColor" stroke-width="2" />
            <rect
              x="14"
              y="14"
              width="7"
              height="7"
              rx="1"
              stroke="currentColor"
              stroke-width="2"
            />
          </svg>
        </div>
        <h2 class="admin-title">静心启慧</h2>
        <p class="admin-subtitle">后台管理系统</p>
        <div class="admin-badge">
          <el-icon><Lock /></el-icon>
          <span>管理员专用</span>
        </div>
      </div>

      <!-- 表单 -->
      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        class="admin-login-form"
        @keyup.enter="handleLogin"
      >
        <el-form-item prop="username" class="form-item-enhanced">
          <label class="form-label">
            <el-icon><User /></el-icon>
            <span>管理员账号</span>
          </label>
          <el-input
            v-model="loginForm.username"
            placeholder="请输入管理员用户名"
            size="large"
            clearable
            :disabled="loading"
            @focus="handleInputFocus('username')"
            @blur="handleInputBlur('username')"
          >
            <template #prefix>
              <el-icon class="input-icon"><User /></el-icon>
            </template>
          </el-input>
        </el-form-item>

        <el-form-item prop="password" class="form-item-enhanced">
          <label class="form-label">
            <el-icon><Lock /></el-icon>
            <span>登录密码</span>
          </label>
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            size="large"
            show-password
            clearable
            :disabled="loading"
            @focus="handleInputFocus('password')"
            @blur="handleInputBlur('password')"
          >
            <template #prefix>
              <el-icon class="input-icon"><Lock /></el-icon>
            </template>
          </el-input>
        </el-form-item>

        <!-- 记住我 -->
        <div class="form-options">
          <el-checkbox v-model="rememberMe" :disabled="loading"> 记住登录状态 </el-checkbox>
        </div>

        <el-form-item class="form-submit">
          <el-button
            type="primary"
            size="large"
            :loading="loading"
            :disabled="!isFormValid"
            class="admin-login-button"
            @click="handleLogin"
          >
            <span v-if="!loading" class="button-content">
              <el-icon><Right /></el-icon>
              <span>登录管理后台</span>
            </span>
            <span v-else class="button-content">
              <el-icon class="loading-icon"><Loading /></el-icon>
              <span>验证中</span>
            </span>
          </el-button>
        </el-form-item>
      </el-form>

      <!-- 页脚提示 -->
      <div class="admin-login-footer">
        <div class="security-tips">
          <el-icon class="tip-icon"><InfoFilled /></el-icon>
          <div class="tip-content">
            <p class="tip-title">安全提示</p>
            <p class="tip-text">请确保您有管理员权限，未经授权的访问将被记录</p>
          </div>
        </div>
        <div class="footer-links">
          <a href="/" class="footer-link">
            <el-icon><HomeFilled /></el-icon>
            <span>返回首页</span>
          </a>
        </div>
      </div>
    </el-card>

    <!-- 版本信息 -->
    <div class="version-info">
      <p>Version 1.0.0</p>
    </div>
  </div>
</template>

<script setup>
  import adminAuthAPI from '@/api/admin/auth'
  import { useAdminStore } from '@/stores/admin'
  import { HomeFilled, InfoFilled, Loading, Lock, Right, User } from '@element-plus/icons-vue'
  import { ElMessage } from 'element-plus'
  import { computed, reactive, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'

  const router = useRouter()
  const route = useRoute()
  const adminStore = useAdminStore()
  const authMode = import.meta.env.VITE_AUTH_MODE || 'token'

  // Form ref
  const loginFormRef = ref(null)

  // Loading state
  const loading = ref(false)
  const rememberMe = ref(false)
  const showShake = ref(false)
  const focusedField = ref('')

  // Login form data
  const loginForm = reactive({
    username: '',
    password: '',
  })

  // Form validation rules
  const loginRules = {
    username: [
      { required: true, message: '请输入用户名', trigger: 'blur' },
      {
        min: 3,
        max: 50,
        message: '用户名长度在 3 到 50 个字符',
        trigger: 'blur',
      },
    ],
    password: [
      { required: true, message: '请输入密码', trigger: 'blur' },
      { min: 3, message: '密码长度至少3 个字符', trigger: 'blur' },
    ],
  }

  // 计算表单是否有效
  const isFormValid = computed(() => {
    return loginForm.username.length >= 3 && loginForm.password.length >= 3
  })

  // 处理输入框聚焦
  const handleInputFocus = field => {
    focusedField.value = field
  }

  // 处理输入框失焦
  const handleInputBlur = field => {
    if (focusedField.value === field) {
      focusedField.value = ''
    }
  }

  // 触发抖动动画
  const triggerShake = () => {
    showShake.value = true
    setTimeout(() => {
      showShake.value = false
    }, 650)
  }

  /**
   * Handle login
   */
  const handleLogin = async () => {
    if (!loginFormRef.value) {
      return
    }

    try {
      // Validate form
      await loginFormRef.value.validate()

      loading.value = true

      // Call login API
      // 拦截器已处理错误，response 直接为数据载荷
      const response = await adminAuthAPI.login({
        username: loginForm.username,
        password: loginForm.password,
      })

      const { user, token } = response

      // Check if user is admin
      if (user.role !== 'admin') {
        ElMessage.error({
          message: '无权限访问，需要管理员权限',
          type: 'error',
          duration: 3000,
        })
        triggerShake()
        return
      }

      // Save token and user info
      if (authMode === 'token') {
        adminStore.setToken(token || '', response.expires_in)
      }
      adminStore.setAdminUser(user)

      // 如果选择了记住我，保存用户名
      if (rememberMe.value) {
        localStorage.setItem('adminRememberedUsername', loginForm.username)
      } else {
        localStorage.removeItem('adminRememberedUsername')
      }

      ElMessage.success({
        message: `欢迎回来，${user.username}！`,
        type: 'success',
        duration: 2000,
      })

      // 延迟跳转
      setTimeout(() => {
        const redirect = route.query.redirect || '/dashboard'
        router.push(redirect)
      }, 500)
    } catch (error) {
      console.error('Login error:', error)
      triggerShake()

      // 拦截器抛出的 Error 对象包含后端返回的 message
      if (error.message && error.message !== 'Validation failed') {
        ElMessage.error(error.message)
      } else if (error.response?.data?.message) {
        ElMessage.error(error.response.data.message)
      } else if (error instanceof Error && error.message === 'Validation failed') {
        // Validation error already logged
      } else {
        ElMessage.error('登录失败，请稍后重试')
      }
    } finally {
      loading.value = false
    }
  }

  // 页面加载时检查是否有记住的用户名
  const rememberedUsername = localStorage.getItem('adminRememberedUsername')
  if (rememberedUsername) {
    loginForm.username = rememberedUsername
    rememberMe.value = true
  }
</script>

<style scoped>
  /* ===== 容器和背景 ===== */
  .admin-login-container {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    min-height: 100vh;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    padding: 2rem 1rem;
    overflow: hidden;
  }

  /* 背景网格 */
  .background-grid {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-image:
      linear-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255, 255, 255, 0.05) 1px, transparent 1px);
    background-size: 50px 50px;
    animation: gridMove 20s linear infinite;
  }

  @keyframes gridMove {
    0% {
      transform: translate(0, 0);
    }
    100% {
      transform: translate(50px, 50px);
    }
  }

  /* 装饰元素 */
  .decoration-elements {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  .decoration-dot {
    position: absolute;
    width: 8px;
    height: 8px;
    background: rgba(255, 255, 255, 0.3);
    border-radius: 50%;
    animation: float 6s ease-in-out infinite;
  }

  .dot-1 {
    top: 20%;
    left: 15%;
    animation-delay: 0s;
  }

  .dot-2 {
    top: 60%;
    right: 20%;
    animation-delay: 2s;
  }

  .dot-3 {
    bottom: 25%;
    left: 25%;
    animation-delay: 4s;
  }

  .decoration-line {
    position: absolute;
    height: 2px;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
    animation: lineMove 8s ease-in-out infinite;
  }

  .line-1 {
    top: 30%;
    left: 0;
    width: 40%;
    animation-delay: 0s;
  }

  .line-2 {
    bottom: 40%;
    right: 0;
    width: 35%;
    animation-delay: 4s;
  }

  @keyframes float {
    0%,
    100% {
      transform: translateY(0) scale(1);
      opacity: 0.3;
    }
    50% {
      transform: translateY(-20px) scale(1.2);
      opacity: 0.6;
    }
  }

  @keyframes lineMove {
    0%,
    100% {
      transform: translateX(0);
      opacity: 0;
    }
    50% {
      opacity: 0.3;
    }
  }

  /* ===== 登录卡片 ===== */
  .admin-login-card {
    position: relative;
    width: 100%;
    max-width: 480px;
    background: rgba(255, 255, 255, 0.98);
    backdrop-filter: blur(20px);
    border-radius: 24px;
    box-shadow:
      0 24px 80px rgba(0, 0, 0, 0.25),
      0 12px 40px rgba(0, 0, 0, 0.15),
      inset 0 1px 0 rgba(255, 255, 255, 0.9);
    border: 1px solid rgba(255, 255, 255, 0.3);
    padding: 3rem 2.5rem;
    transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
    animation: cardSlideUp 0.6s ease-out;
  }

  @keyframes cardSlideUp {
    from {
      opacity: 0;
      transform: translateY(40px) scale(0.95);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  .admin-login-card:hover {
    box-shadow:
      0 28px 90px rgba(0, 0, 0, 0.3),
      0 16px 48px rgba(0, 0, 0, 0.2),
      inset 0 1px 0 rgba(255, 255, 255, 0.9);
    transform: translateY(-4px);
  }

  /* 抖动动画 */
  .admin-login-card.shake {
    animation: shake 0.65s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
  }

  @keyframes shake {
    10%,
    90% {
      transform: translateX(-2px);
    }
    20%,
    80% {
      transform: translateX(4px);
    }
    30%,
    50%,
    70% {
      transform: translateX(-6px);
    }
    40%,
    60% {
      transform: translateX(6px);
    }
  }

  /* ===== 头部区域 ===== */
  .admin-login-header {
    text-align: center;
    margin-bottom: 2.5rem;
  }

  .admin-logo {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 72px;
    height: 72px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border-radius: 18px;
    color: white;
    box-shadow: 0 12px 32px rgba(102, 126, 234, 0.4);
    margin-bottom: 1.5rem;
    transition: all 0.3s ease;
    animation: logoFloat 3s ease-in-out infinite;
  }

  @keyframes logoFloat {
    0%,
    100% {
      transform: translateY(0) rotate(0deg);
    }
    50% {
      transform: translateY(-10px) rotate(5deg);
    }
  }

  .admin-logo:hover {
    transform: scale(1.05) rotate(-5deg);
    box-shadow: 0 16px 40px rgba(102, 126, 234, 0.5);
  }

  .admin-logo svg {
    width: 36px;
    height: 36px;
  }

  .admin-title {
    font-family: 'Noto Serif TC', serif;
    font-size: 2rem;
    font-weight: 700;
    color: #1e293b;
    margin: 0 0 0.5rem 0;
    letter-spacing: 0.5px;
  }

  .admin-subtitle {
    font-size: 1rem;
    color: #64748b;
    margin: 0 0 1rem 0;
    font-weight: 500;
  }

  .admin-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 1rem;
    background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
    border: 1px solid rgba(102, 126, 234, 0.2);
    border-radius: 20px;
    color: #667eea;
    font-size: 0.875rem;
    font-weight: 600;
  }

  .admin-badge .el-icon {
    font-size: 1rem;
  }

  /* ===== 表单区域 ===== */
  .admin-login-form {
    margin-bottom: 1.5rem;
  }

  .form-item-enhanced {
    margin-bottom: 1.5rem;
  }

  .form-label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.875rem;
    font-weight: 600;
    color: #334155;
    margin-bottom: 0.5rem;
  }

  .form-label .el-icon {
    font-size: 1rem;
    color: #667eea;
  }

  .form-item-enhanced :deep(.el-input__wrapper) {
    background: #f8fafc;
    border: 1px solid #e2e8f0; /* 变细，从 2px 减为 1px */
    border-radius: 12px;
    padding: 0.75rem 1rem;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    box-shadow: none; /* 去除内阴影 */
  }

  .form-item-enhanced :deep(.el-input__wrapper:hover) {
    border-color: #cbd5e1;
    background: #ffffff;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04);
  }

  .form-item-enhanced :deep(.el-input__wrapper.is-focus) {
    border-color: #6366f1; /* 使用更现代的靛蓝色 */
    background: #ffffff;
    box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.1); /* 呼吸灯阴影 */
    transform: translateY(-1px);
    outline: none;
  }

  .form-item-enhanced :deep(.el-input__inner) {
    color: #1e293b;
    font-size: 0.95rem;
    font-weight: 500;
    outline: none;
  }

  .form-item-enhanced :deep(.el-input__inner:focus) {
    outline: none;
  }

  .form-item-enhanced :deep(.el-input__inner::placeholder) {
    color: #94a3b8;
  }

  .input-icon {
    color: #667eea;
    font-size: 1.25rem;
  }

  /* 表单选项 */
  .form-options {
    margin-bottom: 1.5rem;
  }

  .form-options :deep(.el-checkbox__label) {
    color: #475569;
    font-weight: 500;
    font-size: 0.875rem;
  }

  .form-options :deep(.el-checkbox__input.is-checked .el-checkbox__inner) {
    background-color: #667eea;
    border-color: #667eea;
  }

  /* 提交按钮 */
  .form-submit {
    margin-bottom: 0;
  }

  .admin-login-button {
    width: 100%;
    height: 52px;
    font-size: 1rem;
    font-weight: 600;
    border-radius: 12px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border: none;
    box-shadow: 0 8px 24px rgba(102, 126, 234, 0.4);
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    position: relative;
    overflow: hidden;
  }

  .admin-login-button::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
    transition: left 0.5s ease;
  }

  .admin-login-button:hover::before {
    left: 100%;
  }

  .admin-login-button:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 12px 32px rgba(102, 126, 234, 0.5);
  }

  .admin-login-button:active:not(:disabled) {
    transform: translateY(0);
    box-shadow: 0 4px 16px rgba(102, 126, 234, 0.4);
  }

  .admin-login-button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .button-content {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
  }

  .button-content .el-icon {
    font-size: 1.125rem;
  }

  .loading-icon {
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  /* ===== 页脚区域 ===== */
  .admin-login-footer {
    margin-top: 2rem;
    padding-top: 2rem;
    border-top: 1px solid #e2e8f0;
  }

  .security-tips {
    display: flex;
    gap: 0.75rem;
    padding: 1rem;
    background: linear-gradient(135deg, rgba(251, 191, 36, 0.1) 0%, rgba(245, 158, 11, 0.1) 100%);
    border: 1px solid rgba(251, 191, 36, 0.2);
    border-radius: 12px;
    margin-bottom: 1rem;
  }

  .tip-icon {
    flex-shrink: 0;
    font-size: 1.25rem;
    color: #f59e0b;
    margin-top: 0.125rem;
  }

  .tip-content {
    flex: 1;
  }

  .tip-title {
    font-size: 0.875rem;
    font-weight: 600;
    color: #92400e;
    margin: 0 0 0.25rem 0;
  }

  .tip-text {
    font-size: 0.8125rem;
    color: #b45309;
    margin: 0;
    line-height: 1.5;
  }

  .footer-links {
    display: flex;
    justify-content: center;
  }

  .footer-link {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 1rem;
    color: #667eea;
    font-size: 0.875rem;
    font-weight: 600;
    text-decoration: none;
    border-radius: 8px;
    transition: all 0.3s ease;
  }

  .footer-link:hover {
    background: rgba(102, 126, 234, 0.1);
    color: #5568d3;
  }

  .footer-link .el-icon {
    font-size: 1rem;
  }

  /* ===== 版本信息 ===== */
  .version-info {
    position: absolute;
    bottom: 1.5rem;
    text-align: center;
    color: rgba(255, 255, 255, 0.7);
    font-size: 0.75rem;
    font-weight: 500;
  }

  .version-info p {
    margin: 0;
  }

  /* ===== 响应式设计 ===== */
  @media (max-width: 640px) {
    .admin-login-container {
      padding: 1rem;
    }

    .admin-login-card {
      padding: 2rem 1.5rem;
      border-radius: 20px;
    }

    .admin-logo {
      width: 64px;
      height: 64px;
    }

    .admin-logo svg {
      width: 32px;
      height: 32px;
    }

    .admin-title {
      font-size: 1.75rem;
    }

    .admin-subtitle {
      font-size: 0.875rem;
    }

    .admin-login-button {
      height: 48px;
    }

    .security-tips {
      flex-direction: column;
      text-align: center;
    }

    .tip-icon {
      margin: 0 auto;
    }
  }

  @media (max-width: 480px) {
    .admin-login-card {
      padding: 1.5rem 1.25rem;
    }

    .admin-title {
      font-size: 1.5rem;
    }
  }

  /* ===== 无障碍支持 ===== */
  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }

  /* 高对比度模式 */
  @media (prefers-contrast: high) {
    .admin-login-card {
      border: 2px solid #1e293b;
    }

    .form-item-enhanced :deep(.el-input__wrapper) {
      border-width: 2px;
    }

    .admin-login-button {
      border: 2px solid #1e293b;
    }
  }
</style>
