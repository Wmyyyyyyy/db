<template>
  <div class="mobile-user-actions">
    <!-- 用户头像按钮（支持长按） -->
    <div
      ref="avatarButtonRef"
      class="avatar-button-container"
      :class="{ 'is-pressed': isPressed, 'is-long-press-active': longPressActive }"
      @mousedown="handlePressStart"
      @mouseup="handlePressEnd"
      @touchstart="handlePressStart"
      @touchend="handlePressEnd"
      @touchcancel="handlePressEnd"
      @mouseenter="handleMouseEnter"
      @mouseleave="handleMouseLeave"
      @click="handleClick"
      :aria-label="isAuthenticated ? '我的账号（长按查看更多选项）' : '登录'"
      role="button"
      tabindex="0"
    >
      <!-- 脉冲光环效果 -->
      <div v-if="isAuthenticated" class="pulse-ring"></div>

      <!-- 头像或默认图标 -->
      <div class="avatar-button-inner">
        <div
          v-if="isAuthenticated && user?.avatar"
          class="avatar-image"
          :style="{ backgroundImage: `url(${user.avatar})` }"
          aria-hidden="true"
        ></div>
        <svg
          v-else
          class="avatar-icon"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
          />
        </svg>

        <!-- 长按指示器（改进版） -->
        <div v-if="isAuthenticated" class="long-press-indicator">
          <div class="indicator-dots">
            <span class="dot"></span>
            <span class="dot"></span>
            <span class="dot"></span>
          </div>
          <div class="indicator-text">长按</div>
        </div>
      </div>

      <!-- 工具提示（仅鼠标悬停时显示） -->
      <div v-if="showTooltip && isAuthenticated" class="action-tooltip">
        长按查看更多选项
        <div class="tooltip-arrow"></div>
      </div>
    </div>

    <!-- 操作表（Action Sheet） -->
    <div
      v-if="showActionSheet"
      class="action-sheet-overlay"
      @click.self="closeActionSheet"
      @touchstart.self="closeActionSheet"
    >
      <div
        class="action-sheet-container"
        :class="{ 'is-visible': actionSheetVisible }"
        @click.stop
        @touchstart.stop
      >
        <!-- 操作表头部 -->
        <div class="action-sheet-header">
          <div class="user-info" v-if="user">
            <div
              class="user-avatar"
              :style="{ backgroundImage: `url(${user.avatar})` }"
              v-if="user.avatar"
            ></div>
            <div class="user-details">
              <div class="user-name">{{ user.nickname || user.username }}</div>
              <div class="user-email">{{ user.email }}</div>
            </div>
          </div>
          <button
            class="close-button"
            @click="closeActionSheet"
            @touchstart="closeActionSheet"
            aria-label="关闭"
          >
            <svg class="close-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <!-- 操作项列表 -->
        <div class="action-items">
          <button class="action-item" @click="goToProfile" @touchstart="goToProfile">
            <svg class="action-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
            <span class="action-label">个人主页</span>
          </button>

          <button class="action-item" @click="goToSettings" @touchstart="goToSettings">
            <svg class="action-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            <span class="action-label">设置</span>
          </button>

          <button class="action-item" @click="goToMyBlogs" @touchstart="goToMyBlogs">
            <svg class="action-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            <span class="action-label">我的博客</span>
          </button>

          <button class="action-item" @click="goToNotifications" @touchstart="goToNotifications">
            <svg class="action-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
              />
            </svg>
            <span class="action-label">通知中心</span>
          </button>

          <div class="action-divider"></div>

          <button
            class="action-item destructive-action"
            @click="handleLogout"
            @touchstart="handleLogout"
          >
            <svg class="action-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
            <span class="action-label">退出登录</span>
          </button>
        </div>

        <!-- 操作表底部安全区域 -->
        <div class="action-sheet-safe-area"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { ref, computed, onMounted, onUnmounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { useAuthStore } from '@/stores/auth'
  import { ElMessage, ElMessageBox } from 'element-plus'

  const router = useRouter()
  const authStore = useAuthStore()

  // Refs
  const avatarButtonRef = ref(null)
  const isPressed = ref(false)
  const longPressActive = ref(false)
  const showActionSheet = ref(false)
  const actionSheetVisible = ref(false)
  const showTooltip = ref(false)
  let pressTimer = null
  let tooltipTimer = null
  const LONG_PRESS_DURATION = 800 // 长按持续时间（毫秒）
  const TOOLTIP_DELAY = 1000 // 工具提示显示延迟（毫秒）

  // Computed
  const isAuthenticated = computed(() => authStore.isAuthenticated)
  const user = computed(() => authStore.user)

  // 长按处理
  const handlePressStart = event => {
    if (!isAuthenticated.value) return

    isPressed.value = true
    longPressActive.value = false

    // 增加震动反馈（如果设备支持）
    if (navigator.vibrate) {
      navigator.vibrate(50)
    }

    // 清除之前的定时器
    if (pressTimer) clearTimeout(pressTimer)

    // 设置长按定时器
    pressTimer = setTimeout(() => {
      if (isPressed.value) {
        longPressActive.value = true
        // 长按成功触发时增加震动反馈
        if (navigator.vibrate) {
          navigator.vibrate([50, 30, 50])
        }
        openActionSheet()
      }
    }, LONG_PRESS_DURATION)

    // 阻止默认行为（如滚动）
    if (event.type === 'touchstart') {
      event.preventDefault()
    }
  }

  const handlePressEnd = () => {
    isPressed.value = false
    longPressActive.value = false

    if (pressTimer) {
      clearTimeout(pressTimer)
      pressTimer = null
    }
  }

  // 鼠标悬停处理
  const handleMouseEnter = () => {
    if (!isAuthenticated.value) return

    // 设置延迟显示工具提示
    tooltipTimer = setTimeout(() => {
      showTooltip.value = true
    }, TOOLTIP_DELAY)
  }

  const handleMouseLeave = () => {
    // 鼠标离开时清理按压状态
    handlePressEnd()

    if (tooltipTimer) {
      clearTimeout(tooltipTimer)
      tooltipTimer = null
    }
    showTooltip.value = false
  }

  // 点击处理（短按）
  const handleClick = () => {
    if (!isAuthenticated.value) {
      // 未登录状态：跳转到登录页
      router.push('/login')
      return
    }

    // 如果显示操作表，先关闭
    if (showActionSheet.value) {
      closeActionSheet()
      return
    }

    // 已登录状态：跳转到个人主页
    if (user.value?.id) {
      router.push(`/user/${user.value.id}`)
    }
  }

  // 操作表控制
  const openActionSheet = () => {
    showActionSheet.value = true
    // 下一帧显示动画
    requestAnimationFrame(() => {
      actionSheetVisible.value = true
    })
  }

  const closeActionSheet = () => {
    actionSheetVisible.value = false
    // 等待动画完成
    setTimeout(() => {
      showActionSheet.value = false
    }, 300)
  }

  // 导航功能
  const goToProfile = () => {
    if (user.value?.id) {
      router.push(`/user/${user.value.id}`)
      closeActionSheet()
    }
  }

  const goToSettings = () => {
    router.push('/settings')
    closeActionSheet()
  }

  const goToMyBlogs = () => {
    router.push('/my-blogs')
    closeActionSheet()
  }

  const goToNotifications = () => {
    router.push('/notifications')
    closeActionSheet()
  }

  // 注销功能
  const handleLogout = async () => {
    try {
      closeActionSheet()

      await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
        confirmButtonText: '退出',
        cancelButtonText: '取消',
        type: 'warning',
        customClass: 'logout-confirm-dialog',
        confirmButtonClass: 'destructive-button',
      })

      await authStore.logout()
      ElMessage.success('退出登录成功')
      router.push('/login')
    } catch (error) {
      if (error !== 'cancel') {
        ElMessage.error('退出登录失败')
      }
    }
  }

  // 清理定时器
  onUnmounted(() => {
    if (pressTimer) {
      clearTimeout(pressTimer)
      pressTimer = null
    }
  })

  // 键盘快捷键支持
  const handleKeyDown = event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      handleClick(event)
    }
  }

  // 添加键盘事件监听
  onMounted(() => {
    if (avatarButtonRef.value) {
      avatarButtonRef.value.addEventListener('keydown', handleKeyDown)
    }
  })

  onUnmounted(() => {
    if (avatarButtonRef.value) {
      avatarButtonRef.value.removeEventListener('keydown', handleKeyDown)
    }
  })
