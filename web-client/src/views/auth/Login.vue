<template>
  <div class="login-container">
    <div class="login-card">
      <!-- Logo and Title -->
      <div class="login-header">
        <h1 class="font-serif text-4xl font-bold text-foreground mb-2">静心启慧</h1>
        <p class="text-muted-foreground text-base">心有所静，慧有所启</p>
      </div>

      <!-- Login Form -->
      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        class="login-form"
        @submit.prevent="handleLogin"
      >
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="用户名"
            size="large"
            :prefix-icon="User"
            clearable
          />
        </el-form-item>

        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="密码"
            size="large"
            :prefix-icon="Lock"
            show-password
            @keyup.enter="handleLogin"
          />
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            size="large"
            :loading="loading"
            class="login-button"
            @click="handleLogin"
          >
            {{ loading ? '登录中...' : '登录' }}
          </el-button>
        </el-form-item>
      </el-form>

      <!-- Register Link -->
      <div class="register-link">
        <span class="text-muted-foreground">还没有账号？</span>
        <router-link to="/register" class="text-primary hover:text-primary/90 ml-2">
          立即注册
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import { authApi } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const loginFormRef = ref(null)
const loading = ref(false)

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
      ? response.data.expires_in * 1000  // 后端返回秒，转换为毫秒
      : 24 * 60 * 60 * 1000              // 默认 24 小时

    authStore.setToken(response.data.token, expiresIn)
    authStore.setUser(response.data.user)

    ElMessage.success('登录成功')

    // Redirect to the page user was trying to access or home page
    const redirect = route.query.redirect || '/'
    router.push(redirect)
  } catch (error) {
    console.error('Login error:', error)
    // 错误已在 request.js 拦截器中统一处理
    // 这里只需要记录日志即可
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--background) 0%, var(--muted) 100%);
  padding: 1rem;
}

.login-card {
  width: 100%;
  max-width: 420px;
  background: var(--card);
  border-radius: var(--radius-xl);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
  border: 1px solid var(--border);
  padding: 2.5rem;
  transition: all 0.3s ease-in-out;
}

.login-card:hover {
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
  transform: translateY(-2px);
}

.login-header {
  text-align: center;
  margin-bottom: 2rem;
}

.login-form {
  margin-bottom: 1.5rem;
}

.login-button {
  width: 100%;
  height: 48px;
  font-size: 1rem;
  font-weight: 500;
  transition: all 0.3s ease-in-out;
}

.login-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(90, 125, 110, 0.3);
}

.register-link {
  text-align: center;
  font-size: 0.875rem;
}

/* 响应式 */
@media (max-width: 640px) {
  .login-card {
    padding: 2rem 1.5rem;
    transition: box-shadow 0.3s ease-in-out;
  }
}


.login-card:hover {
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
}

.login-header {
  text-align: center;
  margin-bottom: 2.5rem;
}

.login-form {
  margin-bottom: 1.5rem;
}

.login-button {
  width: 100%;
  font-weight: 500;
  transition: all 0.3s ease-in-out;
}

.login-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(90, 125, 110, 0.3);
}

.register-link {
  text-align: center;
  font-size: 0.875rem;
}

.register-link a {
  color: var(--color-primary);
  transition: color 0.3s ease-in-out;
}

.register-link a:hover {
  color: var(--color-primary);
  opacity: 0.9;
}

/* Responsive design */
@media (max-width: 640px) {
  .login-card {
    padding: 2rem 1.5rem;
  }

  .login-header h1 {
    font-size: 2rem;
  }
}
</style>
