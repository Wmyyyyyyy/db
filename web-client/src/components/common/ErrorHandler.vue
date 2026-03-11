<template>
  <div v-if="error" class="error-boundary">
    <slot name="fallback" :error="error" :reset="resetError">
      <div class="error-container">
        <div class="error-icon">
          <el-icon size="48"><Warning /></el-icon>
        </div>
        <h3 class="error-title">出了点问题</h3>
        <p class="error-message">{{ errorMessage }}</p>
        <div class="error-actions">
          <el-button type="primary" @click="resetError">重试</el-button>
          <el-button @click="goHome">返回首页</el-button>
        </div>
        <details class="error-details" v-if="showDetails">
          <summary>错误详情</summary>
          <pre>{{ error.stack || error.message }}</pre>
        </details>
        <el-checkbox v-model="showDetails" label="显示详细信息" />
      </div>
    </slot>
  </div>
  <slot v-else></slot>
</template>

<script setup>
  import { ref, onErrorCaptured, computed } from 'vue'
  import { useRouter } from 'vue-router'
  import { Warning } from '@element-plus/icons-vue'

  const props = defineProps({
    fallback: {
      type: [String, Object, Function],
      default: null,
    },
    stopPropagation: {
      type: Boolean,
      default: true,
    },
  })

  const emit = defineEmits(['error'])

  const router = useRouter()
  const error = ref(null)
  const showDetails = ref(false)

  const errorMessage = computed(() => {
    if (!error.value) return ''

    if (error.value.message) {
      return error.value.message
    }

    return '发生未知错误'
  })

  // 捕获子组件错误
  onErrorCaptured((err, instance, info) => {
    error.value = err

    // 记录错误信息
    console.error('Error Boundary caught an error:', {
      error: err,
      component: instance?.$options.__name || 'Unknown',
      info: info,
    })

    // 触发error事件
    emit('error', { error: err, component: instance, info })

    // 是否阻止错误继续传播
    return !props.stopPropagation
  })

  // 重置错误状态
  function resetError() {
    error.value = null
    showDetails.value = false
  }

  // 返回首页
  function goHome() {
    router.push('/')
    resetError()
  }

  // 提供给父组件的方法
  defineExpose({
    resetError,
    hasError: () => !!error.value,
  })
</script>

<style scoped>
  .error-boundary {
    width: 100%;
    height: 100%;
  }

  .error-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 200px;
    padding: 2rem;
    text-align: center;
    background-color: var(--el-color-danger-light-9);
    border: 1px solid var(--el-color-danger-light-7);
    border-radius: var(--el-border-radius-base);
    margin: 1rem 0;
  }

  .error-icon {
    color: var(--el-color-danger);
    margin-bottom: 1rem;
  }

  .error-title {
    margin: 0 0 0.5rem 0;
    color: var(--el-text-color-primary);
    font-size: 1.25rem;
    font-weight: 500;
  }

  .error-message {
    margin: 0 0 1.5rem 0;
    color: var(--el-text-color-regular);
    line-height: 1.5;
  }

  .error-actions {
    display: flex;
    gap: 1rem;
    margin-bottom: 1rem;
  }

  .error-details {
    width: 100%;
    max-width: 500px;
    margin-top: 1rem;
    text-align: left;
  }

  .error-details summary {
    cursor: pointer;
    padding: 0.5rem;
    background-color: var(--el-fill-color-light);
    border-radius: var(--el-border-radius-small);
    margin-bottom: 0.5rem;
  }

  .error-details pre {
    background-color: var(--el-color-danger-light-9);
    padding: 1rem;
    border-radius: var(--el-border-radius-small);
    overflow-x: auto;
    font-size: 0.875rem;
    white-space: pre-wrap;
    word-break: break-all;
  }
</style>
