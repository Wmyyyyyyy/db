<template>
  <div v-if="contentId" class="report-button">
    <el-button
      v-if="!isOwnContent"
      :text="text"
      :size="size"
      @click="showReportDialog"
      class="text-muted-foreground hover:text-destructive transition-colors duration-300"
    >
      <el-icon><Warning /></el-icon>
      <span class="ml-1">举报</span>
    </el-button>

    <!-- 举报对话框 -->
    <ReportDialog
      v-model:visible="dialogVisible"
      :content-type="contentType"
      :content-id="contentId"
      @success="handleReportSuccess"
    />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { Warning } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import ReportDialog from './ReportDialog.vue'

const props = defineProps({
  contentType: {
    type: String,
    required: true,
    validator: (value) => {
      return ['blog', 'question', 'answer', 'comment', 'user', 'column', 'dynamic'].includes(value)
    },
  },
  contentId: {
    type: Number,
    required: false,
    default: null,
  },
  authorId: {
    type: Number,
    default: null,
  },
  text: {
    type: Boolean,
    default: true,
  },
  size: {
    type: String,
    default: 'small',
    validator: (value) => ['large', 'default', 'small'].includes(value),
  },
})

const authStore = useAuthStore()
const dialogVisible = ref(false)

// 检查是否是自己的内容
const isOwnContent = computed(() => {
  if (!authStore.isAuthenticated || !props.authorId) {
    return false
  }
  return authStore.user?.id === props.authorId
})

const showReportDialog = () => {
  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    return
  }
  if (!props.contentId) {
    ElMessage.error('内容ID无效')
    return
  }
  dialogVisible.value = true
}

const handleReportSuccess = () => {
  ElMessage.success('举报提交成功')
}
</script>

<style scoped>
.report-button {
  display: inline-block;
}
</style>
