<template>
  <div class="min-h-screen bg-slate-50 py-8">
    <div class="max-w-3xl mx-auto px-4">
      <!-- 页面头部 -->
      <div class="mb-6">
        <h1 class="text-3xl font-bold font-serif text-slate-800 mb-2">
          创建专栏
        </h1>
        <p class="text-slate-600">创建一个专栏来组织你的文章</p>
      </div>

      <!-- 表单 -->
      <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <form @submit.prevent="handleSubmit">
          <!-- 专栏名称 -->
          <div class="mb-6">
            <label
              for="name"
              class="block text-sm font-medium text-slate-700 mb-2"
            >
              专栏名称 <span class="text-red-500">*</span>
            </label>
            <input
              id="name"
              v-model="formData.name"
              type="text"
              required
              maxlength="100"
              placeholder="请输入专栏名称"
              class="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all duration-200 text-base text-slate-800 placeholder:text-slate-400"
            />
            <p class="text-xs text-slate-500 mt-1">
              {{ formData.name.length }}/100
            </p>
          </div>

          <!-- 专栏描述 -->
          <div class="mb-6">
            <label
              for="description"
              class="block text-sm font-medium text-slate-700 mb-2"
            >
              专栏描述
            </label>
            <textarea
              id="description"
              v-model="formData.description"
              rows="4"
              maxlength="500"
              placeholder="请输入专栏描述"
              class="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all duration-200 text-base text-slate-800 placeholder:text-slate-400 resize-none"
            ></textarea>
            <p class="text-xs text-slate-500 mt-1">
              {{ formData.description.length }}/500
            </p>
          </div>

          <!-- 封面图 -->
          <div class="mb-6">
            <label class="block text-sm font-medium text-slate-700 mb-2">
              封面图
            </label>
            <div
              v-if="!coverImagePreview"
              class="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors duration-200"
            >
              <input
                ref="fileInput"
                type="file"
                accept="image/*"
                @change="handleFileChange"
                class="hidden"
              />
              <button
                type="button"
                @click="$refs.fileInput.click()"
                class="inline-flex flex-col items-center"
              >
                <svg
                  class="w-12 h-12 text-slate-400 mb-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <span class="text-sm text-slate-600">点击上传封面图</span>
                <span class="text-xs text-slate-500 mt-1">
                  支持 JPG、PNG、GIF 格式，最大 5MB
                </span>
              </button>
            </div>
            <div v-else class="relative">
              <img
                :src="coverImagePreview"
                alt="封面预览"
                class="w-full h-64 object-cover rounded-lg"
              />
              <button
                type="button"
                @click="handleRemoveImage"
                class="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors duration-200"
              >
                <svg
                  class="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <p v-if="uploadError" class="text-xs text-red-500 mt-1">
              {{ uploadError }}
            </p>
          </div>

          <!-- 按钮组 -->
          <div class="flex items-center justify-end space-x-4 pt-4 border-t border-slate-200">
            <button
              type="button"
              @click="handleCancel"
              class="px-6 py-2.5 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 active:bg-slate-300 transition-colors duration-200 font-medium text-base"
            >
              取消
            </button>
            <button
              type="submit"
              :disabled="submitting || !formData.name.trim()"
              class="px-6 py-2.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 active:bg-blue-700 transition-colors duration-200 font-medium text-base disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {{ submitting ? '创建中...' : '创建专栏' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { columnApi } from '@/api/column'
import { uploadApi } from '@/api/upload'
import { isSuccess, getData, getCreatedId } from '@/utils/response'

const router = useRouter()

// 表单数据
const formData = reactive({
  name: '',
  description: '',
  cover_image: '',
})

// 状态
const coverImagePreview = ref('')
const coverImageFile = ref(null)
const submitting = ref(false)
const uploadError = ref('')
const fileInput = ref(null)

// 处理文件选择
const handleFileChange = (event) => {
  const file = event.target.files[0]
  if (!file) return

  uploadError.value = ''

  // 验证文件类型
  const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
  if (!validTypes.includes(file.type)) {
    uploadError.value = '只支持 JPG、PNG、GIF、WebP 格式的图片'
    return
  }

  // 验证文件大小（5MB）
  const maxSize = 5 * 1024 * 1024
  if (file.size > maxSize) {
    uploadError.value = '图片大小不能超过 5MB'
    return
  }

  // 预览图片
  const reader = new FileReader()
  reader.onload = (e) => {
    coverImagePreview.value = e.target.result
  }
  reader.readAsDataURL(file)

  coverImageFile.value = file
}

// 移除图片
const handleRemoveImage = () => {
  coverImagePreview.value = ''
  coverImageFile.value = null
  formData.cover_image = ''
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

// 上传封面图
const uploadCoverImage = async () => {
  if (!coverImageFile.value) return ''

  try {
    const formData = new FormData()
    formData.append('image', coverImageFile.value)  // 后端接收的字段名是 'image'

    const response = await uploadApi.uploadImage(formData)
    if (isSuccess(response)) {
      const data = getData(response)
      return data?.url || ''
    }
  } catch (error) {
    console.error('上传封面图失败:', error)
    throw new Error('上传封面图失败')
  }
}

// 提交表单
const handleSubmit = async () => {
  if (!formData.name.trim()) {
    ElMessage.warning('请输入专栏名称')
    return
  }

  submitting.value = true

  try {
    // 上传封面图
    if (coverImageFile.value) {
      formData.cover_image = await uploadCoverImage()
    }

    // 创建专栏
    const response = await columnApi.createColumn({
      name: formData.name.trim(),
      description: formData.description.trim(),
      cover_image: formData.cover_image,
    })

    const columnId = getCreatedId(response)
    if (columnId) {
      ElMessage.success('专栏创建成功')
      router.push(`/columns/${columnId}`)
    } else {
      ElMessage.error('创建专栏失败')
    }
  } catch (error) {
    console.error('创建专栏失败:', error)
    ElMessage.error(error.message || '创建专栏失败')
  } finally {
    submitting.value = false
  }
}

// 取消
const handleCancel = () => {
  router.back()
}
</script>