</script>

<style scoped>
  .mobile-user-actions {
    display: inline-block;
  }

  /* 头像按钮样式 */
  .avatar-button-container {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 12px;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    transition: all 0.2s ease;
    outline: none;
  }

  .avatar-button-container.is-pressed {
    transform: scale(0.95);
    background: hsl(var(--muted) / 0.5);
  }

  .avatar-button-container.is-long-press-active {
    background: hsl(var(--primary) / 0.2);
    transform: scale(1.05);
  }

  .avatar-button-container:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 2px;
  }

  .avatar-button-inner {
    position: relative;
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .avatar-image {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
    border: 2px solid transparent;
    transition: border-color 0.2s ease;
  }

  .avatar-button-container.is-active .avatar-image {
    border-color: hsl(var(--primary));
  }

  .avatar-icon {
    width: 24px;
    height: 24px;
    color: hsl(var(--muted-foreground));
    transition: color 0.2s ease;
  }

  .avatar-button-container.is-active .avatar-icon {
    color: hsl(var(--primary));
  }

  /* 脉冲光环效果 */
  .pulse-ring {
    position: absolute;
    inset: -4px;
    border-radius: 16px;
    border: 2px solid hsl(var(--primary) / 0.3);
    animation: pulse-ring 2s infinite;
    pointer-events: none;
    opacity: 0;
  }

  @keyframes pulse-ring {
    0% {
      transform: scale(0.8);
      opacity: 0;
    }
    50% {
      opacity: 0.5;
    }
    100% {
      transform: scale(1.2);
      opacity: 0;
    }
  }

  /* 长按指示器 */
  .long-press-indicator {
    position: absolute;
    top: -4px;
    right: -4px;
    width: 8px;
    height: 8px;
    pointer-events: none;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }

  .indicator-dots {
    display: flex;
    gap: 1px;
    transform: scale(0.8);
    opacity: 0.6;
  }

  .indicator-text {
    font-size: 9px;
    font-weight: 700;
    color: hsl(var(--primary));
    white-space: nowrap;
    opacity: 0.8;
    letter-spacing: 0.5px;
    animation: pulse-text 2s infinite;
  }

  @keyframes pulse-text {
    0%,
    100% {
      opacity: 0.6;
    }
    50% {
      opacity: 1;
    }
  }

  /* 工具提示样式 */
  .action-tooltip {
    position: absolute;
    top: -40px;
    left: 50%;
    transform: translateX(-50%);
    background: hsl(var(--background));
    color: hsl(var(--foreground));
    padding: 6px 10px;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    border: 1px solid hsl(var(--border) / 0.5);
    z-index: 1000;
    opacity: 0.95;
    pointer-events: none;
    animation: fade-in 0.2s ease;
  }

  .action-tooltip::before {
    content: '';
    position: absolute;
    bottom: -4px;
    left: 50%;
    transform: translateX(-50%);
    width: 8px;
    height: 8px;
    background: hsl(var(--background));
    border-right: 1px solid hsl(var(--border) / 0.5);
    border-bottom: 1px solid hsl(var(--border) / 0.5);
    transform: translateX(-50%) rotate(45deg);
    border-radius: 1px;
  }

  @keyframes fade-in {
    from {
      opacity: 0;
      transform: translateX(-50%) translateY(5px);
    }
    to {
      opacity: 0.95;
      transform: translateX(-50%) translateY(0);
    }
  }

  .dot {
    width: 2px;
    height: 2px;
    border-radius: 50%;
    background: hsl(var(--primary));
    animation: pulse-dot 2s infinite;
  }

  .dot:nth-child(2) {
    animation-delay: 0.2s;
  }

  .dot:nth-child(3) {
    animation-delay: 0.4s;
  }

  @keyframes pulse-dot {
    0%,
    100% {
      opacity: 0.3;
      transform: scale(0.8);
    }
    50% {
      opacity: 1;
      transform: scale(1);
    }
  }

  /* 操作表覆盖层 */
  .action-sheet-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: var(--z-modal, 9999);
    background: rgba(0, 0, 0, 0.4);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: flex-end;
    justify-content: center;
    opacity: 0;
    animation: overlay-fade-in 0.2s ease forwards;
  }

  @keyframes overlay-fade-in {
    to {
      opacity: 1;
    }
  }

  /* 操作表容器 */
  .action-sheet-container {
    width: 100%;
    max-width: 500px;
    background: hsl(var(--card) / 0.95);
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    border-top-left-radius: 20px;
    border-top-right-radius: 20px;
    box-shadow: 0 -4px 32px rgba(0, 0, 0, 0.1);
    transform: translateY(100%);
    transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  }

  .action-sheet-container.is-visible {
    transform: translateY(0);
  }

  /* 操作表头部 */
  .action-sheet-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    padding: 20px 20px 16px;
    border-bottom: 1px solid hsl(var(--border) / 0.5);
  }

  .user-info {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1;
  }

  .user-avatar {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
    border: 2px solid hsl(var(--primary) / 0.3);
  }

  .user-details {
    flex: 1;
    min-width: 0;
  }

  .user-name {
    font-size: 16px;
    font-weight: 600;
    color: hsl(var(--foreground));
    margin-bottom: 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .user-email {
    font-size: 13px;
    color: hsl(var(--muted-foreground));
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .close-button {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: hsl(var(--muted) / 0.5);
    color: hsl(var(--muted-foreground));
    border: none;
    cursor: pointer;
    transition: all 0.2s ease;
    flex-shrink: 0;
    -webkit-tap-highlight-color: transparent;
  }

  .close-button:hover {
    background: hsl(var(--muted));
    color: hsl(var(--foreground));
  }

  .close-button:active {
    transform: scale(0.95);
  }

  .close-icon {
    width: 20px;
    height: 20px;
  }

  /* 操作项列表 */
  .action-items {
    padding: 8px 0;
  }

  .action-item {
    display: flex;
    align-items: center;
    width: 100%;
    padding: 16px 20px;
    background: transparent;
    border: none;
    cursor: pointer;
    transition: all 0.2s ease;
    color: hsl(var(--foreground));
    text-align: left;
    -webkit-tap-highlight-color: transparent;
    gap: 12px;
  }

  .action-item:hover {
    background: hsl(var(--muted) / 0.5);
  }

  .action-item:active {
    background: hsl(var(--muted));
    transform: translateX(2px);
  }

  .action-icon {
    width: 20px;
    height: 20px;
    flex-shrink: 0;
    color: hsl(var(--muted-foreground));
  }

  .action-label {
    font-size: 16px;
    font-weight: 500;
    flex: 1;
  }

  /* 危险操作（注销） */
  .destructive-action {
    color: hsl(var(--destructive));
  }

  .destructive-action .action-icon {
    color: hsl(var(--destructive));
  }

  .destructive-action:hover {
    background: hsl(var(--destructive) / 0.1);
  }

  .destructive-action:active {
    background: hsl(var(--destructive) / 0.2);
  }

  /* 分割线 */
  .action-divider {
    height: 1px;
    background: hsl(var(--border) / 0.5);
    margin: 8px 20px;
  }

  /* 安全区域 */
  .action-sheet-safe-area {
    height: env(safe-area-inset-bottom, 0);
    min-height: 8px;
  }

  /* 响应式调整 */
  @media (max-width: 360px) {
    .avatar-button-container {
      width: 32px;
      height: 32px;
    }

    .avatar-button-inner {
      width: 24px;
      height: 24px;
    }

    .avatar-icon {
      width: 20px;
      height: 20px;
    }

    .action-sheet-header {
      padding: 16px;
    }

    .user-avatar {
      width: 40px;
      height: 40px;
    }

    .user-name {
      font-size: 15px;
    }

    .user-email {
      font-size: 12px;
    }

    .action-item {
      padding: 14px 16px;
    }

    .action-label {
      font-size: 15px;
    }
  }

  /* 减少动画支持 */
  @media (prefers-reduced-motion: reduce) {
    .avatar-button-container,
    .action-sheet-container,
    .close-button,
    .action-item {
      transition: none;
    }

    .action-sheet-container.is-visible {
      transform: translateY(0);
    }

    .dot {
      animation: none;
    }
  }
</style>
