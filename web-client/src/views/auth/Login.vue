<template>
  <div class="login-container">
    <!-- 背景装饰元素 -->
    <div class="background-decoration">
      <div class="decoration-circle circle-1"></div>
      <div class="decoration-circle circle-2"></div>
      <div class="decoration-circle circle-3"></div>
    </div>

    <div class="login-card" :class="{ shake: showShake }">
      <!-- Logo and Title -->
      <div class="login-header">
        <div class="logo-wrapper">
          <div class="logo-icon">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M12 2L2 7L12 12L22 7L12 2Z"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="M2 17L12 22L22 17"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="M2 12L12 17L22 12"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>
        </div>
        <h1 class="title">静心启慧</h1>
        <p class="subtitle">心有所静，慧有所启</p>
      </div>

      <!-- Login Form -->
      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        class="login-form"
        @submit.prevent="handleLogin"
      >
        <el-form-item prop="username" class="form-item-enhanced">
          <label class="form-label">用户名</label>
          <el-input
            v-model="loginForm.username"
            placeholder="请输入用户名"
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
          <label class="form-label">密码</label>
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            size="large"
            show-password
            :disabled="loading"
            @keyup.enter="handleLogin"
            @focus="handleInputFocus('password')"
            @blur="handleInputBlur('password')"
          >
            <template #prefix>
              <el-icon class="input-icon"><Lock /></el-icon>
            </template>
          </el-input>
        </el-form-item>

        <!-- 记住我和忘记密码 -->
        <div class="form-options">
          <el-checkbox v-model="rememberMe" :disabled="loading"> 记住我 </el-checkbox>
          <router-link to="/forgot-password" class="forgot-link"> 忘记密码？ </router-link>
        </div>

        <el-form-item class="form-submit">
          <el-button
            type="primary"
            size="large"
            :loading="loading"
            :disabled="!isFormValid"
            class="login-button"
            @click="handleLogin"
          >
            <span v-if="!loading" class="button-content">
              <span>登录</span>
              <el-icon class="button-icon"><Right /></el-icon>
            </span>
            <span v-else class="button-content">
              <span>登录中</span>
              <el-icon class="loading-icon"><Loading /></el-icon>
            </span>
          </el-button>
        </el-form-item>
      </el-form>

      <!-- Divider -->
      <div class="divider">
        <span class="divider-text">其他操作</span>
      </div>

      <!-- Register Link -->
      <div class="register-section">
        <span class="register-text">还没有账号？</span>
        <router-link to="/register" class="register-link-text">
          <span>立即注册</span>
          <el-icon><ArrowRight /></el-icon>
        </router-link>
      </div>

      <!-- Footer Info -->
      <div class="login-footer">
        <p class="footer-text">登录即表示您同意我们的</p>
        <div class="footer-links">
          <router-link to="/terms" class="footer-link">服务条款</router-link>
          <span class="separator">·</span>
          <router-link to="/privacy" class="footer-link">隐私政策</router-link>
          <span class="separator">·</span>
          <router-link to="/copyright" class="footer-link">版权声明</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Right, ArrowRight, Loading } from '@element-plus/icons-vue'
import { authApi } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'
import { useResponsive } from '@/composables/useResponsive'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const loginFormRef = ref(null)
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
    { min: 3, max: 50, message: '用户名长度在 3 到 50 个字符', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少 6 个字符', trigger: 'blur' },
  ],
}

