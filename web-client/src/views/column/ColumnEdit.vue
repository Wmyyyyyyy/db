<template>
  <div class="column-edit-page min-h-screen bg-slate-50">
    <div class="max-w-3xl mx-auto px-4 py-8">
      <!-- 页面标题 -->
      <div class="mb-6">
        <h1 class="text-3xl font-bold font-serif text-slate-800">编辑专栏</h1>
        <p class="text-slate-600 mt-2">修改专栏信息</p>
      </div>

      <!-- 加载状态 -->
      <div v-if="loading" class="flex justify-center items-center py-20">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>

      <!-- 表单 -->
      <div v-else-if="column" class="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" size="large">
          <!-- 专栏名称 -->
          <el-form-item label="专栏名称" prop="name">
            <el-input
              v-model="form.name"
              placeholder="请输入专栏名称"
              maxlength="100"
              show-word-limit
            />
          </el-form-item>

          <!-- 专栏描述 -->
          <el-form-item label="专栏描述" prop="description">
            <el-input
              v-model="form.description"
              type="textarea"
              :rows="4"
              placeholder="请输入专栏描述"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>

          <!-- 封面图 -->
          <el-form-item label="专栏封面">
            <div class="flex items-start gap-4">
              <div
                v-if="form.cover_image"
                class="relative w-64 h-40 rounded-lg overflow-hidden border border-slate-200"
              >
                <img :src="form.cover_image" alt="专栏封面" class="w-full h-full object-cover" />
                <button
                  type="button"
                  class="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                  @click="removeCoverImage"
                >
                  <el-icon><Close /></el-icon>
                </button>
              </div>
              <el-upload
                v-else
                class="cover-uploader"
                :show-file-list="false"
                :before-upload="beforeCoverUpload"
                :http-request="handleCoverUpload"
                accept="image/*"
              >
                <div class="upload-trigger">
                  <el-icon class="text-2xl text-slate-400"><Plus /></el-icon>
                  <div class="text-sm text-slate-500 mt-2">上传封面图</div>
                </div>
              </el-upload>
            </div>
            <div class="text-xs text-slate-500 mt-2">
              建议尺寸：1200x400px，支持JPG、PNG格式，大小不超过5MB
            </div>
          </el-form-item>

          <!-- 操作按钮 -->
          <el-form-item>
            <div class="flex gap-3">
              <el-button type="primary" size="large" :loading="saving" @click="handleSave">
                保存修改
              </el-button>
              <el-button size="large" @click="handleCancel"> 取消 </el-button>
            </div>
          </el-form-item>
        </el-form>
      </div>

      <!-- 错误状态 -->
      <div v-else class="text-center py-20">
        <svg
          class="w-16 h-16 mx-auto text-slate-400 mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <p class="text-slate-600 text-lg">专栏不存在或无权限编辑</p>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { columnApi } from '@/api/column'
  import { uploadApi } from '@/api/upload'
  import { useAuthStore } from '@/stores/auth'
  import { getData, isSuccess } from '@/utils/response'
  import { toColumnDetailLocation } from '@/utils/semantic-url'
  import { Close, Plus } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { computed, onUnmounted, ref, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'

  const route = useRoute()
  const router = useRouter()
  const authStore = useAuthStore()

  const formRef = ref(null)

  const loading = ref(false)
  const saving = ref(false)
  const column = ref(null)
  const isPageActive = ref(true)

  const form = ref({
    name: '',
    description: '',
    cover_image: '',
  })

  const requestVersion = {
    load: 0,
    save: 0,
    upload: 0,
  }

  const rules = {
    name: [
      { required: true, message: '请输入专栏名称', trigger: 'blur' },
      { min: 2, max: 100, message: '专栏名称长度在 2 到 100 个字符之间', trigger: 'blur' },
    ],
    description: [
      { required: true, message: '请输入专栏描述', trigger: 'blur' },
      { min: 2, max: 500, message: '专栏描述长度在 2 到 500 个字符之间', trigger: 'blur' },
    ],
  }

  const columnId = computed(() => Number.parseInt(route.params.id, 10) || 0)

  const isRequestActive = (key, version) => {
    return isPageActive.value && requestVersion[key] === version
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

  const loadColumn = async () => {
    if (!columnId.value) {
      column.value = null
      loading.value = false
      return
    }

    const version = ++requestVersion.load
    loading.value = true

    try {
      const response = await columnApi.getColumnDetail(columnId.value)
      if (!isRequestActive('load', version)) return

      if (isSuccess(response)) {
        column.value = getData(response)
        form.value = {
          name: column.value?.name || '',
          description: column.value?.description || '',
          cover_image: column.value?.cover_image || '',
        }
      } else {
        ElMessage.error('获取专栏信息失败')
        await safePush('/columns')
      }
    } catch (error) {
      if (!isRequestActive('load', version)) return
      console.error('load column failed:', error)
      ElMessage.error('加载专栏失败')
      await safePush('/columns')
    } finally {
      if (isRequestActive('load', version)) {
        loading.value = false
      }
    }
  }

  const beforeCoverUpload = file => {
    const isImage = file.type.startsWith('image/')
    const isLt5M = file.size / 1024 / 1024 < 5

    if (!isImage) {
      ElMessage.error('只能上传图片文件')
      return false
    }
    if (!isLt5M) {
      ElMessage.error('图片大小不能超过 5MB')
      return false
    }
    return true
  }

  const handleCoverUpload = async ({ file }) => {
    const version = ++requestVersion.upload

    try {
      const response = await uploadApi.uploadImage(file)
      if (!isRequestActive('upload', version)) return

      if (isSuccess(response)) {
        const data = getData(response)
        form.value.cover_image = data?.compressed_image || data?.original_image || data?.url || ''
        ElMessage.success('封面图上传成功')
      } else {
        ElMessage.error('封面图上传失败')
      }
    } catch (error) {
      if (!isRequestActive('upload', version)) return
      console.error('upload cover failed:', error)
      ElMessage.error(error?.response?.data?.message || error?.message || '封面图上传失败')
    }
  }

  const removeCoverImage = () => {
    form.value.cover_image = ''
  }

  const handleSave = async () => {
    if (!formRef.value || saving.value) return

    try {
      await formRef.value.validate()

      await ElMessageBox.confirm('确定要保存修改吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'info',
      })
    } catch (error) {
      const reason = String(error || '')
      if (reason !== 'cancel' && reason !== 'close') {
        console.error('validate/confirm failed:', error)
      }
      return
    }

    const version = ++requestVersion.save
    saving.value = true

    try {
      const response = await columnApi.updateColumn(columnId.value, form.value)
      if (!isRequestActive('save', version)) return

      if (isSuccess(response)) {
        ElMessage.success('专栏更新成功')
        const target = toColumnDetailLocation(columnId.value, form.value.name)
        if (target) {
          await safePush(target)
        }
      } else {
        ElMessage.error('专栏更新失败')
      }
    } catch (error) {
      if (!isRequestActive('save', version)) return
      console.error('save column failed:', error)
      ElMessage.error(error?.response?.data?.message || '保存失败')
    } finally {
      if (isRequestActive('save', version)) {
        saving.value = false
      }
    }
  }

  const handleCancel = async () => {
    try {
      await ElMessageBox.confirm('确定要取消吗？未保存的修改将丢失', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '继续编辑',
        type: 'warning',
      })

      const target = toColumnDetailLocation(columnId.value, form.value.name || column.value?.name)
      if (target) {
        await safePush(target)
      }
    } catch {
      // user continues editing
    }
  }

  watch(
    () => route.params.id,
    async () => {
      if (!authStore.isAuthenticated) {
        ElMessage.warning('请先登录')
        await safePush({
          path: '/login',
          query: { redirect: route.fullPath },
        })
        return
      }

      loadColumn()
    },
    { immediate: true }
  )

  onUnmounted(() => {
    isPageActive.value = false
    requestVersion.load += 1
    requestVersion.save += 1
    requestVersion.upload += 1
  })
</script>

<style scoped>
  .cover-uploader :deep(.el-upload) {
    border: 1px dashed #e2e8f0;
    border-radius: 8px;
    cursor: pointer;
    position: relative;
    overflow: hidden;
    transition: all 0.2s;
  }

  .cover-uploader :deep(.el-upload:hover) {
    border-color: #3b82f6;
  }

  .upload-trigger {
    width: 240px;
    height: 150px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background-color: #f8fafc;
  }
</style>
