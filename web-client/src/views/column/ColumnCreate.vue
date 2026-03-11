<template>
  <div class="column-create-page min-h-screen bg-background">
    <div class="max-w-3xl mx-auto px-4 py-8">
      <div class="mb-6">
        <h1 class="text-3xl font-bold font-serif text-foreground">创建专栏</h1>
        <p class="text-muted-foreground mt-2">创建一个专栏来组织你的文章</p>
      </div>

      <div class="bg-card rounded-xl shadow-sm border border-border p-8">
        <el-form ref="formRef" :model="formData" :rules="rules" label-position="top" size="large">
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
                <div class="el-upload__text">拖拽图片到此处或 <em>点击上传</em></div>
                <template #tip>
                  <div class="el-upload__tip">支持 JPG、PNG、GIF、WebP 格式，最大 5MB</div>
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
                circle
                class="absolute top-2 right-2"
                @click="handleRemoveImage"
              >
                <el-icon><Delete /></el-icon>
              </el-button>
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
  import { columnApi } from '@/api/column'
  import { uploadApi } from '@/api/upload'
  import { useAuthStore } from '@/stores/auth'
  import { getCreatedId, getData, isSuccess } from '@/utils/response'
  import { toColumnDetailLocation } from '@/utils/semantic-url'
  import { Delete, UploadFilled } from '@element-plus/icons-vue'
  import { ElMessage } from 'element-plus'
  import { onMounted, onUnmounted, reactive, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'

  const router = useRouter()
  const route = useRoute()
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
    description: [{ max: 500, message: '专栏描述不能超过 500 个字符', trigger: 'blur' }],
  }

  const coverImagePreview = ref('')
  const coverImageFile = ref(null)
  const submitting = ref(false)
  const uploadError = ref('')
  const isPageActive = ref(true)
  const requestVersion = ref(0)

  const isRequestActive = version => {
    return isPageActive.value && requestVersion.value === version
  }

  const safePush = async target => {
    try {
      await router.push(target)
    } catch (error) {
      const message = String(error?.message || '')
      if (
        error?.name === 'NavigationDuplicated' ||
        message.includes('Avoided redundant navigation')
      ) {
        return
      }
      console.error('route navigation failed:', error)
    }
  }

  const handleFileChange = uploadFile => {
    uploadError.value = ''

    const file = uploadFile.raw
    if (!file) return

    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
    if (!validTypes.includes(file.type)) {
      uploadError.value = '仅支持 JPG、PNG、GIF、WebP 格式的图片'
      return
    }

    const maxSize = 5 * 1024 * 1024
    if (file.size > maxSize) {
      uploadError.value = '图片大小不能超过 5MB'
      return
    }

    const reader = new FileReader()
    reader.onload = event => {
      if (!isPageActive.value) return
      coverImagePreview.value = event?.target?.result || ''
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
      const response = await uploadApi.uploadImage(coverImageFile.value, {
        compress: true,
        maxWidth: 1600,
        maxHeight: 900,
        quality: 0.85,
      })

      if (!isSuccess(response)) {
        throw new Error('上传封面图失败')
      }

      const data = getData(response)
      return data?.compressed_image || data?.original_image || data?.url || ''
    } catch (error) {
      console.error('upload cover failed:', error)
      throw new Error(error?.message || '上传封面图失败')
    }
  }

  const handleSubmit = async () => {
    if (!formRef.value || submitting.value) return

    try {
      await formRef.value.validate()
    } catch {
      return
    }

    const version = ++requestVersion.value
    submitting.value = true

    try {
      if (coverImageFile.value) {
        formData.cover_image = await uploadCoverImage()
        if (!isRequestActive(version)) return
      }

      const response = await columnApi.createColumn({
        name: formData.name.trim(),
        description: formData.description.trim(),
        cover_image: formData.cover_image,
      })

      if (!isRequestActive(version)) return

      const columnId = getCreatedId(response)
      if (columnId) {
        ElMessage.success('专栏创建成功')
        const target = toColumnDetailLocation(columnId, formData.name)
        if (target) {
          await safePush(target)
        }
      } else {
        ElMessage.error('创建专栏失败')
      }
    } catch (error) {
      if (!isRequestActive(version)) return
      console.error('create column failed:', error)
      ElMessage.error(error?.message || '创建专栏失败')
    } finally {
      if (isRequestActive(version)) {
        submitting.value = false
      }
    }
  }

  const handleCancel = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back()
      return
    }
    safePush('/columns')
  }

  onMounted(() => {
    if (authStore.isAuthenticated) return

    ElMessage.warning('请先登录')
    safePush({
      path: '/login',
      query: { redirect: route.fullPath },
    })
  })

  onUnmounted(() => {
    isPageActive.value = false
    requestVersion.value += 1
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
