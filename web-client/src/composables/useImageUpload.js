import { ref } from 'vue'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'
import { toAbsoluteImageURL } from '@/utils/envConfig'
import { showFriendlyError, showSuccess } from '@/utils/friendly-error'
import { uploadApi } from '@/api/upload'

export function useImageUpload(vditorRef) {
  const handleUploadImage = async files => {
    const file = files?.[0]
    if (!file) return null

    try {
      const response = await uploadApi.uploadImage(file)
      if (!isSuccess(response)) {
        throw new Error(getErrorMessage(response))
      }

      const data = getData(response)
      const imageUrl = toAbsoluteImageURL(data?.url)
      if (!imageUrl) {
        throw new Error('图片上传失败：未返回 URL')
      }

      const vditor = vditorRef.value
      if (!vditor) {
        throw new Error('编辑器未初始化')
      }

      vditor.insertValue(`![${file.name}](${imageUrl})\n`)
      showSuccess('图片上传成功')
    } catch (error) {
      showFriendlyError('upload-failed', error, {
        onRetry: () => handleUploadImage(files),
      })
    }

    return null
  }

  return {
    handleUploadImage,
  }
}