// 计算表单是否有效
const isFormValid = computed(() => {
  return loginForm.username.length >= 3 && loginForm.password.length >= 6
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

// Handle login
const handleLogin = async () => {
  if (!loginFormRef.value) return

  try {
    // Validate form
    await loginFormRef.value.validate()

    loading.value = true

    // Call login API
    const response = await authApi.login({
      username: loginForm.username,
      password: loginForm.password,
    })

    // 保存 token 和用户信息
    // 如果后端返回了过期时间，使用后端的值；否则使用默认的 24 小时
    const expiresIn = response.data.expires_in
      ? response.data.expires_in * 1000 // 后端返回秒，转换为毫秒
      : 24 * 60 * 60 * 1000 // 默认 24 小时

    authStore.setToken(response.data.token, expiresIn)
    authStore.setUser(response.data.user)

    // 如果选择了记住我，保存用户名
    if (rememberMe.value) {
      localStorage.setItem('rememberedUsername', loginForm.username)
    } else {
      localStorage.removeItem('rememberedUsername')
    }

    ElMessage.success({
      message: '登录成功，欢迎回来！',
      type: 'success',
      duration: 2000,
    })

    // 确保认证状态已更新后再跳转
    const redirect = route.query.redirect || '/'
    
    // 使用统一的响应式检测
    const { isMobile } = useResponsive()
    
    if (isMobile.value) {
      // 移动端特殊处理
      await nextTick()
      
      // 验证认证状态
      if (!authStore.isAuthenticated) {
        // 强制刷新认证状态
        authStore.setToken(response.data.token, expiresIn)
        authStore.setUser(response.data.user)
        await nextTick()
      }
    } else {
      // 桌面端常规处理
      await nextTick()
    }
    
    // 延迟跳转，让用户看到成功消息
    setTimeout(() => {
      if (authStore.isAuthenticated) {
        router.push(redirect)
      } else {
        ElMessage.error('认证状态异常，请重新登录')
      }
    }, isMobile.value ? 800 : 500)
  } catch (error) {
    console.error('Login error:', error)
    triggerShake()
    // 错误已在 request.js 拦截器中统一处理
  } finally {
    loading.value = false
  }
}

// 页面加载时检查是否有记住的用户名
const rememberedUsername = localStorage.getItem('rememberedUsername')
if (rememberedUsername) {
  loginForm.username = rememberedUsername
  rememberMe.value = true
}
</script>

<style scoped>
  /* ===== 容器和背景 ===== */
  .login-container {
    position: relative;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #fdfcf9 0%, #f5f3ef 50%, #e8f1ed 100%);
    padding: 2rem 1rem;
    overflow: hidden;
  }

  /* 背景装饰元素 */
  .background-decoration {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    overflow: hidden;
  }

  .decoration-circle {
    position: absolute;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(90, 125, 110, 0.08) 0%, transparent 70%);
    animation: float 20s ease-in-out infinite;
  }

  .circle-1 {
    width: 400px;
    height: 400px;
    top: -200px;
    left: -200px;
    animation-delay: 0s;
  }

  .circle-2 {
    width: 300px;
    height: 300px;
    bottom: -150px;
    right: -150px;
    animation-delay: 7s;
  }

  .circle-3 {
    width: 250px;
    height: 250px;
    top: 50%;
    right: 10%;
    animation-delay: 14s;
  }

  @keyframes float {
    0%,
    100% {
      transform: translate(0, 0) scale(1);
    }
    33% {
      transform: translate(30px, -30px) scale(1.1);
    }
    66% {
      transform: translate(-20px, 20px) scale(0.9);
    }
  }

  /* ===== 登录卡片 ===== */
  .login-card {
    position: relative;
    width: 100%;
    max-width: 460px;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(20px);
    border-radius: 24px;
    box-shadow:
      0 20px 60px rgba(0, 0, 0, 0.08),
      0 8px 24px rgba(0, 0, 0, 0.04),
      inset 0 1px 0 rgba(255, 255, 255, 0.8);
    border: 1px solid rgba(90, 125, 110, 0.1);
    padding: 3rem 2.5rem;
    transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
    animation: slideUp 0.6s ease-out;
  }

  @keyframes slideUp {
    from {
      opacity: 0;
      transform: translateY(30px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .login-card:hover {
    box-shadow:
      0 24px 70px rgba(0, 0, 0, 0.12),
      0 12px 32px rgba(0, 0, 0, 0.06),
      inset 0 1px 0 rgba(255, 255, 255, 0.8);
    transform: translateY(-4px);
  }

  /* 抖动动画 */
  .login-card.shake {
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
  .login-header {
    text-align: center;
    margin-bottom: 2.5rem;
  }

  .logo-wrapper {
    display: flex;
    justify-content: center;
    margin-bottom: 1.5rem;
  }

  .logo-icon {
    width: 64px;
    height: 64px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #5a7d6e 0%, #7a9d8e 100%);
    border-radius: 16px;
    color: white;
    box-shadow: 0 8px 24px rgba(90, 125, 110, 0.25);
    transition: all 0.3s ease-in-out;
    animation: logoFloat 3s ease-in-out infinite;
  }

  @keyframes logoFloat {
    0%,
    100% {
      transform: translateY(0);
    }
    50% {
      transform: translateY(-8px);
    }
  }

  .logo-icon:hover {
    transform: scale(1.05) rotate(5deg);
    box-shadow: 0 12px 32px rgba(90, 125, 110, 0.35);
  }

  .logo-icon svg {
    width: 32px;
    height: 32px;
  }

  .title {
    font-family: 'Noto Serif TC', serif;
    font-size: 2rem;
    font-weight: 700;
    color: #2c2c2c;
    margin: 0 0 0.5rem 0;
    letter-spacing: 0.5px;
  }

  .subtitle {
    font-size: 0.95rem;
    color: #6a6a5a;
    margin: 0;
    font-weight: 400;
  }

  /* ===== 表单区域 ===== */
  .login-form {
    margin-bottom: 1.5rem;
  }

  .form-item-enhanced {
    margin-bottom: 1.5rem;
  }

  .form-label {
    display: block;
    font-size: 0.875rem;
    font-weight: 500;
    color: #4a4a3a;
    margin-bottom: 0.5rem;
    transition: color 0.3s ease;
  }

  .form-item-enhanced :deep(.el-input) {
    transition: all 0.3s ease;
  }

  .form-item-enhanced :deep(.el-input__wrapper) {
    background: #fdfcf9;
    border: 2px solid rgba(90, 125, 110, 0.15);
    border-radius: 12px;
    padding: 0.75rem 1rem;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
  }

  .form-item-enhanced :deep(.el-input__wrapper:hover) {
    border-color: rgba(90, 125, 110, 0.3);
    background: #ffffff;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04);
  }

  .form-item-enhanced :deep(.el-input__wrapper.is-focus) {
    border-color: #5a7d6e;
    background: #ffffff;
    box-shadow: 0 0 0 4px rgba(90, 125, 110, 0.1);
    outline: none;
  }

  .form-item-enhanced :deep(.el-input__inner) {
    color: #2c2c2c;
    font-size: 0.95rem;
    outline: none;
  }

  .form-item-enhanced :deep(.el-input__inner:focus) {
    outline: none;
  }

  .form-item-enhanced :deep(.el-input__inner::placeholder) {
    color: #9a9a8a;
  }

  .input-icon {
    color: #5a7d6e;
    font-size: 1.25rem;
  }

  /* 表单选项 */
  .form-options {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.5rem;
    font-size: 0.875rem;
  }

  .form-options :deep(.el-checkbox__label) {
    color: #4a4a3a;
    font-weight: 500;
  }

  .forgot-link {
    color: #5a7d6e;
    text-decoration: none;
    font-weight: 500;
    transition: all 0.3s ease;
    position: relative;
  }

  .forgot-link::after {
    content: '';
    position: absolute;
    bottom: -2px;
    left: 0;
    width: 0;
    height: 2px;
    background: #5a7d6e;
    transition: width 0.3s ease;
  }

  .forgot-link:hover {
    color: #3a5d4e;
  }

  .forgot-link:hover::after {
    width: 100%;
  }

  /* 提交按钮 */
  .form-submit {
    margin-bottom: 0;
  }

  .login-button {
    width: 100%;
    height: 52px;
    font-size: 1rem;
    font-weight: 600;
    border-radius: 12px;
    background: linear-gradient(135deg, #5a7d6e 0%, #7a9d8e 100%);
    border: none;
    box-shadow: 0 4px 16px rgba(90, 125, 110, 0.3);
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    position: relative;
    overflow: hidden;
  }

  .login-button::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
    transition: left 0.5s ease;
  }

  .login-button:hover::before {
    left: 100%;
  }

  .login-button:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(90, 125, 110, 0.4);
  }

  .login-button:active:not(:disabled) {
    transform: translateY(0);
    box-shadow: 0 2px 8px rgba(90, 125, 110, 0.3);
  }

  .login-button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .button-content {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
  }

  .button-icon {
    font-size: 1.125rem;
    transition: transform 0.3s ease;
  }

  .login-button:hover:not(:disabled) .button-icon {
    transform: translateX(4px);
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

  /* ===== 分隔线 ===== */
  .divider {
    position: relative;
    text-align: center;
    margin: 2rem 0;
  }

  .divider::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 0;
    right: 0;
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(90, 125, 110, 0.2), transparent);
  }

  .divider-text {
    position: relative;
    display: inline-block;
    padding: 0 1rem;
    background: rgba(255, 255, 255, 0.95);
    color: #9a9a8a;
    font-size: 0.875rem;
    font-weight: 500;
  }

  /* ===== 注册区域 ===== */
  .register-section {
    text-align: center;
    margin-bottom: 2rem;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    font-size: 0.9rem;
  }

  .register-text {
    color: #6a6a5a;
    margin: 0;
  }

  .register-link-text {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    color: #5a7d6e;
    font-weight: 600;
    text-decoration: none;
    transition: all 0.3s ease;
    padding: 4px 8px;
    border-radius: 6px;
  }

  .register-link-text:hover {
    color: #3a5d4e;
    background: rgba(90, 125, 110, 0.05);
  }

  .register-link-text .el-icon {
    font-size: 0.9rem;
    transition: transform 0.3s ease;
  }

  .register-link-text:hover .el-icon {
    transform: translateX(3px);
  }

  /* ===== 页脚 ===== */
  .login-footer {
    text-align: center;
    padding-top: 1.5rem;
    border-top: 1px solid rgba(90, 125, 110, 0.1);
  }

  .footer-text {
    color: #9a9a8a;
    font-size: 0.75rem;
    margin: 0 0 0.5rem 0;
  }

  .footer-links {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 0.5rem;
  }

  .footer-link {
    color: #5a7d6e;
    font-size: 0.75rem;
    text-decoration: none;
    font-weight: 500;
    transition: color 0.3s ease;
  }

  .footer-link:hover {
    color: #3a5d4e;
    text-decoration: underline;
  }

  .separator {
    color: #d8d5cd;
    font-size: 0.75rem;
  }

  /* ===== 响应式设计 ===== */
  @media (max-width: 768px) {
    .login-container {
      padding: 1rem;
    }

    .login-card {
      padding: 2rem 1.5rem;
      border-radius: 20px;
      margin: 1rem;
    }

    .logo-icon {
      width: 48px;
      height: 48px;
    }

    .logo-icon svg {
      width: 24px;
      height: 24px;
    }

    .title {
      font-size: 1.75rem;
    }

    .subtitle {
      font-size: 0.9rem;
    }

    .form-item {
      margin-bottom: 1.25rem;
    }

    .login-button {
      height: 48px;
      font-size: 1.1rem;
      min-width: 44px; /* 确保触摸目标足够大 */
    }

    .button-icon {
      width: 1.2rem;
      height: 1.2rem;
    }

    .divider {
      margin: 1.5rem 0;
    }

    .divider-text {
      font-size: 0.85rem;
    }

    .register-section {
      flex-direction: column;
      gap: 0.5rem;
      align-items: center;
    }

    .register-text {
      font-size: 0.9rem;
    }

    .register-link-text {
      font-size: 0.95rem;
      min-width: 44px;
      min-height: 44px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .footer-links {
      flex-direction: column;
      gap: 0.25rem;
    }

    .footer-link {
      font-size: 0.7rem;
      min-width: 44px;
      min-height: 44px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .separator {
      display: none;
    }
    
    /* 移动端键盘优化 */
    .el-input__wrapper {
      font-size: 16px; /* 防止iOS自动缩放 */
    }
    
    /* 移动端触摸优化 */
    .el-button {
      -webkit-tap-highlight-color: transparent;
      touch-action: manipulation;
    }
    
    .el-checkbox__input {
      min-width: 44px;
      min-height: 44px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .form-options {
      flex-direction: column;
      align-items: flex-start;
      gap: 0.75rem;
    }
  }

  @media (max-width: 639px) {
    .login-card {
      padding: 1.5rem 1.25rem;
    }

    .title {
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
    .login-card {
      border: 2px solid #2c2c2c;
    }

    .form-item-enhanced :deep(.el-input__wrapper) {
      border-width: 2px;
    }

    .login-button {
      border: 2px solid #2c2c2c;
    }
  }
</style>
