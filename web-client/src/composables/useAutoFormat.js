import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { fullFormat } from '@/utils/vditor-formatter-adapter'

export function useAutoFormat(vditorRef) {
  const isFormatting = ref(false)

  const handleAutoFormat = () => {
    const vditor = vditorRef.value
    if (!vditor) {
      ElMessage.warning('编辑器未就绪')
      return
    }

    const content = vditor.getValue()
    if (!content || content.trim().length === 0) {
      ElMessage.warning('编辑器内容为空，无需排版')
      return
    }

    isFormatting.value = true

    try {
      const result = fullFormat(content)

      if (!result.content || result.content.trim().length === 0) {
        ElMessage.error('排版失败，请重试')
        return
      }

      vditor.setValue(result.content)
      ElMessage.success('排版完成')
    } catch (error) {
      console.error('排版出错:', error)
      ElMessage.error('排版失败: ' + (error.message || '未知错误'))
    } finally {
      isFormatting.value = false
    }
  }

  return {
    isFormatting,
    handleAutoFormat,
  }
}
