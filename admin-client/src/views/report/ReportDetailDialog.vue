<template>
  <el-dialog
    v-model="visible"
    title="举报详情"
    width="800px"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div v-loading="loading">
      <div v-if="report">
        <!-- 基本信息 -->
        <el-descriptions :column="2" border>
          <el-descriptions-item label="举报ID">
            {{ report.id }}
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="getStatusType(report.status)">
              {{ report.status_display }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="举报人">
            {{ report.reporter?.username }}
          </el-descriptions-item>
          <el-descriptions-item label="举报IP">
            {{ report.reporter_ip || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="内容类型">
            {{ report.content_type_display || report.content_type }}
          </el-descriptions-item>
          <el-descriptions-item label="内容ID">
            {{ report.content_id }}
          </el-descriptions-item>
          <el-descriptions-item label="内容标题" :span="2">
            {{ report.content_title }}
          </el-descriptions-item>
          <el-descriptions-item label="内容作者">
            {{ report.content_author?.username || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="举报原因">
            <el-tag type="warning">{{ report.reason_display }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="详细说明" :span="2">
            {{ report.description || '无' }}
          </el-descriptions-item>
          <el-descriptions-item label="提交时间" :span="2">
            {{ formatDateTime(report.created_at) }}
          </el-descriptions-item>
        </el-descriptions>

        <!-- 处理信息（如果已处理） -->
        <div v-if="report.status !== 'pending'" class="mt-4">
          <el-divider content-position="left">处理信息</el-divider>
          <el-descriptions :column="2" border>
            <el-descriptions-item label="处理人">
              {{ report.handler?.username || '-' }}
            </el-descriptions-item>
            <el-descriptions-item label="处理时间">
              {{ formatDateTime(report.handled_at) }}
            </el-descriptions-item>
            <el-descriptions-item label="处理结果">
              <el-tag :type="getResultType(report.handle_result)">
                {{ report.handle_result_display }}
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="处理说明" :span="2">
              {{ report.handle_note || '无' }}
            </el-descriptions-item>
          </el-descriptions>
        </div>

        <!-- 处理操作（待处理状态） -->
        <div v-if="report.status === 'pending'" class="mt-4">
          <el-divider content-position="left">处理操作</el-divider>
          <el-form :model="handleForm" label-width="100px">
            <el-form-item label="处理结果" required>
              <el-radio-group v-model="handleForm.handle_result">
                <el-radio label="delete">删除内容</el-radio>
                <el-radio label="hide">隐藏内容</el-radio>
                <el-radio label="warn">警告作者</el-radio>
                <el-radio label="reject">驳回举报</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="处理说明">
              <el-input
                v-model="handleForm.handle_note"
                type="textarea"
                :rows="4"
                placeholder="请输入处理说明"
                maxlength="500"
                show-word-limit
              />
            </el-form-item>
          </el-form>
        </div>
      </div>
    </div>

    <template #footer>
      <el-button @click="handleClose">关闭</el-button>
      <el-button
        v-if="report && report.status === 'pending'"
        type="primary"
        :loading="submitting"
        @click="handleSubmit"
      >
        提交处理
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup>
  import { reportApi } from '@/api/report'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { ref, watch } from 'vue'

  const props = defineProps({
    visible: {
      type: Boolean,
      default: false,
    },
    reportId: {
      type: Number,
      default: null,
    },
  })

  const emit = defineEmits(['update:visible', 'handled'])

  const visible = ref(false)
  const loading = ref(false)
  const submitting = ref(false)
  const report = ref(null)

  const handleForm = ref({
    handle_result: 'delete',
    handle_note: '',
  })

  // 监听visible变化
  watch(
    () => props.visible,
    val => {
      visible.value = val
      if (val && props.reportId) {
        loadReportDetail()
      }
    }
  )

  watch(
    () => props.reportId,
    (val, oldVal) => {
      if (visible.value && val && val !== oldVal) {
        loadReportDetail()
      }
    }
  )

  watch(visible, val => {
    emit('update:visible', val)
  })

  // 加载举报详情
  const loadReportDetail = async () => {
    loading.value = true
    try {
      const response = await reportApi.getReportDetail(props.reportId)
      report.value = response
    } catch (error) {
      console.error('加载举报详情失败:', error)
      ElMessage.error('加载举报详情失败')
    } finally {
      loading.value = false
    }
  }

  // 提交处理
  const handleSubmit = async () => {
    if (!handleForm.value.handle_result) {
      ElMessage.warning('请选择处理结果')
      return
    }

    try {
      await ElMessageBox.confirm('确认要执行此操作吗？', '确认处理', {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: 'warning',
      })
    } catch {
      return
    }

    submitting.value = true
    try {
      await reportApi.handleReport(props.reportId, {
        handle_result: handleForm.value.handle_result,
        handle_note: handleForm.value.handle_note,
      })

      ElMessage.success('处理成功')
      emit('handled')
      handleClose()
    } catch (error) {
      console.error('处理举报失败:', error)
      ElMessage.error(error?.message || '处理失败')
    } finally {
      submitting.value = false
    }
  }

  // 关闭对话框
  const handleClose = () => {
    visible.value = false
    report.value = null
    handleForm.value = {
      handle_result: 'delete',
      handle_note: '',
    }
  }

  // 获取状态类型
  const getStatusType = status => {
    const typeMap = {
      pending: 'warning',
      reviewing: 'info',
      resolved: 'success',
      processed: 'success',
      rejected: 'danger',
      ignored: 'danger',
    }
    return typeMap[status] || 'info'
  }

  // 获取处理结果类型
  const getResultType = result => {
    const typeMap = {
      delete: 'danger',
      hide: 'warning',
      warn: 'info',
      reject: 'info',
    }
    return typeMap[result] || 'info'
  }

  // 格式化日期时间
  const formatDateTime = dateString => {
    if (!dateString) {
      return '-'
    }
    const date = new Date(dateString)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }
</script>

<style scoped>
  .mt-4 {
    margin-top: 16px;
  }
</style>
