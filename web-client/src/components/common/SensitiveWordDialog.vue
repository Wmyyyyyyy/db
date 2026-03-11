<template>
  <el-dialog
    v-model="visible"
    title="敏感词警告"
    width="500px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    class="sensitive-word-dialog"
  >
    <div class="warning-content">
      <div class="warning-icon">
        <el-icon :size="48" color="#E6A23C">
          <WarningFilled />
        </el-icon>
      </div>

      <p class="warning-message">{{ message }}</p>

      <div class="sensitive-words-section">
        <h4>检测到的敏感词：</h4>
        <div class="word-tags">
          <el-tag
            v-for="word in displayWords"
            :key="word.word"
            :type="getWordTagType(word.level)"
            effect="dark"
            class="word-tag"
          >
            {{ word.word }}
            <span class="word-level">({{ getLevelText(word.level) }})</span>
          </el-tag>
          <el-tag
            v-if="detectedWords.length > maxDisplayWords"
            type="info"
            effect="plain"
            class="word-tag"
          >
            +{{ detectedWords.length - maxDisplayWords }} 个
          </el-tag>
        </div>
      </div>

      <el-alert
        v-if="canForcePublish"
        type="warning"
        :closable="false"
        show-icon
        class="force-publish-notice"
      >
        <template #title> 您可以选择修改内容后重新发布，或强制发布等待审核 </template>
        <p>强制发布的内容将进入审核队列，审核通过后才会公开显示。</p>
      </el-alert>

      <el-alert v-else type="error" :closable="false" show-icon class="block-notice">
        <template #title> 内容包含高风险敏感词，无法发布 </template>
        <p>请修改内容后重新提交。</p>
      </el-alert>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleCancel">
          {{ canForcePublish ? '返回修改' : '关闭' }}
        </el-button>
        <el-button v-if="canForcePublish" type="warning" @click="handleForcePublish">
          强制发布
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
  import { computed } from 'vue'
  import { WarningFilled } from '@element-plus/icons-vue'

  const props = defineProps({
    modelValue: {
      type: Boolean,
      default: false,
    },
    message: {
      type: String,
      default: '内容包含敏感词',
    },
    detectedWords: {
      type: Array,
      default: () => [],
    },
    canForcePublish: {
      type: Boolean,
      default: false,
    },
    riskLevel: {
      type: String,
      default: 'MEDIUM',
    },
    maxDisplayWords: {
      type: Number,
      default: 10,
    },
  })

  const emit = defineEmits(['update:modelValue', 'cancel', 'force-publish'])

  const visible = computed({
    get: () => props.modelValue,
    set: val => emit('update:modelValue', val),
  })

  const displayWords = computed(() => {
    return props.detectedWords.slice(0, props.maxDisplayWords)
  })

  const getWordTagType = level => {
    const typeMap = {
      low: 'info',
      medium: 'warning',
      high: 'danger',
      critical: 'danger',
    }
    return typeMap[level] || 'warning'
  }

  const getLevelText = level => {
    const textMap = {
      low: '低风险',
      medium: '中风险',
      high: '高风险',
      critical: '严重',
    }
    return textMap[level] || '中风险'
  }

  const handleCancel = () => {
    emit('cancel')
    visible.value = false
  }

  const handleForcePublish = () => {
    emit('force-publish')
    visible.value = false
  }
</script>

<style scoped>
  .sensitive-word-dialog :deep(.el-dialog__header) {
    background-color: #fdf6ec;
    border-bottom: 1px solid #f5dab1;
  }

  .sensitive-word-dialog :deep(.el-dialog__title) {
    color: #e6a23c;
    font-weight: bold;
  }

  .warning-content {
    text-align: center;
  }

  .warning-icon {
    margin-bottom: 16px;
  }

  .warning-message {
    font-size: 16px;
    color: #606266;
    margin-bottom: 20px;
  }

  .sensitive-words-section {
    background-color: #fdf6ec;
    padding: 16px;
    border-radius: 8px;
    margin-bottom: 20px;
    text-align: left;
  }

  .sensitive-words-section h4 {
    margin: 0 0 12px 0;
    color: #909399;
    font-size: 14px;
  }

  .word-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .word-tag {
    display: inline-flex;
    align-items: center;
  }

  .word-level {
    font-size: 12px;
    margin-left: 4px;
    opacity: 0.8;
  }

  .force-publish-notice,
  .block-notice {
    text-align: left;
  }

  .force-publish-notice :deep(.el-alert__description),
  .block-notice :deep(.el-alert__description) {
    margin-top: 8px;
  }

  .dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
  }
</style>
