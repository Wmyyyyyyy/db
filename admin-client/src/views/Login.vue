<template>
  <div class="login-container">
    <el-card class="login-card">
      <div class="login-header">
        <h2>静心启慧</h2>
        <p class="subtitle">后台管理系统</p>
      </div>
      
      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        class="login-form"
        @keyup.enter="handleLogin"
      >
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="请输入管理员用户名"
            prefix-icon="User"
            size="large"
            clearable
          />
        </el-form-item>
        
        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            prefix-icon="Lock"
            size="large"
            show-password
            clearable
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
      
      <div class="login-footer">
        <p class="tip">仅限管理员登录</p>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAdminStore } from '@/stores/admin'
import adminAuthAPI from '@/api/admin/auth'

const router = useRouter()
const route = useRoute()
const adminStore = useAdminStore()

// Form ref
const loginFormRef = ref(null)

// Loading state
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

/**
 * Handle login
 */
const handleLogin = async () => {
  if (!loginFormRef.value) return
  
  try {
    // Validate form
    await loginFormRef.value.validate()
    
    loading.value = true
    
    // Call login API
    const response = await adminAuthAPI.login({
      username: loginForm.username,
      password: loginForm.password,
    })
    
    if (response.code === 200) {
      const { user, token } = response.data
      
      // Check if user is admin
      if (user.role !== 'admin') {
        ElMessage.error('无权限访问，需要管理员权限')
        return
      }
      
      // Save token and user info
      adminStore.setToken(token)
      adminStore.setAdminUser(user)
      
      ElMessage.success('登录成功')
      
      // Redirect to dashboard or previous page
      const redirect = route.query.redirect || '/dashboard'
      router.push(redirect)
    } else {
      ElMessage.error(response.message || '登录失败')
    }
  } catch (error) {
    console.error('Login error:', error)
    if (error.response?.data?.message) {
      ElMessage.error(error.response.data.message)
    } else if (error instanceof Error) {
      // Validation error
      console.log('Validation failed')
    } else {
      ElMessage.error('登录失败，请稍后重试')
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.login-card {
  width: 100%;
  max-width: 420px;
  padding: 20px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  border-radius: 12px;
}

.login-header {
  text-align: center;
  margin-bottom: 32px;
}

.login-header h2 {
  font-size: 28px;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 8px 0;
  font-family: 'Noto Serif TC', serif;
}

.login-header .subtitle {
  font-size: 16px;
  color: #64748b;
  margin: 0;
}

.login-form {
  margin-top: 24px;
}

.login-form :deep(.el-form-item) {
  margin-bottom: 24px;
}

.login-button {
  width: 100%;
  height: 44px;
  font-size: 16px;
  font-weight: 500;
}

.login-footer {
  margin-top: 24px;
  text-align: center;
}

.login-footer .tip {
  font-size: 14px;
  color: #94a3b8;
  margin: 0;
}

/* Responsive */
@media (max-width: 640px) {
  .login-card {
    padding: 16px;
  }
  
  .login-header h2 {
    font-size: 24px;
  }
  
  .login-header .subtitle {
    font-size: 14px;
  }
}
</style>
