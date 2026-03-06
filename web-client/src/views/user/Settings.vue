<template>
  <div class="settings-page min-h-screen bg-background pt-16">
    <div class="container-responsive py-6 md:py-8">
      <!-- 页面标题 -->
      <div class="mb-6">
        <h1 class="text-3xl font-semibold font-serif text-slate-800">个人设置</h1>
      </div>

      <!-- 基本信息卡片 -->
      <div
        class="bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8 transition-shadow duration-300 ease-in-out hover:shadow-lg mb-6"
      >
        <!-- 加载状态 -->
        <div v-if="loading" class="flex justify-center py-10">
          <el-icon class="is-loading text-2xl text-primary">
            <Loading />
          </el-icon>
        </div>

        <!-- 设置表单 -->
        <el-form
          v-else
          ref="formRef"
          :model="formData"
          :rules="rules"
          label-width="100px"
          label-position="left"
          class="settings-form"
        >
          <!-- 头像上传 -->
          <el-form-item label="头像">
            <div class="flex items-center gap-6">
              <!-- 使用封装好的 UserAvatar 组件 -->
              <UserAvatar
                :user="{
                  username: formData.username,
                  nickname: formData.nickname,
                  avatar_url: formData.avatar_url,
                }"
                size="2xl"
                bordered
                border-color="blue-200"
              />
              <div>
                <el-upload
                  :action="uploadUrl"
                  :headers="uploadHeaders"
                  :show-file-list="false"
                  :before-upload="beforeAvatarUpload"
                  :on-success="handleAvatarSuccess"
                  :on-error="handleAvatarError"
                  :http-request="customUpload"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                >
                  <el-button type="primary" :loading="uploading">
                    <el-icon class="mr-1"><Upload /></el-icon>
                    上传头像
                  </el-button>
                </el-upload>
                <div class="text-xs text-slate-500 mt-2">
                  支持 JPG、PNG、GIF、WebP 格式，大小不超过 5MB
                </div>
              </div>
            </div>
          </el-form-item>

          <!-- 用户名（只读） -->
          <el-form-item label="用户名">
            <el-input v-model="formData.username" disabled />
            <div class="text-xs text-slate-500 mt-1">用户名不可修改</div>
          </el-form-item>

          <!-- 真实姓名 -->
          <el-form-item label="真实姓名" prop="real_name">
            <el-input
              v-model="formData.real_name"
              placeholder="请输入真实姓名"
              maxlength="100"
              show-word-limit
            />
          </el-form-item>

          <!-- 邮箱（只读） -->
          <el-form-item label="邮箱">
            <el-input v-model="formData.email" disabled />
            <div class="text-xs text-slate-500 mt-1">邮箱不可修改</div>
          </el-form-item>

          <!-- 昵称 -->
          <el-form-item label="昵称" prop="nickname">
            <el-input
              v-model="formData.nickname"
              placeholder="请输入昵称"
              maxlength="50"
              show-word-limit
            />
          </el-form-item>

          <!-- 个人简介 -->
          <el-form-item label="个人简介" prop="bio">
            <el-input
              v-model="formData.bio"
              type="textarea"
              :rows="5"
              placeholder="介绍一下自己吧..."
              maxlength="500"
              show-word-limit
            />
          </el-form-item>

          <!-- 注册时间 -->
          <el-form-item label="注册时间">
            <div class="text-slate-500">{{ formatDate(formData.created_at) }}</div>
          </el-form-item>

          <!-- 操作按钮 -->
          <el-form-item>
            <div class="flex gap-4">
              <el-button type="primary" @click="handleSubmit" :loading="submitting">
                保存修改
              </el-button>
              <el-button @click="handleCancel">取消</el-button>
            </div>
          </el-form-item>
        </el-form>
      </div>

      <!-- 安全设置卡片 -->
      <div
        class="bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8 transition-shadow duration-300 ease-in-out hover:shadow-lg"
      >
        <h2 class="text-2xl font-semibold font-serif text-slate-800 mb-6">安全设置</h2>

        <div class="space-y-4">
          <!-- 登录设备管理 -->
          <div
            class="flex items-center justify-between p-4 rounded-lg border border-slate-200 hover:border-primary hover:bg-secondary/50 transition-all duration-300 cursor-pointer"
            @click="goToSessions"
          >
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <el-icon :size="20" class="text-primary">
                  <Monitor />
                </el-icon>
              </div>
              <div>
                <div class="font-medium text-slate-800">登录设备管理</div>
                <div class="text-sm text-slate-500">查看和管理您的登录设备</div>
              </div>
            </div>
            <el-icon class="text-slate-400">
              <ArrowRight />
            </el-icon>
          </div>

          <!-- 退出登录 -->
          <div
            class="flex items-center justify-between p-4 rounded-lg border border-slate-200 hover:border-destructive hover:bg-destructive/5 transition-all duration-300 cursor-pointer"
            @click="handleLogout"
          >
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center">
                <el-icon :size="20" class="text-destructive">
                  <SwitchButton />
                </el-icon>
              </div>
              <div>
                <div class="font-medium text-slate-800">退出登录</div>
                <div class="text-sm text-slate-500">安全退出当前账号</div>
              </div>
            </div>
            <el-icon class="text-slate-400">
              <ArrowRight />
            </el-icon>
          </div>

          <!-- 账号注销 -->
          <div
            class="flex items-center justify-between p-4 rounded-lg border border-destructive/30 hover:border-destructive hover:bg-destructive/10 transition-all duration-300 cursor-pointer"
            @click="goToAccountDeletion"
          >
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-lg bg-destructive/20 flex items-center justify-center">
                <el-icon :size="20" class="text-destructive">
                  <Delete />
                </el-icon>
              </div>
              <div>
                <div class="font-medium text-destructive">注销账号</div>
                <div class="text-sm text-destructive/80">永久删除账号，此操作不可逆</div>
              </div>
            </div>
            <el-icon class="text-destructive/60">
              <ArrowRight />
            </el-icon>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Upload, Loading, Monitor, ArrowRight, SwitchButton, Delete } from '@element-plus/icons-vue'
