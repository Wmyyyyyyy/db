<template>
  <div class="blog-editor">
    <div v-if="!isEditorReady && !editorError" class="editor-loading">
      <div class="loading-spinner"></div>
      <span>编辑器加载中...</span>
    </div>
    
    <div v-if="editorError" class="editor-error">
      <el-icon :size="24"><Warning /></el-icon>
      <span>{{ editorError }}</span>
      <el-button type="primary" size="small" @click="retryInit">重试</el-button>
    </div>
    
    <div 
      ref="editorRef" 
      class="vditor-container"
      :class="{ 'editor-hidden': !isEditorReady }"
    ></div>

    <FormatPreviewDialog
      v-model="showFormatPreview"
      :original-content="originalContent"
      @apply="applyFormat"
      @cancel="cancelFormat"
    />
  </div>
</template>

<script setup>
import { Warning } from '@element-plus/icons-vue'
import FormatPreviewDialog from './FormatPreviewDialog.vue'
import { useBlogEditor } from '@/composables/useBlogEditor'

const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  placeholder: {
    type: String,
    default: '请输入内容...',
  },
  height: {
    type: String,
    default: '500px',
  },
  theme: {
    type: String,
    default: 'classic',
    validator: value => ['classic', 'dark'].includes(value),
  },
  mode: {
    type: String,
    default: 'ir',
    validator: value => ['ir', 'wysiwyg', 'sv'].includes(value),
  },
})

const emit = defineEmits(['update:modelValue', 'change', 'ready', 'focus', 'blur'])

const {
  editorRef,
  showFormatPreview,
  originalContent,
  applyFormat,
  cancelFormat,
  getValue,
  getHTML,
  setValue,
  clear,
  focus,
  blur,
  handleAutoFormat,
  isEditorReady,
  editorError,
} = useBlogEditor(props, emit)

const retryInit = () => {
  window.location.reload()
}

defineExpose({
  getValue,
  getHTML,
  setValue,
  clear,
  focus,
  blur,
  handleAutoFormat,
  isReady: isEditorReady,
})
</script>

<style scoped src="./BlogEditor.css"></style>

<style scoped>
.editor-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: var(--el-text-color-secondary);
  gap: 12px;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--el-border-color);
  border-top-color: var(--el-color-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.editor-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: var(--el-color-danger);
  gap: 12px;
}

.editor-hidden {
  visibility: hidden;
  position: absolute;
  top: 0;
  left: 0;
}
</style>
