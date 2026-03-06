import { ref } from 'vue'

export function useSensitiveWord() {
  const sensitiveWordDialogVisible = ref(false)
  const sensitiveWordMessage = ref('')
  const detectedWords = ref([])
  const canForcePublish = ref(false)
  const riskLevel = ref('MEDIUM')
  const pendingPublishData = ref(null)

  const handleSensitiveWordResponse = errorData => {
    const errors = errorData.errors || errorData

    sensitiveWordMessage.value = errorData.message || '内容包含敏感词'
    detectedWords.value = errors.detected_words || []
    canForcePublish.value = Boolean(errors.can_force_publish)
    riskLevel.value = errors.risk_level || 'MEDIUM'
    pendingPublishData.value = null
    sensitiveWordDialogVisible.value = true
  }

  const isSensitiveWordError = errorData =>
    Boolean(errorData?.detected_words || errorData?.errors?.detected_words)

  const handleSensitiveWordCancel = () => {
    sensitiveWordDialogVisible.value = false
    pendingPublishData.value = null
  }

  const setPendingPublishData = data => {
    pendingPublishData.value = data
  }

  const resetSensitiveWordState = () => {
    sensitiveWordDialogVisible.value = false
    sensitiveWordMessage.value = ''
    detectedWords.value = []
    canForcePublish.value = false
    riskLevel.value = 'MEDIUM'
    pendingPublishData.value = null
  }

  return {
    sensitiveWordDialogVisible,
    sensitiveWordMessage,
    detectedWords,
    canForcePublish,
    riskLevel,
    pendingPublishData,
    handleSensitiveWordResponse,
    isSensitiveWordError,
    handleSensitiveWordCancel,
    setPendingPublishData,
    resetSensitiveWordState,
  }
}
