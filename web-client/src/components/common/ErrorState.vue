<template>
  <div
    class="error-state flex flex-col items-center justify-center text-center py-12 px-4"
    role="alert"
    aria-live="polite"
    :aria-label="title"
  >
    <!-- 插图区域 -->
    <div class="error-illustration mb-6" aria-hidden="true">
      <svg
        class="w-24 h-24 md:w-32 md:h-32 text-muted-foreground/60"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.5"
          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
        />
      </svg>
    </div>

    <h2 class="text-lg md:text-xl font-semibold text-foreground mb-2">
      {{ title }}
    </h2>
    <p class="text-sm text-muted-foreground max-w-sm mb-6">
      {{ description }}
    </p>

    <div class="flex flex-wrap gap-3 justify-center">
      <el-button
        type="primary"
        size="large"
        :loading="retrying"
        class="focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        @click="onRetry"
      >
        {{ retryText }}
      </el-button>
      <el-button
        v-if="showBackHome"
        size="large"
        class="focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        @click="goHome"
      >
        返回首页
      </el-button>
      <el-button
        v-else-if="showBack"
        size="large"
        class="focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        @click="onBack"
      >
        返回
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const props = defineProps({
  /** 标题，如「加载失败」 */
  title: {
    type: String,
    default: '加载失败',
  },
  /** 简短说明 */
  description: {
    type: String,
    default: '网络不太稳定，请检查网络后重试',
  },
  /** 重试按钮文案 */
  retryText: {
    type: String,
    default: '重试',
  },
  /** 是否显示「返回首页」 */
  showBackHome: {
    type: Boolean,
    default: true,
  },
  /** 是否显示「返回」（上一页） */
  showBack: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['retry'])

const router = useRouter()
const retrying = ref(false)

const onRetry = async () => {
  retrying.value = true
  try {
    await emit('retry')
  } finally {
    retrying.value = false
  }
}

const goHome = () => {
  router.push('/')
}

const onBack = () => {
  router.back()
}
</script>

<style scoped>
  .error-state {
    min-height: 280px;
  }
</style>
