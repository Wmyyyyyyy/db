<template>
  <div class="account-deletion-page min-h-screen bg-background pt-16">
    <div class="container-responsive py-6 md:py-8">
      <!-- 警告头部 -->
      <div class="warning-header text-center mb-8">
        <div class="warning-icon-container mb-4">
          <div class="warning-icon-inner">
            <el-icon class="warning-icon"><Warning /></el-icon>
          </div>
        </div>
        <h1 class="text-3xl font-bold font-serif text-destructive mb-2">注销账号</h1>
        <p class="text-lg text-muted-foreground">此操作不可逆，请谨慎操作</p>
      </div>

      <!-- 后果说明卡片 -->
      <div
        class="consequences-card bg-white rounded-xl shadow-sm border border-destructive/30 p-6 md:p-8 mb-8"
      >
        <h2 class="text-2xl font-semibold font-serif text-destructive mb-4">注销后将会：</h2>
        <ul class="consequences-list space-y-3">
          <li class="flex items-start gap-3">
            <el-icon class="text-destructive mt-0.5"><CircleClose /></el-icon>
            <span>永久删除您的账户信息</span>
          </li>
          <li class="flex items-start gap-3">
            <el-icon class="text-destructive mt-0.5"><CircleClose /></el-icon>
            <span>删除所有博客、评论和动态</span>
          </li>
          <li class="flex items-start gap-3">
            <el-icon class="text-destructive mt-0.5"><CircleClose /></el-icon>
            <span>取消所有专栏订阅</span>
          </li>
          <li class="flex items-start gap-3">
            <el-icon class="text-destructive mt-0.5"><CircleClose /></el-icon>
            <span>清空所有收藏和关注</span>
          </li>
          <li class="flex items-start gap-3">
            <el-icon class="text-destructive mt-0.5"><CircleClose /></el-icon>
            <span>无法恢复任何数据</span>
          </li>
        </ul>
      </div>

      <!-- 确认步骤 -->
      <div
        class="confirmation-card bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8 mb-8"
      >
        <h2 class="text-2xl font-semibold font-serif text-slate-800 mb-6">确认步骤</h2>

        <div class="confirmation-steps space-y-4">
          <div
            class="step flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:border-primary/50 transition-colors"
          >
            <el-checkbox v-model="step1" size="large" />
            <div>
              <div class="font-medium text-slate-800">我理解注销账号的后果</div>
              <div class="text-sm text-slate-500 mt-1">我已阅读并理解上述所有后果</div>
            </div>
          </div>

          <div
            class="step flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:border-primary/50 transition-colors"
          >
            <el-checkbox v-model="step2" size="large" />
            <div>
              <div class="font-medium text-slate-800">我已备份需要保留的数据</div>
              <div class="text-sm text-slate-500 mt-1">包括博客、收藏等重要信息</div>
            </div>
          </div>

          <div
            class="step flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:border-primary/50 transition-colors"
          >
            <el-checkbox v-model="step3" size="large" />
            <div>
              <div class="font-medium text-slate-800">我确认要永久删除账号</div>
              <div class="text-sm text-slate-500 mt-1">这是最终确认，操作无法撤销</div>
            </div>
          </div>
        </div>

        <!-- 密码验证 -->
        <div
          v-if="step1 && step2 && step3"
          class="password-verification mt-8 pt-6 border-t border-slate-200"
        >
          <h3 class="text-lg font-medium text-slate-800 mb-4">验证身份</h3>
          <el-input
            v-model="password"
            type="password"
            placeholder="请输入密码确认"
            :disabled="deleting"
            size="large"
            show-password
            @keyup.enter="confirmDeletion"
          >
            <template #prefix>
              <el-icon><Lock /></el-icon>
            </template>
          </el-input>
          <div class="text-sm text-slate-500 mt-2">请输入当前账号密码以确认操作</div>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="action-buttons flex flex-col sm:flex-row gap-4 justify-center mb-8">
        <el-button @click="goBack" :disabled="deleting" size="large" class="flex-1 sm:flex-none">
          取消
        </el-button>

        <el-button
          type="danger"
          :loading="deleting"
          :disabled="!canDelete"
          @click="confirmDeletion"
          size="large"
          class="flex-1 sm:flex-none"
        >
          {{ deleting ? '正在注销...' : '确认注销' }}
        </el-button>
      </div>

      <!-- 替代方案 -->
      <div
        class="alternatives-card bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8"
      >
        <h3 class="text-lg font-medium text-slate-800 mb-4">不想注销？可以考虑：</h3>
        <div class="alternative-actions grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            @click="goToSessions"
            class="p-4 rounded-lg border border-slate-200 hover:border-primary hover:bg-primary/5 transition-all duration-300 text-left"
          >
            <el-icon class="text-primary mb-2"><Monitor /></el-icon>
            <div class="font-medium text-slate-800">管理登录设备</div>
            <div class="text-sm text-slate-500 mt-1">安全退出其他设备</div>
          </button>

          <button
            @click="handleLogout"
            class="p-4 rounded-lg border border-slate-200 hover:border-warning hover:bg-warning/5 transition-all duration-300 text-left"
          >
            <el-icon class="text-warning mb-2"><SwitchButton /></el-icon>
            <div class="font-medium text-slate-800">仅退出登录</div>
            <div class="text-sm text-slate-500 mt-1">安全退出当前账号</div>
          </button>

          <button
            @click="contactSupport"
            class="p-4 rounded-lg border border-slate-200 hover:border-info hover:bg-info/5 transition-all duration-300 text-left"
          >
            <el-icon class="text-info mb-2"><ChatDotRound /></el-icon>
            <div class="font-medium text-slate-800">联系客服协助</div>
            <div class="text-sm text-slate-500 mt-1">获取帮助和支持</div>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { userApi } from '@/api/user'
  import { useAuthStore } from '@/stores/auth'
  import { isSuccess } from '@/utils/response'
  import {
    ChatDotRound,
    CircleClose,
    Lock,
    Monitor,
    SwitchButton,
    Warning,
  } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { computed, ref } from 'vue'
  import { useRouter } from 'vue-router'

  const router = useRouter()
  const authStore = useAuthStore()

  // 状态
  const step1 = ref(false)
  const step2 = ref(false)
  const step3 = ref(false)
  const password = ref('')
  const deleting = ref(false)

  // 计算属性
  const canDelete = computed(() => {
    return step1.value && step2.value && step3.value && password.value.trim().length > 0
  })

  // 确认注销
  const confirmDeletion = async () => {
    if (!canDelete.value) return

    try {
      await ElMessageBox.confirm(
        '这是最后一次确认！账号注销后所有数据将永久删除且无法恢复。\n\n您确定要继续吗？',
        '最终确认',
        {
          confirmButtonText: '确认注销',
          cancelButtonText: '取消',
          type: 'error',
          confirmButtonClass: 'destructive-button',
          customClass: 'account-deletion-confirm-dialog',
          dangerouslyUseHTMLString: true,
        }
      )

      deleting.value = true

      // 调用API删除账号
      const response = await userApi.deleteAccount({
        password: password.value,
        confirmation: true, // 前端已经通过三个复选框确认
      })

      if (isSuccess(response)) {
        // 清除本地状态
        await authStore.logout()

        ElMessage.success({
          message: '账号已成功注销',
          duration: 5000,
          showClose: true,
        })

        // 重定向到首页
        router.push({ name: 'Home' })
      } else {
        throw new Error(response?.message || '注销失败')
      }
    } catch (error) {
      if (error === 'cancel') {
        // 用户取消
        return
      }

      console.error('账号注销失败:', error)
      ElMessage.error(error.message || '账号注销失败，请重试')

      // 清空密码
      password.value = ''
    } finally {
      deleting.value = false
    }
  }

  // 返回上一页
  const goBack = () => {
    if (window.history.length > 1) {
      router.back()
    } else {
      router.push({ name: 'Settings' })
    }
  }

  // 跳转到会话管理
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

  // 联系客服
  const contactSupport = () => {
    ElMessage.info('客服功能正在开发中，请稍后尝试')
    // 实际实现中可以跳转到客服页面或打开客服对话框
  }
</script>

<style scoped>
  .warning-icon-container {
    display: flex;
    justify-content: center;
  }

  .warning-icon-inner {
    width: 80px;
    height: 80px;
    border-radius: 50%;
    background: linear-gradient(
      135deg,
      hsl(var(--destructive) / 0.1),
      hsl(var(--destructive) / 0.2)
    );
    display: flex;
    align-items: center;
    justify-content: center;
    border: 2px dashed hsl(var(--destructive) / 0.3);
  }

  .warning-icon {
    width: 48px;
    height: 48px;
    color: hsl(var(--destructive));
  }

  .consequences-card {
    border-left: 4px solid hsl(var(--destructive));
  }

  .consequences-list li {
    color: hsl(var(--destructive) / 0.9);
  }

  .alternative-actions button {
    transition: all 0.3s ease;
  }

  .alternative-actions button:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }

  /* 响应式调整 */
  @media (max-width: 640px) {
    .warning-icon-inner {
      width: 64px;
      height: 64px;
    }

    .warning-icon {
      width: 36px;
      height: 36px;
    }

    .alternative-actions {
      grid-template-columns: 1fr;
    }
  }
</style>