import { userApi } from '@/api/user'
import { useAuthStore } from '@/stores/auth'
import { useUserStore } from '@/stores/user'
import UserAvatar from '@/components/common/UserAvatar.vue'
import { isSuccess, getData } from '@/utils/response'

const router = useRouter()
const authStore = useAuthStore()
const userStore = useUserStore()

// 状态
const loading = ref(true)
const submitting = ref(false)
const uploading = ref(false)
const formRef = ref(null)

// 表单数据
const formData = reactive({
  username: '',
  email: '',
  real_name: '',
  nickname: '',
  bio: '',
  avatar_url: '',
  created_at: '',
})

// 原始数据（用于取消时恢复）
const originalData = reactive({})

// 上传配置
const uploadUrl = ref(import.meta.env.VITE_API_BASE_URL + '/upload/image/')
const uploadHeaders = computed(() => ({
  Authorization: authStore.token ? `Bearer ${authStore.token}` : '',
}))

// 表单验证规则
const rules = {
  real_name: [{ max: 100, message: '真实姓名长度不能超过100个字符', trigger: 'blur' }],
  nickname: [{ max: 50, message: '昵称长度不能超过50个字符', trigger: 'blur' }],
  bio: [{ max: 500, message: '个人简介长度不能超过500个字符', trigger: 'blur' }],
}

// 格式化日期
const formatDate = dateString => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

// 加载用户信息
const loadUserInfo = async () => {
  try {
    loading.value = true
    const response = await userApi.getCurrentUser()

    if (!isSuccess(response)) {
      throw new Error(response.message || '加载用户信息失败')
    }

    const userData = getData(response)

    // 更新表单数据
    Object.assign(formData, {
      username: userData.username,
      email: userData.email,
      real_name: userData.real_name || '',
      nickname: userData.nickname || '',
      bio: userData.bio || '',
      avatar_url: userData.avatar_url || '',
      created_at: userData.created_at,
    })

    // 保存原始数据
    Object.assign(originalData, formData)

    // 更新store
    userStore.setProfile(userData)
  } catch (error) {
    console.error('加载用户信息失败:', error)
    ElMessage.error(error.message || '加载用户信息失败')
  } finally {
    loading.value = false
  }
}

