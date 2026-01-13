<template>
  <el-dialog
    v-model="visible"
    title="举报内容"
    width="500px"
    :close-on-click-modal="false"
    append-to-body
    destroy-on-close
    @close="handleClose"
  >
    <el-form :model="form" :rules="rules" ref="formRef" label-width="100px">
      <!-- 举报原因 -->
      <el-form-item label="举报原因" prop="reason" required>
        <el-select
          v-model="form.reason"
          placeholder="请选择举报原因"
          style="width: 100%"
          teleported
        >
          <el-option label="垃圾广告" value="spam" />
          <el-option label="不良信息" value="inappropriate" />
          <el-option label="抄袭剽窃" value="plagiarism" />
          <el-option label="人身攻击" value="harassment" />
          <el-option label="虚假信息" value="false_info" />
          <el-option label="其他" value="other" />
        </el-select>
      </el-form-item>

      <!-- 详细说明 -->
      <el-form-item label="详细说明" prop="description">
        <el-input
          v-model="form.description"
          type="textarea"
          :rows="4"
          placeholder="请详细描述违规情况（选填，最多500字）"
          maxlength="500"
          show-word-limit
        />
      </el-form-item>

      <!-- 提示信息 -->
      <el-alert
        title="举报须知"
        type="info"
        :closable="false"
        show-icon
      >
        <template #default>
          <div class="text-xs">
            <p>• 我们会在24小时内处理您的举报</p>
            <p>• 恶意举报将受到处罚</p>
            <p>• 处理结果将通过站内消息通知您</p>
          </div>
        </template>
      </el-alert>
    </el-form>

    <template #footer>
      <el-button @click="handleClose">取消</el-button>
      <el-button
        type="primary"
        @click="handleSubmit"
        :loading="submitting"
      >
        提交举报
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, watch, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { reportApi } from '@/api/report'
import { isSuccess } from '@/utils/response'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  contentType: {
    type: String,
    required: true,
  },
  contentId: {
    type: Number,
    required: false,
    default: null,
  },
})

const emit = defineEmits(['update:visible', 'success'])

const visible = ref(false)
const formRef = ref(null)
const submitting = ref(false)

// 生成唯一ID，避免多个对话框冲突
const dialogId = computed(() => `report-dialog-${props.contentType}-${props.contentId || 'new'}`)

const form = reactive({
  reason: '',
  description: '',
})

const rules = {
  reason: [
    { required: true, message: '请选择举报原因', trigger: 'change' },
  ],
}

// 监听visible变化
watch(() => props.visible, (val) => {
  visible.value = val
})

watch(visible, (val) => {
  emit('update:visible', val)
})

// 提交举报
const handleSubmit = async () => {
  if (!formRef.value) return

  try {
    await formRef.value.validate()
  } catch (error) {
    return
  }

  // 验证必填参数
  if (!props.contentType || !props.contentId) {
    ElMessage.error('举报参数不完整')
    return
  }

  submitting.value = true

  try {
    const response = await reportApi.createReport({
      content_type: props.contentType,
      content_id: Number(props.contentId), // 确保是数字类型
      reason: form.reason,
      description: form.description || '', // 确保description不为undefined
    })

    if (isSuccess(response)) {
      ElMessage.success('举报提交成功，我们会尽快处理')
      emit('success')
      handleClose()
    } else {
      // 特殊处理重复举报的情况
      const errorCode = response.code
      const errorMessage = response.message || '举报提交失败'
      const errorType = response.error_type
      const errors = response.errors || {}
      
      // 检查是否是重复举报错误（409状态码或error_type）
      if (errorCode === 409 || errorType === 'duplicate_report') {
        ElMessage.warning({
          message: '您已经举报过该内容，我们会尽快处理',
          duration: 3000
        })
        handleClose() // 关闭对话框
      } else if (errors.non_field_errors && 
          errors.non_field_errors.some(msg => msg.includes('已经举报过'))) {
        // 兼容旧的错误格式
        ElMessage.warning({
          message: '您已经举报过该内容，我们会尽快处理',
          duration: 3000
        })
        handleClose() // 关闭对话框
      } else if (errorMessage.includes('已经举报过')) {
        // 兼容错误消息中包含"已经举报过"的情况
        ElMessage.warning({
          message: '您已经举报过该内容，我们会尽快处理',
          duration: 3000
        })
        handleClose() // 关闭对话框
      } else {
        // 其他错误显示具体错误信息
        ElMessage.error(errorMessage)
      }
    }
  } catch (error) {
    console.error('举报失败:', error)
    
    // 检查错误响应
    const errorData = error.response?.data
    
    if (errorData) {
      // 检查是否是409冲突错误
      if (error.response?.status === 409 || errorData.error_type === 'duplicate_report') {
        ElMessage.warning({
          message: '您已经举报过该内容，我们会尽快处理',
          duration: 3000
        })
        handleClose()
        return
      }
      
      // 检查错误消息中是否包含重复举报信息
      if (errorData.errors?.non_field_errors) {
        const errors = errorData.errors.non_field_errors
        if (errors.some(msg => msg.includes('已经举报过'))) {
          ElMessage.warning({
            message: '您已经举报过该内容，我们会尽快处理',
            duration: 3000
          })
          handleClose()
          return
        }
      }
    }
    
    ElMessage.error('举报提交失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}

// 关闭对话框
const handleClose = () => {
  visible.value = false
  form.reason = ''
  form.description = ''
  if (formRef.value) {
    formRef.value.resetFields()
  }
}
</script>

<style scoped>
.text-xs p {
  margin: 4px 0;
}
</style>
