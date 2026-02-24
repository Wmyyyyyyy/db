<template>
  <el-dialog
    v-model="dialogVisible"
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
      <el-alert title="举报须知" type="info" :closable="false" show-icon>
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
      <el-button type="primary" @click="handleSubmit" :loading="submitting"> 提交举报 </el-button>
    </template>
  </el-dialog>
</template>

<script setup>
  import { ref, reactive, watch } from 'vue'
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

  const dialogVisible = ref(false)
  const formRef = ref(null)
  const submitting = ref(false)

  const form = reactive({
    reason: '',
    description: '',
  })

  const rules = {
    reason: [{ required: true, message: '请选择举报原因', trigger: 'change' }],
  }

  // 监听visible变化
  watch(
    () => props.visible,
    val => {
      dialogVisible.value = val
    }
  )

  watch(dialogVisible, val => {
    emit('update:visible', val)
  })

  // 提交举报
  const handleSubmit = async () => {
    if (!formRef.value) return

    try {
      await formRef.value.validate()
    } catch {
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
        content_id: props.contentId ? Number(props.contentId) : null,
        reason: form.reason,
        description: form.description || '', // 确保description不为undefined
      })

      if (isSuccess(response)) {
        ElMessage.success('举报提交成功，我们会尽快处理')
        emit('success')
        handleClose()
      } else {
        // 显示错误信息
        const errorMessage = response.message || '举报提交失败'
        const errors = response.errors || {}

        // 检查是否有字段错误
        if (errors.content_id) {
          ElMessage.error(errors.content_id[0])
        } else if (errors.reason) {
          ElMessage.error(errors.reason[0])
        } else if (errors.non_field_errors) {
          ElMessage.error(errors.non_field_errors[0])
        } else {
          ElMessage.error(errorMessage)
        }
      }
    } catch (error) {
      console.error('举报失败:', error)
      ElMessage.error('举报提交失败，请稍后重试')
    } finally {
      submitting.value = false
    }
  }

  // 关闭对话框
  const handleClose = () => {
    dialogVisible.value = false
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
