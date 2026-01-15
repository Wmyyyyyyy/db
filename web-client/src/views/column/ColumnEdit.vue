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
        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          size="large"
        >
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
                <img
                  :src="form.cover_image"
                  alt="专栏封面"
                  class="w-full h-full object-cover"
                />
                <button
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
              <el-button
                type="primary"
                size="large"
                :loading="saving"
                @click="handleSave"
              >
                保存修改
              </el-button>
              <el-button size="large" @click="handleCancel">
                取消
              </el-button>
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
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Close } from '@element-plus/icons-vue'
import { columnApi } from '@/api/column'
import { uploadApi } from '@/api/upload'
import { isSuccess, getData } from '@/utils/response'

const route = useRoute()
const router = useRouter()

// 表单引用
const formRef = ref(null)

// 状态
const loading = ref(false)
const saving = ref(false)
const column = ref(null)

// 表单数据
const form = ref({
  name: '',
  description: '',
  cover_image: '',
})

// 验证规则
const rules = {
  name: [
    { required: true, message: '请输入专栏名称', trigger: 'blur' },
    { min: 2, max: 100, message: '专栏名称长度在2到100个字符之间', trigger: 'blur' },
  ],
  description: [
    { required: true, message: '请输入专栏描述', trigger: 'blur' },
    { min: 10, max: 500, message: '专栏描述长度在10到500个字符之间', trigger: 'blur' },
  ],
}

// 获取专栏ID
const columnId = parseInt(route.params.id)

// 加载专栏详情
const loadColumn = async () => {
  loading.value = true
  try {
    const response = await columnApi.getColumnDetail(columnId)
    if (isSuccess(response)) {
      column.value = getData(response)
      
      // 填充表单
      form.value = {
        name: column.value.name,
        description: column.value.description || '',
        cover_image: column.value.cover_image || '',
      }
    } else {
      ElMessage.error('获取专栏信息失败')
      router.push('/column')
    }
  } catch (error) {
    console.error('加载专栏失败:', error)
    ElMessage.error('加载专栏失败')
    router.push('/column')
  } finally {
    loading.value = false
  }
}

// 封面图上传前验证
const beforeCoverUpload = (file) => {
  const isImage = file.type.startsWith('image/')
  const isLt5M = file.size / 1024 / 1024 < 5

  if (!isImage) {
    ElMessage.error('只能上传图片文件!')
    return false
  }
  if (!isLt5M) {
    ElMessage.error('图片大小不能超过5MB!')
    return false
  }
  return true
}

// 处理封面图上传
const handleCoverUpload = async ({ file }) => {
  try {
    const response = await uploadApi.uploadImage(file)
    if (isSuccess(response)) {
      const data = getData(response)
      form.value.cover_image = data?.url || ''
      ElMessage.success('封面图上传成功')
    } else {
      ElMessage.error('封面图上传失败')
    }
  } catch (error) {
    console.error('封面图上传失败:', error)
    ElMessage.error(error.response?.data?.message || '封面图上传失败')
  }
}

// 移除封面图
const removeCoverImage = () => {
  form.value.cover_image = ''
}

// 保存修改
const handleSave = async () => {
  try {
    // 验证表单
    await formRef.value.validate()

    // 确认保存
    await ElMessageBox.confirm('确定要保存修改吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'info',
    })

    saving.value = true

    // 更新专栏
    const response = await columnApi.updateColumn(columnId, form.value)

    if (isSuccess(response)) {
      ElMessage.success('专栏更新成功')
      router.push(`/column/${columnId}`)
    } else {
      ElMessage.error('专栏更新失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('保存失败:', error)
      ElMessage.error(error.response?.data?.message || '保存失败')
    }
  } finally {
    saving.value = false
  }
}

// 取消
const handleCancel = async () => {
  try {
    await ElMessageBox.confirm('确定要取消吗？未保存的修改将丢失', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '继续编辑',
      type: 'warning',
    })

    router.push(`/column/${columnId}`)
  } catch (error) {
    // 用户取消
  }
}

// 初始化
onMounted(() => {
  loadColumn()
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
