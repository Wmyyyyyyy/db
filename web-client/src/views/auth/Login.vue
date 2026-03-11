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
  import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
  import { useRouter, useRoute } from 'vue-router'
  import { ElMessage } from 'element-plus'
  import { User, Lock, Right, ArrowRight, Loading } from '@element-plus/icons-vue'
  import { authApi } from '@/api/auth'
  import { useAuthStore } from '@/stores/auth'

  const router = useRouter()
  const route = useRoute()
  const authStore = useAuthStore()

  const loginFormRef = ref(null)
  const loading = ref(false)
  const rememberMe = ref(false)
  const showShake = ref(false)
  const focusedField = ref('')
  const isPageActive = ref(true)
  const loginRequestVersion = ref(0)

  let shakeTimer = null
  let redirectTimer = null

  const loginForm = reactive({
    username: '',
    password: '',
  })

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

  const isFormValid = computed(() => {
    return loginForm.username.length >= 3 && loginForm.password.length >= 6
  })

  const isRequestActive = version => {
    return isPageActive.value && loginRequestVersion.value === version
  }

  const clearShakeTimer = () => {
    if (!shakeTimer) return
    clearTimeout(shakeTimer)
    shakeTimer = null
  }

  const clearRedirectTimer = () => {
    if (!redirectTimer) return
    clearTimeout(redirectTimer)
    redirectTimer = null
  }

  const clearTimers = () => {
    clearShakeTimer()
    clearRedirectTimer()
  }

  const safePush = async target => {
    try {
      await router.push(target)
    } catch (error) {
      const message = String(error?.message || '')
      if (
        error?.name === 'NavigationDuplicated' ||
        message.includes('Avoided redundant navigation')
      ) {
        return
      }
      console.error('route navigation failed:', error)
    }
  }

  const handleInputFocus = field => {
    focusedField.value = field
  }

  const handleInputBlur = field => {
    if (focusedField.value === field) {
      focusedField.value = ''
    }
  }

  const triggerShake = () => {
    showShake.value = true
    clearShakeTimer()
    shakeTimer = setTimeout(() => {
      if (!isPageActive.value) return
      showShake.value = false
      shakeTimer = null
    }, 650)
  }

  const normalizeRedirect = redirectValue => {
    const candidate = Array.isArray(redirectValue) ? redirectValue[0] : redirectValue
    if (typeof candidate !== 'string') return '/'
    if (!candidate.startsWith('/')) return '/'
    if (candidate.startsWith('//')) return '/'
    return candidate
  }

  const handleLogin = async () => {
    if (!loginFormRef.value || loading.value) return

    const version = ++loginRequestVersion.value

    try {
      await loginFormRef.value.validate()
      if (!isRequestActive(version)) return

      loading.value = true

      const response = await authApi.login({
        username: loginForm.username,
        password: loginForm.password,
      })

      if (!isRequestActive(version)) return

      const payload = response?.data || {}
      const expiresInSeconds = Number(payload.expires_in)
      const expiresIn =
        Number.isFinite(expiresInSeconds) && expiresInSeconds > 0
          ? expiresInSeconds * 1000
          : 24 * 60 * 60 * 1000

      authStore.setToken(payload.token, expiresIn)
      if (payload.user) {
        authStore.setUser(payload.user)
      }

      if (rememberMe.value) {
        localStorage.setItem('rememberedUsername', loginForm.username)
      } else {
        localStorage.removeItem('rememberedUsername')
      }

      ElMessage.success({
        message: '登录成功',
        type: 'success',
        duration: 1800,
      })

      const redirect = normalizeRedirect(route.query.redirect)

      clearRedirectTimer()
      redirectTimer = setTimeout(async () => {
        if (!isRequestActive(version)) return
        if (!authStore.isAuthenticated) {
          ElMessage.error('认证状态异常，请重新登录')
          return
        }
        await safePush(redirect)
      }, 500)
    } catch (error) {
      if (!isRequestActive(version)) return
      console.error('Login error:', error)
      triggerShake()
    } finally {
      if (isRequestActive(version)) {
        loading.value = false
      }
    }
  }

  onMounted(() => {
    const rememberedUsername = localStorage.getItem('rememberedUsername')
    if (!rememberedUsername) return
    loginForm.username = rememberedUsername
    rememberMe.value = true
  })

  onUnmounted(() => {
    isPageActive.value = false
    loginRequestVersion.value += 1
    clearTimers()
  })
</script>

<style scoped src="./Login.css"></style>