// 自定义上传方法
const customUpload = async options => {
  const { file } = options

  try {
    uploading.value = true

    // 创建 FormData
    const uploadFormData = new FormData()
    uploadFormData.append('file', file)

    // 调用头像上传 API
    const response = await userApi.uploadAvatar(uploadFormData)

    if (isSuccess(response)) {
      const data = getData(response)

      // 更新本地表单数据
      formData.avatar_url = data.avatar_url

      // 更新 userStore
      userStore.setProfile({
        ...userStore.profile,
        avatar_url: data.avatar_url,
      })

      // 更新 authStore 中的用户信息（使用 setUser 方法确保响应式更新）
      if (authStore.user) {
        authStore.setUser({
          ...authStore.user,
          avatar_url: data.avatar_url,
        })
      }

      ElMessage.success('头像上传成功')

      // 重新加载用户信息以确保数据同步
      await loadUserInfo()
    } else {
      throw new Error(response.message || '头像上传失败')
    }
  } catch (error) {
    console.error('头像上传失败:', error)
    ElMessage.error(error.message || '头像上传失败')
  } finally {
    uploading.value = false
  }
}

// 头像上传前验证
const beforeAvatarUpload = file => {
  const isImage = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)
  const isLt5M = file.size / 1024 / 1024 < 5

  if (!isImage) {
    ElMessage.error('只能上传 JPG、PNG、GIF、WebP 格式的图片')
    return false
  }
  if (!isLt5M) {
    ElMessage.error('图片大小不能超过 5MB')
    return false
  }

  return true
}

// 头像上传成功（保留用于兼容，但实际使用 customUpload）
const handleAvatarSuccess = async () => {
  // 这个方法在使用 http-request 时不会被调用
  // 保留是为了向后兼容
}

// 头像上传失败
const handleAvatarError = error => {
  uploading.value = false
  console.error('头像上传失败:', error)
  ElMessage.error('头像上传失败，请重试')
}

// 提交表单
const handleSubmit = async () => {
  try {
    // 验证表单
    await formRef.value.validate()

    submitting.value = true

    // 只提交修改的字段
    const updateData = {
      real_name: formData.real_name,
      nickname: formData.nickname,
      bio: formData.bio,
    }

    const response = await userApi.updateProfile(updateData)

    if (!isSuccess(response)) {
      throw new Error(response.message || '保存失败')
    }

    // 更新原始数据
    Object.assign(originalData, formData)

    // 更新store
    userStore.setProfile({
      ...userStore.profile,
      ...updateData,
    })

    // 更新authStore中的用户信息
    if (authStore.user) {
      authStore.setUser({
        ...authStore.user,
        real_name: formData.real_name,
        nickname: formData.nickname,
      })
    }

    ElMessage.success('保存成功')
  } catch (error) {
    if (error.errors) {
      // 表单验证错误
      return
    }
    console.error('保存失败:', error)
    ElMessage.error(error.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

// 取消修改
const handleCancel = () => {
  // 恢复原始数据
  Object.assign(formData, originalData)

  // 返回上一页或个人主页
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push({ name: 'Profile', params: { id: authStore.user.id } })
  }
}

// 跳转到会话管理页面
const goToSessions = () => {
  router.push({ name: 'Sessions' })
}

// 退出登录
const handleLogout = async () => {
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      confirmButtonText: '退出',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await authStore.logout()
    ElMessage.success('退出登录成功')
    router.push({ name: 'Login' })
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('退出登录失败')
    }
  }
}

// 跳转到账号注销页面
const goToAccountDeletion = () => {
  router.push({ name: 'AccountDeletion' })
}

// 组件挂载
onMounted(async () => {
  // 确保用户信息已加载
  if (!authStore.user && authStore.token) {
    await authStore.fetchCurrentUser()
  }

  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    router.push({ name: 'Login' })
    return
  }

  loadUserInfo()
})
</script>

<style scoped>
.settings-form :deep(.el-form-item__label) {
  font-weight: 500;
  color: #64748b;
}

.settings-form :deep(.el-input__inner),
.settings-form :deep(.el-textarea__inner) {
  border-color: #e2e8f0;
  transition: border-color 0.3s ease-in-out;
}

.settings-form :deep(.el-input__inner:focus),
.settings-form :deep(.el-textarea__inner:focus) {
  border-color: var(--color-primary);
}

.settings-form :deep(.el-input.is-disabled .el-input__inner) {
  background-color: #f1f5f9;
  color: #94a3b8;
}

.settings-form :deep(.el-form-item) {
  margin-bottom: 20px;
}

.settings-form :deep(.el-button--primary) {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
}

.settings-form :deep(.el-button--primary:hover) {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
  opacity: 0.9;
}
</style>
