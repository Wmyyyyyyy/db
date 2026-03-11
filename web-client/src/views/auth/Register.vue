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
          <div style="display: flex; gap: 10px; width: 100%">
            <el-input
              v-model="registerForm.verificationCode"
              placeholder="邮箱验证码"
              size="large"
              :prefix-icon="Lock"
              clearable
              style="flex: 1"
            />
            <el-button
              type="primary"
              size="large"
              :disabled="countdown > 0 || !registerForm.email"
              :loading="sendingCode"
              style="width: 160px; flex-shrink: 0"
              @click="sendVerificationCode"
            >
              {{ countdown > 0 ? `${countdown}秒后重试` : '发送验证码' }}
            </el-button>
          </div>
          <div v-if="codeExpiryMinutes > 0" class="code-expiry-hint">
            验证码有效期：{{ codeExpiryMinutes }} 分钟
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
  import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
  import { useRouter } from 'vue-router'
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
  const isPageActive = ref(true)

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
  const codeExpiryMinutes = ref(0)

  const requestVersion = {
    policy: 0,
    sendCode: 0,
    register: 0,
  }

  let countdownTimer = null
  let redirectTimer = null

  const isRequestActive = (key, version) => isPageActive.value && requestVersion[key] === version

  const invalidateRequests = () => {
    Object.keys(requestVersion).forEach(key => {
      requestVersion[key] += 1
    })
  }

  const clearCountdownTimer = () => {
    if (!countdownTimer) return
    clearInterval(countdownTimer)
    countdownTimer = null
  }

  const clearRedirectTimer = () => {
    if (!redirectTimer) return
    clearTimeout(redirectTimer)
    redirectTimer = null
  }

  const clearTimers = () => {
    clearCountdownTimer()
    clearRedirectTimer()
  }

  const safePush = async target => {
    try {
      await router.push(target)
    } catch (error) {
      const message = String(error?.message || '')
      const isDuplicated =
        error?.name === 'NavigationDuplicated' || message.includes('Avoided redundant navigation')
      if (!isDuplicated) {
        console.error('route navigation failed:', error)
      }
    }
  }

  const passwordStrength = computed(() => {
    return validatePasswordStrength(registerForm.password, passwordPolicy.value)
  })

  const passwordPlaceholder = computed(() => {
    if (!passwordPolicy.value) return '密码（至少 8 个字符）'
    const { min_length, min_types } = passwordPolicy.value
    return `密码（至少 ${min_length} 个字符，需包含字母、数字、符号中的 ${min_types} 种）`
  })

  const loadPasswordPolicy = async () => {
    const version = ++requestVersion.policy

    try {
      const response = await authApi.getPasswordPolicy()
      if (!isRequestActive('policy', version)) return

      const raw = response?.data
      const policy = raw && raw.data ? raw.data : raw
      if (policy && typeof policy === 'object') {
        passwordPolicy.value = policy
      }
    } catch (error) {
      if (!isRequestActive('policy', version)) return
      console.warn('Failed to load password policy, using defaults:', error)
    }
  }

  const handlePasswordInput = value => {
    const converted = convertChineseToEnglishSymbols(value)
    if (converted !== value) {
      registerForm.password = converted
      ElMessage.info('已自动将中文符号转换为英文符号')
    }
  }

  const handleConfirmPasswordInput = value => {
    const converted = convertChineseToEnglishSymbols(value)
    if (converted !== value) {
      registerForm.confirmPassword = converted
      ElMessage.info('已自动将中文符号转换为英文符号')
    }
  }

  const validatePassword = (_rule, value, callback) => {
    const result = validatePasswordStrength(value, passwordPolicy.value)
    if (!result.isValid) {
      callback(new Error(result.message))
      return
    }
    callback()
  }

  const validateConfirmPassword = (_rule, value, callback) => {
    if (value === '') {
      callback(new Error('请再次输入密码'))
      return
    }

    if (value !== registerForm.password) {
      callback(new Error('两次输入的密码不一致'))
      return
    }

    callback()
  }

  const validateEmail = (_rule, value, callback) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (value === '') {
      callback(new Error('请输入邮箱地址'))
      return
    }

    if (!emailRegex.test(value)) {
      callback(new Error('请输入有效的邮箱地址'))
      return
    }

    callback()
  }

  const validateUsername = (_rule, value, callback) => {
    const usernameRegex = /^[a-zA-Z0-9_]+$/

    if (value === '') {
      callback(new Error('请输入用户名'))
      return
    }

    if (value.length < 3 || value.length > 50) {
      callback(new Error('用户名长度在 3 到 50 个字符'))
      return
    }

    if (!usernameRegex.test(value)) {
      callback(new Error('用户名只允许字母、数字和下划线'))
      return
    }

    callback()
  }

  const registerRules = {
    username: [{ required: true, validator: validateUsername, trigger: 'blur' }],
    realName: [{ required: true, message: '请填写真实姓名', trigger: 'blur' }],
    email: [{ required: true, validator: validateEmail, trigger: 'blur' }],
    verificationCode: [{ required: true, message: '请输入验证码', trigger: 'blur' }],
    password: [{ required: true, validator: validatePassword, trigger: 'blur' }],
    confirmPassword: [{ required: true, validator: validateConfirmPassword, trigger: 'blur' }],
  }

  const startCountdown = seconds => {
    countdown.value = seconds
    clearCountdownTimer()

    countdownTimer = setInterval(() => {
      if (!isPageActive.value) {
        clearCountdownTimer()
        return
      }

      countdown.value -= 1
      if (countdown.value <= 0) {
        countdown.value = 0
        clearCountdownTimer()
      }
    }, 1000)
  }

  const sendVerificationCode = async () => {
    if (sendingCode.value || countdown.value > 0) return

    const email = registerForm.email
    if (!email) {
      ElMessage.warning('请先输入邮箱地址')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      ElMessage.warning('请输入有效的邮箱地址')
      return
    }

    const version = ++requestVersion.sendCode

    try {
      sendingCode.value = true
      await authApi.sendVerificationCode({
        email,
        purpose: 'register',
      })

      if (!isRequestActive('sendCode', version)) return

      ElMessage.success('验证码已发送，有效期10分钟，请注意查收')
      startCountdown(60)
      codeExpiryMinutes.value = 10
    } catch (error) {
      if (!isRequestActive('sendCode', version)) return
      console.error('Send verification code error:', error)

      const status = error?.response?.status
      const message = error?.response?.data?.message || '发送验证码失败，请稍后重试'

      if (status === 429) {
        ElMessage.warning('请求过于频繁，请稍后再试')
        startCountdown(60)
      } else {
        ElMessage.error(message)
      }
    } finally {
      if (isRequestActive('sendCode', version)) {
        sendingCode.value = false
      }
    }
  }

  const applyRegisterAuthData = response => {
    const token = response?.data?.token
    const user = response?.data?.user

    if (token) {
      authStore.setToken(token)
    }
    if (user) {
      authStore.setUser(user)
    }
  }

  const scheduleRegisterRedirect = version => {
    clearRedirectTimer()
    redirectTimer = setTimeout(async () => {
      if (!isRequestActive('register', version)) return
      await safePush('/')
    }, 500)
  }

  const resolveRegisterErrorMessage = error => {
    const errors = error?.response?.data?.errors
    if (errors && typeof errors === 'object') {
      const firstError = Object.values(errors)[0]
      return Array.isArray(firstError) ? firstError[0] : firstError
    }

    const message = error?.response?.data?.message
    if (typeof message === 'string') {
      return message
    }

    return '注册失败，请稍后重试'
  }

  const handleRegister = async () => {
    if (!registerFormRef.value || loading.value) return

    try {
      await registerFormRef.value.validate()
    } catch {
      return
    }

    const version = ++requestVersion.register

    try {
      loading.value = true

      const response = await authApi.register({
        username: registerForm.username,
        real_name: registerForm.realName,
        email: registerForm.email,
        verification_code: registerForm.verificationCode,
        password: registerForm.password,
      })

      if (!isRequestActive('register', version)) return

      ElMessage.success('注册成功，正在自动登录')
      applyRegisterAuthData(response)
      scheduleRegisterRedirect(version)
    } catch (error) {
      if (!isRequestActive('register', version)) return
      console.error('Register error:', error)
      ElMessage.error(resolveRegisterErrorMessage(error))
    } finally {
      if (isRequestActive('register', version)) {
        loading.value = false
      }
    }
  }

  onMounted(() => {
    loadPasswordPolicy()
  })

  onUnmounted(() => {
    isPageActive.value = false
    invalidateRequests()
    clearTimers()
  })
</script>

<style scoped src="./Register.css"></style>
