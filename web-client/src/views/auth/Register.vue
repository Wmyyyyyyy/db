<template>
  <div class="register-container">
    <div class="register-card">
      <!-- Logo and Title -->
      <div class="register-header">
        <h1 class="font-serif text-4xl font-bold text-foreground mb-2">静心启慧</h1>
        <p class="text-muted-foreground text-base">加入我们，开启智慧之旅</p>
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

        <el-form-item prop="realName">
          <el-input
            v-model="registerForm.realName"
            placeholder="姓名(为了安全，请您填写真实姓名)"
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

        <el-form-item prop="verificationCode">
          <div style="display: flex; gap: 10px; width: 100%;">
            <el-input
              v-model="registerForm.verificationCode"
              placeholder="邮箱验证码"
              size="large"
              :prefix-icon="Lock"
              clearable
              style="flex: 1;"
            />
            <el-button
              type="primary"
              size="large"
              :disabled="countdown > 0 || !registerForm.email"
              :loading="sendingCode"
              style="width: 140px; flex-shrink: 0;"
              @click="sendVerificationCode"
            >
              {{ countdown > 0 ? `${countdown}秒后重试` : '发送验证码' }}
            </el-button>
          </div>
        </el-form-item>

        <el-form-item prop="password">
          <el-input
            v-model="registerForm.password"
            type="password"
            :placeholder="passwordPlaceholder"
            size="large"
            :prefix-icon="Lock"
            show-password
            @input="handlePasswordInput"
          />
          <div v-if="registerForm.password && passwordStrength.isValid" class="password-strength">
            <div class="strength-bar">
              <div
                class="strength-fill"
                :class="`strength-${passwordStrength.score}`"
                :style="{ width: `${passwordStrength.score * 25}%` }"
              ></div>
            </div>
            <span class="strength-text" :class="`text-${passwordStrength.score}`">
              {{ passwordStrength.message }}
            </span>
          </div>
        </el-form-item>

        <el-form-item prop="confirmPassword">
          <el-input
            v-model="registerForm.confirmPassword"
            type="password"
            placeholder="确认密码"
            size="large"
            :prefix-icon="Lock"
            show-password
            @input="handleConfirmPasswordInput"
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
        <span class="text-muted-foreground">已有账号？</span>
        <router-link to="/login" class="text-primary hover:text-primary/90 ml-2">
          立即登录
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { ElMessage } from 'element-plus'
import { User, Lock, Message } from '@element-plus/icons-vue'
import { authApi } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'
import { validatePasswordStrength, convertChineseToEnglishSymbols } from '@/utils/text'

const router = useRouter()
const authStore = useAuthStore()

const registerFormRef = ref(null)
const loading = ref(false)
const passwordPolicy = ref(null)

const registerForm = reactive({
  username: '',
  realName: '',
  email: '',
  verificationCode: '',
  password: '',
  confirmPassword: '',
})

const countdown = ref(0)
const sendingCode = ref(false)
let countdownTimer = null

const passwordStrength = computed(() => {
  return validatePasswordStrength(registerForm.password, passwordPolicy.value)
})

const passwordPlaceholder = computed(() => {
  if (!passwordPolicy.value) return '密码（至少6个字符）'
  const { min_length, min_types } = passwordPolicy.value
  return `密码（至少${min_length}个字符，需包含字母、数字、符号中的${min_types}种）`
})

const loadPasswordPolicy = async () => {
  try {
    // 不走全局 request 封装，直接调用公开密码策略接口
    const response = await axios.get('/api/v1/admin/password-policy/')
    if (response?.data) {
      // 兼容后端两种返回结构：
      // 1) 直接返回策略对象
      // 2) 包裹在 { code, message, data } 中
      const raw = response.data
      const policy = raw && raw.data ? raw.data : raw
      if (policy && typeof policy === 'object') {
        passwordPolicy.value = policy
      }
    }
  } catch (error) {
    // 接口不可用时，静默使用前端默认策略
    console.warn('Failed to load password policy, using defaults:', error)
  }
}

onMounted(() => {
  loadPasswordPolicy()
})

const handlePasswordInput = (value) => {
  const converted = convertChineseToEnglishSymbols(value)
  if (converted !== value) {
    registerForm.password = converted
    ElMessage.info('已自动将中文符号转换为英文符号')
  }
}

