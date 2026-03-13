<template>
  <PageContainer title="个人中心" description="管理您的个人资料与账号安全">
    <el-row :gutter="20">
      <!-- 左侧：基本资料 -->
      <el-col :span="16" :xs="24">
        <el-card shadow="hover" class="profile-card">
          <template #header>
            <div class="card-header">
              <span>基本资料</span>
            </div>
          </template>

          <el-form
            ref="profileFormRef"
            v-loading="loadingProfile"
            :model="profileForm"
            :rules="profileRules"
            label-width="100px"
          >
            <el-form-item label="用户名">
              <el-input v-model="profileForm.username" disabled />
              <p class="form-tip">用户名不可修改</p>
            </el-form-item>

            <el-form-item label="邮箱" prop="email">
              <el-input v-model="profileForm.email" placeholder="请输入邮箱" />
            </el-form-item>

            <el-form-item label="昵称" prop="nickname">
              <el-input v-model="profileForm.nickname" placeholder="请输入昵称" />
            </el-form-item>

            <el-form-item label="个人简介" prop="bio">
              <el-input
                v-model="profileForm.bio"
                type="textarea"
                :rows="4"
                placeholder="简单介绍一下自己吧"
              />
            </el-form-item>

            <el-form-item>
              <el-button type="primary" :loading="submittingProfile" @click="handleUpdateProfile">
                保存修改
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>

        <!-- 安全设置：修改密码 -->
        <el-card shadow="hover" class="profile-card mt-20">
          <template #header>
            <div class="card-header">
              <span>修改密码</span>
            </div>
          </template>

          <el-form
            ref="passwordFormRef"
            :model="passwordForm"
            :rules="passwordRules"
            label-width="100px"
          >
            <el-form-item label="当前密码" prop="old_password">
              <el-input
                v-model="passwordForm.old_password"
                type="password"
                show-password
                placeholder="请输入当前密码"
              />
            </el-form-item>

            <el-form-item label="新密码" prop="new_password">
              <el-input
                v-model="passwordForm.new_password"
                type="password"
                show-password
                placeholder="请输入新密码"
              />
            </el-form-item>

            <el-form-item label="确认新密码" prop="confirm_password">
              <el-input
                v-model="passwordForm.confirm_password"
                type="password"
                show-password
                placeholder="请再次输入新密码"
              />
            </el-form-item>

            <el-form-item>
              <el-button type="warning" :loading="submittingPassword" @click="handleChangePassword">
                重置密码
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>

      <!-- 右侧：头像与统计 -->
      <el-col :span="8" :xs="24">
        <el-card shadow="hover" class="profile-card avatar-card">
          <div class="avatar-container">
            <el-upload
              class="avatar-uploader"
              action="#"
              :show-file-list="false"
              :auto-upload="false"
              :on-change="handleAvatarChange"
            >
              <el-avatar :size="120" :src="profileForm.avatar" class="user-avatar">
                <el-icon :size="40"><UserFilled /></el-icon>
              </el-avatar>
              <div class="avatar-mask">
                <el-icon><Camera /></el-icon>
                <span>更换头像</span>
              </div>
            </el-upload>
            <h3 class="username-display">{{ profileForm.username }}</h3>
            <el-tag type="danger" effect="dark" size="small">超级管理员</el-tag>
          </div>

          <div class="user-meta-info">
            <div class="meta-item">
              <span class="label">注册时间</span>
              <span class="value">{{ formatDate(profileForm.created_at) }}</span>
            </div>
            <div class="meta-item">
              <span class="label">最后登录</span>
              <span class="value">{{ formatDate(profileForm.last_login) || '暂无记录' }}</span>
            </div>
          </div>
        </el-card>

        <el-card shadow="hover" class="profile-card mt-20">
          <template #header>
            <div class="card-header">
              <span>账号统计</span>
            </div>
          </template>
          <div class="stats-list">
            <div class="stat-item">
              <span class="stat-label">管理博客</span>
              <span class="stat-value">{{ userStats.blog_count || 0 }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">处理举报</span>
              <span class="stat-value">{{ userStats.report_handled || 0 }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">发送公告</span>
              <span class="stat-value">{{ userStats.announcement_count || 0 }}</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </PageContainer>
</template>

<script setup>
  import userAPI from '@/api/admin/user'
  import PageContainer from '@/components/common/PageContainer.vue'
  import { useAdminStore } from '@/stores/admin'
  import { Camera, UserFilled } from '@element-plus/icons-vue'
  import dayjs from 'dayjs'
  import { ElMessage } from 'element-plus'
  import { onMounted, reactive, ref } from 'vue'

  const adminStore = useAdminStore()

  // 状态管理
  const loadingProfile = ref(false)
  const submittingProfile = ref(false)
  const submittingPassword = ref(false)
  const profileFormRef = ref(null)
  const passwordFormRef = ref(null)

  // 数据定义
  const profileForm = reactive({
    id: '',
    username: '',
    email: '',
    nickname: '',
    bio: '',
    avatar: '',
    created_at: '',
    last_login: '',
  })

  const userStats = reactive({
    blog_count: 0,
    report_handled: 0,
    announcement_count: 0,
  })

  const passwordForm = reactive({
    old_password: '',
    new_password: '',
    confirm_password: '',
  })

  // 表单校验规则
  const profileRules = {
    email: [
      { required: true, message: '请输入邮箱地址', trigger: 'blur' },
      { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' },
    ],
    nickname: [{ min: 2, max: 20, message: '长度在 2 到 20 个字符', trigger: 'blur' }],
  }

  const passwordRules = {
    old_password: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
    new_password: [
      { required: true, message: '请输入新密码', trigger: 'blur' },
      { min: 6, message: '密码长度不能少于 6 位', trigger: 'blur' },
    ],
    confirm_password: [
      { required: true, message: '请再次输入新密码', trigger: 'blur' },
      {
        validator: (rule, value, callback) => {
          if (value !== passwordForm.new_password) {
            callback(new Error('两次输入密码不一致'))
          } else {
            callback()
          }
        },
        trigger: 'blur',
      },
    ],
  }

  /**
   * 初始化加载数据
   */
  const initData = () => {
    if (adminStore.adminUser) {
      const user = adminStore.adminUser
      profileForm.id = user.id
      profileForm.username = user.username
      profileForm.email = user.email || ''
      profileForm.nickname = user.nickname || ''
      profileForm.bio = user.bio || ''
      profileForm.avatar = user.avatar_url || user.avatar || ''
      profileForm.created_at = user.created_at
      profileForm.last_login = user.last_login
    }

    // Keep placeholder statistics until dedicated API is available.
    userStats.blog_count = userStats.blog_count || 0
    userStats.report_handled = userStats.report_handled || 0
    userStats.announcement_count = userStats.announcement_count || 0
  }

  /**
   * 处理个人资料更新
   */
  const handleUpdateProfile = async () => {
    if (!profileFormRef.value) {
      return
    }

    await profileFormRef.value.validate(async valid => {
      if (valid) {
        submittingProfile.value = true
        try {
          const updateData = {
            email: profileForm.email,
            nickname: profileForm.nickname,
            bio: profileForm.bio,
          }
          await userAPI.updateMeProfile(updateData)
          ElMessage.success('个人资料更新成功')

          // 更新 Store 中的用户信息
          const updatedUser = { ...adminStore.adminUser, ...updateData }
          adminStore.setAdminUser(updatedUser)
        } catch (error) {
          console.error('Update profile failed:', error)
          ElMessage.error(error.message || '更新失败')
        } finally {
          submittingProfile.value = false
        }
      }
    })
  }

  /**
   * 处理密码修改
   */
  const handleChangePassword = async () => {
    if (!passwordFormRef.value) {
      return
    }

    await passwordFormRef.value.validate(async valid => {
      if (valid) {
        submittingPassword.value = true
        try {
          await userAPI.changeMePassword({
            old_password: passwordForm.old_password,
            new_password: passwordForm.new_password,
          })
          ElMessage.success('密码修改成功，请重新登录')
          // 密码修改后通常需要重新登录
          setTimeout(() => {
            adminStore.logout()
            window.location.reload()
          }, 1500)
        } catch (error) {
          console.error('Change password failed:', error)
          ElMessage.error(error.message || '修改失败')
        } finally {
          submittingPassword.value = false
        }
      }
    })
  }

  /**
   * 处理头像更换
   */
  const handleAvatarChange = async file => {
    const isJPGorPNG = file.raw.type === 'image/jpeg' || file.raw.type === 'image/png'
    const isLt2M = file.raw.size / 1024 / 1024 < 2

    if (!isJPGorPNG) {
      ElMessage.error('上传头像图片只能是 JPG 或 PNG 格式!')
      return false
    }
    if (!isLt2M) {
      ElMessage.error('上传头像图片大小不能超过 2MB!')
      return false
    }

    const formData = new FormData()
    formData.append('file', file.raw)

    try {
      const response = await userAPI.uploadAvatar(formData)
      const avatarUrl = response.avatar_url || response.url
      profileForm.avatar = avatarUrl

      // 更新 Store
      const updatedUser = {
        ...adminStore.adminUser,
        avatar: avatarUrl,
        avatar_url: avatarUrl,
      }
      adminStore.setAdminUser(updatedUser)

      ElMessage.success('头像上传成功')
    } catch (error) {
      console.error('Upload avatar failed:', error)
      ElMessage.error('头像上传失败')
    }
  }

  /**
   * 格式化日期
   */
  const formatDate = date => {
    if (!date) {
      return '-'
    }
    return dayjs(date).format('YYYY-MM-DD HH:mm:ss')
  }

  onMounted(() => {
    initData()
  })
</script>

<style scoped>
  .profile-card {
    margin-bottom: 20px;
  }

  .mt-20 {
    margin-top: 20px;
  }

  .card-header {
    font-weight: bold;
    font-size: 16px;
  }

  .form-tip {
    font-size: 12px;
    color: #909399;
    margin: 4px 0 0;
    line-height: 1;
  }

  /* 头像区域样式 */
  .avatar-card {
    text-align: center;
    padding: 20px 0;
  }

  .avatar-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-bottom: 24px;
  }

  .avatar-uploader {
    position: relative;
    cursor: pointer;
    border-radius: 50%;
    overflow: hidden;
  }

  .user-avatar {
    border: 4px solid #f0f2f5;
    transition: all 0.3s;
  }

  .avatar-mask {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.4);
    color: #fff;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transition: opacity 0.3s;
    font-size: 12px;
  }

  .avatar-uploader:hover .avatar-mask {
    opacity: 1;
  }

  .username-display {
    margin: 16px 0 8px;
    font-size: 20px;
    color: #303133;
  }

  /* 统计与元数据 */
  .user-meta-info {
    border-top: 1px solid #ebeef5;
    padding-top: 20px;
    text-align: left;
  }

  .meta-item {
    display: flex;
    justify-content: space-between;
    margin-bottom: 12px;
    font-size: 14px;
  }

  .meta-item .label {
    color: #909399;
  }

  .meta-item .value {
    color: #606266;
  }

  .stats-list {
    display: flex;
    flex-direction: column;
    gap: 15px;
  }

  .stat-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .stat-label {
    font-size: 14px;
    color: #606266;
  }

  .stat-value {
    font-size: 18px;
    font-weight: bold;
    color: #409eff;
  }
</style>
