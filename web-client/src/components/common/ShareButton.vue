<template>
  <el-button :text="text" :circle="circle" @click="handleCopyLink">
    <el-icon>
      <Link />
    </el-icon>
    <span v-if="!circle">复制链接</span>
  </el-button>
</template>

<script setup>
import { Link } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useClipboard } from '@vueuse/core'
import { toBlogPath, toColumnPath, toDynamicPath } from '@/utils/semantic-url'

const props = defineProps({
  contentType: {
    type: String,
    required: true,
    validator: value => ['blog', 'column', 'user', 'dynamic'].includes(value),
  },
  contentId: {
    type: [Number, String],
    required: true,
  },
  slugText: {
    type: String,
    default: '',
  },
  text: {
    type: Boolean,
    default: false,
  },
  circle: {
    type: Boolean,
    default: false,
  },
})

const { copy } = useClipboard()

// 生成分享链接
const generateShareUrl = () => {
  const baseUrl = window.location.origin
  let path = ''

  switch (props.contentType) {
  case 'blog':
    path = toBlogPath(props.contentId, props.slugText)
    break
  case 'column':
    path = toColumnPath(props.contentId, props.slugText)
    break
  case 'user':
    path = `/user/${props.contentId}`
    break
  case 'dynamic':
    path = toDynamicPath(props.contentId, props.slugText)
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