const handleConfirmPasswordInput = (value) => {
  const converted = convertChineseToEnglishSymbols(value)
  if (converted !== value) {
    registerForm.confirmPassword = converted
    ElMessage.info('已自动将中文符号转换为英文符号')
  }
}

const validatePassword = (rule, value, callback) => {
  const result = validatePasswordStrength(value, passwordPolicy.value)
  if (!result.isValid) {
    callback(new Error(result.message))
  } else {
    callback()
  }
}

const validateConfirmPassword = (rule, value, callback) => {
  if (value === '') {
    callback(new Error('请再次输入密码'))
  } else if (value !== registerForm.password) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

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

const registerRules = {
  username: [{ required: true, validator: validateUsername, trigger: 'blur' }],
  realName: [{ required: true, message: '请填写真实姓名', trigger: 'blur' }],
  email: [{ required: true, validator: validateEmail, trigger: 'blur' }],
  verificationCode: [{ required: true, message: '请输入验证码', trigger: 'blur' }],
  password: [{ required: true, validator: validatePassword, trigger: 'blur' }],
  confirmPassword: [{ required: true, validator: validateConfirmPassword, trigger: 'blur' }],
}

// Send verification code
const sendVerificationCode = async () => {
  if (!registerForm.email) {
    ElMessage.warning('请先输入邮箱地址')
    return
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(registerForm.email)) {
    ElMessage.warning('请输入有效的邮箱地址')
    return
  }

  try {
    sendingCode.value = true
    await authApi.sendVerificationCode({
      email: registerForm.email,
      purpose: 'register',
    })
    ElMessage.success('验证码已发送，请查收邮箱')

    // Start countdown
    countdown.value = 60
    countdownTimer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        clearInterval(countdownTimer)
        countdownTimer = null
      }
    }, 1000)
  } catch (error) {
    console.error('Send verification code error:', error)
    if (error.response?.data?.message) {
      ElMessage.error(error.response.data.message)
    } else {
      ElMessage.error('发送验证码失败，请稍后重试')
    }
  } finally {
    sendingCode.value = false
  }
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
      real_name: registerForm.realName,
      email: registerForm.email,
      verification_code: registerForm.verificationCode,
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
    // 只处理 API 错误，表单验证错误会自动显示在输入框下方
    if (error.response?.data?.errors) {
      const errors = error.response.data.errors
      const firstError = Object.values(errors)[0]
      ElMessage.error(Array.isArray(firstError) ? firstError[0] : firstError)
    } else if (error.response?.data?.message && typeof error.response.data.message === 'string') {
      ElMessage.error(error.response.data.message)
    }
    // 表单验证错误不显示 ElMessage，因为已经显示在输入框下方了
    // 其他错误也不显示，因为 request.js 会统一处理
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
    background: linear-gradient(135deg, var(--background) 0%, var(--muted) 100%);
    padding: 1rem;
  }

  .register-card {
    width: 100%;
    max-width: 420px;
    background: var(--card);
    border-radius: var(--radius-xl);
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
    border: 1px solid var(--border);
    padding: 3rem 2.5rem;
    transition: all 0.3s ease-in-out;
  }

  .register-card:hover {
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
    transform: translateY(-2px);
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
    height: 48px;
    font-size: 1rem;
    font-weight: 500;
    transition: all 0.3s ease-in-out;
  }

  .register-button:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(90, 125, 110, 0.3);
  }

  .login-link {
    text-align: center;
    font-size: 0.875rem;
  }

  .password-strength {
    margin-top: 8px;
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .strength-bar {
    flex: 1;
    height: 4px;
    background-color: var(--muted);
    border-radius: 2px;
    overflow: hidden;
  }

  .strength-fill {
    height: 100%;
    transition: width 0.3s ease, background-color 0.3s ease;
    border-radius: 2px;
  }

  .strength-1 {
    background-color: #f56c6c;
  }

  .strength-2 {
    background-color: #e6a23c;
  }

  .strength-3 {
    background-color: #67c23a;
  }

  .strength-4 {
    background-color: #409eff;
  }

  .strength-text {
    font-size: 12px;
    white-space: nowrap;
  }

  .text-1 {
    color: #f56c6c;
  }

  .text-2 {
    color: #e6a23c;
  }

  .text-3 {
    color: #67c23a;
  }

  .text-4 {
    color: #409eff;
  }

  @media (max-width: 767px) {
    .register-card {
      padding: 2rem 1.5rem;
    }

    .register-header h1 {
      font-size: 2rem;
    }
  }
</style>
