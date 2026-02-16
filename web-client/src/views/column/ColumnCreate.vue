<template>
  <div class="column-create-page min-h-screen bg-background">
    <div class="max-w-3xl mx-auto px-4 py-8">
      <div class="mb-6">
        <h1 class="text-3xl font-bold font-serif text-foreground">创建专栏</h1>
        <p class="text-muted-foreground mt-2">创建一个专栏来组织你的文章</p>
      </div>

      <div class="bg-card rounded-xl shadow-sm border border-border p-8">
        <el-form ref="formRef"
:model="formData"
:rules="rules"
label-position="top"
size="large">
          <el-form-item label="专栏名称" prop="name">
            <el-input
              v-model="formData.name"
              placeholder="请输入专栏名称"
              maxlength="100"
              show-word-limit
            />
          </el-form-item>

          <el-form-item label="专栏描述" prop="description">
            <el-input
              v-model="formData.description"
              type="textarea"
              :rows="4"
              placeholder="请输入专栏描述"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>

          <el-form-item label="封面图">
            <div v-if="!coverImagePreview" class="w-full">
              <el-upload
                ref="uploadRef"
                class="cover-uploader"
                drag
                :auto-upload="false"
                :show-file-list="false"
                accept="image/jpeg,image/png,image/gif,image/webp"
                :on-change="handleFileChange"
              >
                <el-icon class="el-icon--upload"><upload-filled /></el-icon>
                <div class="el-upload__text">
                  拖拽图片到此处或 <em>点击上传</em>
                </div>
                <template #tip>
                  <div class="el-upload__tip">
                    支持 JPG、PNG、GIF、WebP 格式，最大 5MB
                  </div>
                </template>
              </el-upload>
            </div>
            <div v-else class="relative w-full">
              <img
                :src="coverImagePreview"
                alt="封面预览"
                class="w-full h-64 object-cover rounded-lg"
              />
              <el-button
                type="danger"
                :icon="Delete"
                circle
                class="absolute top-2 right-2"
                @click="handleRemoveImage"
              />
            </div>
            <p v-if="uploadError" class="text-xs text-red-500 mt-1">
              {{ uploadError }}
            </p>
          </el-form-item>

          <el-form-item>
            <div class="flex gap-3">
              <el-button type="primary" :loading="submitting" @click="handleSubmit">
                创建专栏
              </el-button>
              <el-button @click="handleCancel"> 取消 </el-button>
            </div>
          </el-form-item>
        </el-form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { UploadFilled, Delete } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { columnApi } from '@/api/column'
import { uploadApi } from '@/api/upload'
import { isSuccess, getData, getCreatedId } from '@/utils/response'

const router = useRouter()
const authStore = useAuthStore()
const formRef = ref(null)
const uploadRef = ref(null)

const formData = reactive({
  name: '',
  description: '',
  cover_image: '',
})

const rules = {
  name: [
    { required: true, message: '请输入专栏名称', trigger: 'blur' },
    { min: 2, max: 100, message: '专栏名称长度在 2 到 100 个字符', trigger: 'blur' },
  ],
  description: [
    { max: 500, message: '专栏描述不能超过 500 个字符', trigger: 'blur' },
  ],
}

const coverImagePreview = ref('')
const coverImageFile = ref(null)
const submitting = ref(false)
const uploadError = ref('')

const handleFileChange = (uploadFile) => {
  uploadError.value = ''

  const file = uploadFile.raw
  if (!file) return

  const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
  if (!validTypes.includes(file.type)) {
    uploadError.value = '只支持 JPG、PNG、GIF、WebP 格式的图片'
    return
  }

  const maxSize = 5 * 1024 * 1024
  if (file.size > maxSize) {
    uploadError.value = '图片大小不能超过 5MB'
    return
  }

  const reader = new FileReader()
  reader.onload = e => {
    coverImagePreview.value = e.target.result
  }
  reader.readAsDataURL(file)

  coverImageFile.value = file
}

const handleRemoveImage = () => {
  coverImagePreview.value = ''
  coverImageFile.value = null
  formData.cover_image = ''
  if (uploadRef.value) {
    uploadRef.value.clearFiles()
  }
}

const uploadCoverImage = async () => {
  if (!coverImageFile.value) return ''

  try {
    const formDataObj = new FormData()
    formDataObj.append('image', coverImageFile.value)

    const response = await uploadApi.uploadImage(formDataObj)
    if (isSuccess(response)) {
      const data = getData(response)
      return data?.url || ''
    }
  } catch (error) {
    console.error('上传封面图失败:', error)
    throw new Error('上传封面图失败')
  }
}

const handleSubmit = async () => {
  if (!formRef.value) return

  try {
    await formRef.value.validate()
  } catch {
    return
  }

  submitting.value = true

  try {
    if (coverImageFile.value) {
      formData.cover_image = await uploadCoverImage()
    }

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

const handleCancel = () => {
  router.back()
}

onMounted(() => {
  if (!authStore.isAuthenticated) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }
})
</script>

<style scoped>
.cover-uploader :deep(.el-upload-dragger) {
  padding: 40px;
}

.cover-uploader :deep(.el-icon--upload) {
  font-size: 48px;
  color: var(--el-text-color-placeholder);
  margin-bottom: 8px;
}

.cover-uploader :deep(.el-upload__text) {
  color: var(--el-text-color-regular);
}
</style>
