<template>
  <div class="blog-editor">
    <div ref="editorRef" class="vditor-container"></div>

    <!-- 格式化预览对话框 -->
    <FormatPreviewDialog
      v-model="showFormatPreview"
      :original-content="originalContent"
      @apply="applyFormat"
      @cancel="cancelFormat"
    />
  </div>
</template>

<script setup>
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
})

const emit = defineEmits(['update:modelValue', 'change'])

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
  handleAutoFormat,
} = useBlogEditor(props, emit)

defineExpose({
  getValue,
  getHTML,
  setValue,
  clear,
  handleAutoFormat,
})
</script>

<style scoped src="./BlogEditor.css"></style>

