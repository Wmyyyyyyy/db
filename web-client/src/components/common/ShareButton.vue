<template>
  <el-button 
    :icon="Link" 
    :text="text" 
    :circle="circle"
    @click="handleCopyLink"
  >
    <span v-if="!circle">复制链接</span>
  </el-button>
</template>

<script setup>
import { Link } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useClipboard } from '@vueuse/core'

const props = defineProps({
  contentType: {
    type: String,
    required: true,
    validator: (value) => ['blog', 'question', 'column', 'user', 'dynamic'].includes(value)
  },
  contentId: {
    type: [Number, String],
    required: true
  },
  text: {
    type: Boolean,
    default: false
  },
  circle: {
    type: Boolean,
    default: false
  }
})

const { copy } = useClipboard()

// 生成分享链接
const generateShareUrl = () => {
  const baseUrl = window.location.origin
  let path = ''
  
  switch (props.contentType) {
    case 'blog':
      path = `/blog/${props.contentId}`
      break
    case 'question':
      path = `/qa/${props.contentId}`
      break
    case 'column':
      path = `/column/${props.contentId}`
      break
    case 'user':
      path = `/user/${props.contentId}`
      break
    case 'dynamic':
      path = `/dynamics/${props.contentId}`
      break
    default:
      path = '/'
  }
  
  return `${baseUrl}${path}`
}

// 复制链接
const handleCopyLink = async () => {
  try {
    const url = generateShareUrl()
    await copy(url)
    ElMessage.success('链接已复制到剪贴板')
  } catch (error) {
    console.error('复制失败:', error)
    ElMessage.error('复制失败，请重试')
  }
}
</script>

<style scoped>
/* 无需额外样式 */
</style>
