<template>
  <div class="register-container">
    <div class="register-card">
      <!-- Logo and Title -->
      <div class="register-header">
        <h1 class="font-serif text-4xl font-bold text-slate-800 mb-2">静心启慧</h1>
        <p class="text-slate-600 text-base">加入我们，开启智慧之旅</p>
      </div>

      <!-- Register Form -->
      <el-form
        ref="registerFormRef"
        :model="registerForm"
        :rules="registerRules"
        class="register-form"
        @submit.prevent="handleRegister"
      >
        <el-form-item prop="username">
          <el-input
            v-model="registerForm.username"
            placeholder="用户名（3-50个字符）"
            size="large"
            :prefix-icon="User"
            clearable
          />
        </el-form-item>

        <el-form-item prop="email">
          <el-input
            v-model="registerForm.email"
            placeholder="邮箱地址"
            size="large"
            :prefix-icon="Message"
            clearable
          />
        </el-form-item>

        <el-form-item prop="password">
          <el-input
            v-model="registerForm.password"
            type="password"
            placeholder="密码（至少6个字符）"
            size="large"
            :prefix-icon="Lock"
            show-password
          />
        </el-form-item>

        <el-form-item prop="confirmPassword">
          <el-input
            v-model="registerForm.confirmPassword"
            type="password"
            placeholder="确认密码"
            size="large"
            :prefix-icon="Lock"
            show-password
            @keyup.enter="handleRegister"
          />
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            size="large"
            :loading="loading"
            class="register-button"
            @click="handleRegister"
          >
            {{ loading ? '注册中...' : '注册' }}
          </el-button>
        </el-form-item>
      </el-form>

      <!-- Login Link -->
      <div class="login-link">
        <span class="text-slate-600">已有账号？</span>
        <router-link to="/login" class="text-blue-500 hover:text-blue-600 ml-2">
          立即登录
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Message } from '@element-plus/icons-vue'
import { authApi } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const registerFormRef = ref(null)
const loading = ref(false)

// Register form data
const registerForm = reactive({
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
})

// Custom validator for confirm password
const validateConfirmPassword = (rule, value, callback) => {
  if (value === '') {
    callback(new Error('请再次输入密码'))
  } else if (value !== registerForm.password) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

// Custom validator for email
const validateEmail = (rule, value, callback) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (value === '') {
    callback(new Error('请输入邮箱地址'))
  } else if (!emailRegex.test(value)) {
    callback(new Error('请输入有效的邮箱地址'))
  } else {
    callback()
  }
}

// Custom validator for username
const validateUsername = (rule, value, callback) => {
  const usernameRegex = /^[a-zA-Z0-9_]+$/
  if (value === '') {
    callback(new Error('请输入用户名'))
  } else if (value.length < 3 || value.length > 50) {
    callback(new Error('用户名长度在 3 到 50 个字符'))
  } else if (!usernameRegex.test(value)) {
    callback(new Error('用户名只能包含字母、数字和下划线'))
  } else {
    callback()
  }
}

// Form validation rules
const registerRules = {
  username: [
    { required: true, validator: validateUsername, trigger: 'blur' },
  ],
  email: [
    { required: true, validator: validateEmail, trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少 6 个字符', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, validator: validateConfirmPassword, trigger: 'blur' },
  ],
}

// Handle register
const handleRegister = async () => {
  if (!registerFormRef.value) return

  try {
    // Validate form
    await registerFormRef.value.validate()

    loading.value = true

    // Call register API
    const response = await authApi.register({
      username: registerForm.username,
      email: registerForm.email,
      password: registerForm.password,
    })

    ElMessage.success('注册成功，正在自动登录...')

    // Auto login: save token and user info
    authStore.setToken(response.data.token)
    authStore.setUser(response.data.user)

    // Redirect to home page
    setTimeout(() => {
      router.push('/')
    }, 500)
  } catch (error) {
    console.error('Register error:', error)
    if (error.response?.data?.message) {
      ElMessage.error(error.response.data.message)
    } else if (error.response?.data?.errors) {
      // Handle field-specific errors
      const errors = error.response.data.errors
      const firstError = Object.values(errors)[0]
      ElMessage.error(Array.isArray(firstError) ? firstError[0] : firstError)
    } else {
      ElMessage.error('注册失败，请稍后重试')
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.register-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
  padding: 1rem;
}

.register-card {
  width: 100%;
  max-width: 420px;
  background: white;
  border-radius: 1rem;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  padding: 3rem 2.5rem;
}

.register-header {
  text-align: center;
  margin-bottom: 2.5rem;
}

.register-form {
  margin-bottom: 1.5rem;
}

.register-button {
  width: 100%;
  font-weight: 500;
  transition: all 0.2s;
}

.login-link {
  text-align: center;
  font-size: 0.875rem;
}

/* Responsive design */
@media (max-width: 640px) {
  .register-card {
    padding: 2rem 1.5rem;
  }

  .register-header h1 {
    font-size: 2rem;
  }
}
</style>
