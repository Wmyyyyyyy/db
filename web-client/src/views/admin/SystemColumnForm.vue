<template>
  <div class="system-column-form min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-gray-100 p-6">
    <div class="max-w-4xl mx-auto">
      <!-- 返回按钮 -->
      <div class="mb-6">
        <el-button
          type="text"
          class="text-gray-400 hover:text-gray-300"
          @click="handleCancel"
        >
          <el-icon class="mr-2"><ArrowLeft /></el-icon>
          返回列表
        </el-button>
      </div>

      <!-- 表单卡片 -->
      <div class="bg-gray-800/20 backdrop-blur-sm rounded-2xl p-8 border border-gray-700/30 shadow-2xl">
        <!-- 表单标题 -->
        <div class="mb-8">
          <h1 class="text-3xl font-bold font-mono bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-500">
            {{ isEditMode ? '编辑系统专栏' : '创建系统专栏' }}
          </h1>
          <p class="text-gray-400 mt-2 font-light">
            {{ isEditMode ? '修改系统专栏信息' : '创建新的系统级公共专栏' }}
          </p>
        </div>

        <!-- 表单内容 -->
        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          label-width="auto"
          class="space-y-8"
        >
          <!-- 专栏名称 -->
          <el-form-item label="专栏名称" prop="name" class="form-item-custom">
            <template #label>
              <div class="flex items-center">
                <span class="text-gray-300 font-medium">专栏名称</span>
                <span class="text-red-500 ml-1">*</span>
              </div>
            </template>
            <el-input
              v-model="form.name"
              placeholder="请输入专栏名称"
              maxlength="100"
              show-word-limit
              size="large"
              class="form-input-custom"
            >
              <template #prefix>
                <el-icon class="text-gray-500"><Collection /></el-icon>
              </template>
            </el-input>
            <div class="text-xs text-gray-500 mt-2">
              名称应简洁明了，能准确反映专栏主题
            </div>
          </el-form-item>

          <!-- 专栏描述 -->
          <el-form-item label="专栏描述" prop="description" class="form-item-custom">
            <template #label>
              <div class="flex items-center">
                <span class="text-gray-300 font-medium">专栏描述</span>
                <span class="text-gray-500 ml-2 text-xs">（可选）</span>
              </div>
            </template>
            <el-input
              v-model="form.description"
              type="textarea"
              :rows="4"
              placeholder="请输入专栏详细描述，介绍专栏的主题、内容和目标..."
              maxlength="500"
              show-word-limit
              size="large"
              class="form-textarea-custom"
            />
            <div class="text-xs text-gray-500 mt-2">
              详细描述有助于用户了解专栏内容和定位，建议50-500字
            </div>
          </el-form-item>

          <!-- 封面图上传 -->
          <el-form-item label="专栏封面" class="form-item-custom">
            <template #label>
              <div class="flex items-center">
                <span class="text-gray-300 font-medium">专栏封面</span>
                <span class="text-gray-500 ml-2 text-xs">（可选）</span>
              </div>
            </template>

            <div class="space-y-4">
              <!-- 当前封面预览 -->
              <div v-if="currentCoverImage || coverPreview" class="mb-4">
                <div class="flex items-center justify-between mb-2">
                  <span class="text-sm text-gray-400">当前封面预览</span>
                  <el-button
                    v-if="currentCoverImage || coverPreview"
                    type="danger"
                    text
                    size="small"
                    @click="removeCoverImage"
                  >
                    <el-icon><Delete /></el-icon>
                    移除
                  </el-button>
                </div>
                <div class="relative w-full h-64 rounded-xl overflow-hidden border-2 border-gray-700/50 group">
                  <img
                    :src="coverPreview || currentCoverImage"
                    :alt="form.name || '专栏封面'"
                    class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
                    <span class="text-white text-sm">点击下方按钮更换封面</span>
                  </div>
                </div>
              </div>

              <!-- 上传区域 -->
              <div v-if="!currentCoverImage && !coverPreview">
                <el-upload
                  ref="uploadRef"
                  class="cover-uploader"
                  drag
                  :auto-upload="false"
                  :show-file-list="false"
                  :on-change="handleFileChange"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                >
                  <div class="upload-area">
                    <el-icon class="upload-icon"><UploadFilled /></el-icon>
                    <div class="upload-text">
                      <p class="text-lg font-medium">拖拽图片到此处或点击上传</p>
                      <p class="text-sm text-gray-400 mt-2">支持 JPG、PNG、GIF、WebP 格式</p>
                      <p class="text-xs text-gray-500 mt-1">建议尺寸：1200×400px，最大 5MB</p>
                    </div>
                  </div>
                </el-upload>
              </div>

              <!-- 上传按钮（有封面时） -->
              <div v-else class="mt-4">
                <el-upload
                  ref="uploadRef"
                  :auto-upload="false"
                  :show-file-list="false"
                  :on-change="handleFileChange"
                  accept="image/*"
                >
                  <el-button
                    type="primary"
                    class="bg-gradient-to-r from-cyan-600 to-blue-600 border-0"
                  >
                    <el-icon class="mr-2"><Upload /></el-icon>
                    更换封面图
                  </el-button>
                </el-upload>
              </div>

              <!-- 上传错误提示 -->
              <div v-if="uploadError" class="p-3 bg-red-900/20 border border-red-800/30 rounded-lg">
                <div class="flex items-center">
                  <el-icon class="text-red-400 mr-2"><Warning /></el-icon>
                  <span class="text-red-400 text-sm">{{ uploadError }}</span>
                </div>
              </div>
            </div>
          </el-form-item>

          <!-- 推荐状态 -->
          <el-form-item label="推荐设置" class="form-item-custom">
            <template #label>
              <div class="flex items-center">
                <span class="text-gray-300 font-medium">推荐设置</span>
              </div>
            </template>
            <div class="space-y-3">
              <el-switch
                v-model="form.is_recommended"
                inline-prompt
                active-text="推荐"
                inactive-text="不推荐"
                size="large"
                class="recommend-switch"
              />
              <div class="text-xs text-gray-500">
                推荐专栏将在首页和专栏广场中优先显示，吸引更多用户关注
              </div>
            </div>
          </el-form-item>

          <!-- 状态信息 -->
          <div v-if="isEditMode" class="p-4 bg-gray-800/30 rounded-xl border border-gray-700/50">
            <h3 class="text-sm font-medium text-gray-300 mb-3">专栏状态信息</h3>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <div class="text-xs text-gray-500 mb-1">文章数量</div>
                <div class="text-lg font-mono text-cyan-400">{{ columnStats.post_count || 0 }}</div>
              </div>
              <div>
                <div class="text-xs text-gray-500 mb-1">订阅用户</div>
                <div class="text-lg font-mono text-blue-400">{{ columnStats.subscriber_count || 0 }}</div>
              </div>
              <div>
                <div class="text-xs text-gray-500 mb-1">创建时间</div>
                <div class="text-sm text-gray-300">{{ formatDate(columnStats.created_at) }}</div>
              </div>
              <div>
                <div class="text-xs text-gray-500 mb-1">最后更新</div>
                <div class="text-sm text-gray-300">{{ formatDate(columnStats.updated_at) }}</div>
              </div>
            </div>
          </div>

          <!-- 操作按钮 -->
          <div class="pt-8 border-t border-gray-700/30">
            <div class="flex items-center justify-between">
              <div>
                <el-button
                  type="info"
                  size="large"
                  class="bg-gray-800/50 border-gray-700 hover:bg-gray-700/50"
                  @click="handleCancel"
                >
                  取消
                </el-button>
              </div>
              <div class="flex items-center space-x-4">
                <el-button
                  v-if="isEditMode"
                  type="warning"
                  size="large"
                  class="bg-gradient-to-r from-yellow-600 to-orange-600 border-0 hover:from-yellow-500 hover:to-orange-500"
                  @click="handleViewStats"
                >
                  <el-icon class="mr-2"><DataAnalysis /></el-icon>
                  查看统计
                </el-button>
                <el-button
                  type="primary"
                  size="large"
                  :loading="submitting"
                  class="submit-button"
                  @click="handleSubmit"
                >
                  <template #loading>
                    <el-icon class="is-loading"><Loading /></el-icon>
                    保存中...
                  </template>
                  <template v-if="!submitting">
                    <el-icon class="mr-2"><Check /></el-icon>
                    {{ isEditMode ? '保存修改' : '创建专栏' }}
                  </template>
                </el-button>
              </div>
            </div>
          </div>
        </el-form>
      </div>

      <!-- 表单说明 -->
      <div class="mt-6 p-6 bg-gray-800/20 backdrop-blur-sm rounded-xl border border-gray-700/30">
        <h3 class="text-sm font-medium text-gray-300 mb-3 flex items-center">
          <el-icon class="mr-2"><InfoFilled /></el-icon>
          系统专栏说明
        </h3>
        <ul class="space-y-2 text-sm text-gray-400">
          <li class="flex items-start">
            <div class="w-1.5 h-1.5 rounded-full bg-cyan-500 mt-1.5 mr-3 flex-shrink-0"></div>
            <span>系统专栏是预定义的公共专栏，所有注册用户均可发布文章</span>
          </li>
          <li class="flex items-start">
            <div class="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 mr-3 flex-shrink-0"></div>
            <span>系统专栏没有特定的作者，由社区共同维护</span>
          </li>
          <li class="flex items-start">
            <div class="w-1.5 h-1.5 rounded-full bg-purple-500 mt-1.5 mr-3 flex-shrink-0"></div>
            <span>建议为每个系统专栏设置清晰的描述和合适的封面图</span>
          </li>
          <li class="flex items-start">
            <div class="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 mr-3 flex-shrink-0"></div>
            <span>推荐系统专栏将在平台首页和专栏广场中突出显示</span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminColumnApi } from '@/api/admin-column'
import {
  ArrowLeft,
  Collection,
  UploadFilled,
  Upload,
  Delete,
  Warning,
  Check,
  Loading,
  DataAnalysis,
  InfoFilled,
} from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const formRef = ref(null)
const uploadRef = ref(null)

const isEditMode = computed(() => !!route.params.id)

// 表单数据
const form = reactive({
  name: '',
  description: '',
  cover_image: '',
  is_recommended: true,
})

// 验证规则
const rules = {
  name: [
    { required: true, message: '请输入专栏名称', trigger: 'blur' },
    { min: 2, max: 100, message: '专栏名称长度在 2 到 100 个字符之间', trigger: 'blur' },
  ],
  description: [
    { max: 500, message: '专栏描述不能超过 500 个字符', trigger: 'blur' },
  ],
}

// 状态数据
const submitting = ref(false)
const coverPreview = ref('')
const currentCoverImage = ref('')
const uploadError = ref('')
const columnStats = ref({})

// 封面图处理
const handleFileChange = (uploadFile) => {
  uploadError.value = ''

  const file = uploadFile.raw
  if (!file) return

  // 验证文件类型
  const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
  if (!validTypes.includes(file.type)) {
    uploadError.value = '仅支持 JPG、PNG、GIF、WebP 格式的图片'
    return
  }

  // 验证文件大小
  const maxSize = 5 * 1024 * 1024 // 5MB
  if (file.size > maxSize) {
    uploadError.value = '图片大小不能超过 5MB'
    return
  }

  // 预览图片
  const reader = new FileReader()
  reader.onload = (event) => {
    coverPreview.value = event.target?.result || ''
  }
  reader.readAsDataURL(file)
}

const removeCoverImage = () => {
  coverPreview.value = ''
  currentCoverImage.value = ''
  form.cover_image = ''
  if (uploadRef.value) {
    uploadRef.value.clearFiles()
  }
}

// 加载专栏数据（编辑模式）
const loadColumnData = async () => {
  if (!isEditMode.value) return

  try {
    // TODO: 替换为实际的API调用
    // const response = await columnApi.getSystemColumnDetail(route.params.id)
    // const column = response.data

    // 模拟数据
    await new Promise(resolve => setTimeout(resolve, 500))
    const mockColumn = {
      id: parseInt(route.params.id),
      name: '一阶班',
      description: '一阶班学习专栏，适合初学者入门传统文化基础知识',
      cover_image: '',
      is_recommended: true,
      post_count: 45,
      subscriber_count: 320,
      created_at: '2023-10-15T08:30:00Z',
      updated_at: '2024-03-08T14:30:00Z',
    }

    Object.assign(form, {
      name: mockColumn.name,
      description: mockColumn.description,
      cover_image: mockColumn.cover_image,
      is_recommended: mockColumn.is_recommended,
    })

    currentCoverImage.value = mockColumn.cover_image
    columnStats.value = {
      post_count: mockColumn.post_count,
      subscriber_count: mockColumn.subscriber_count,
      created_at: mockColumn.created_at,
      updated_at: mockColumn.updated_at,
    }

  } catch (error) {
    console.error('加载专栏数据失败:', error)
    ElMessage.error('加载专栏信息失败')
    router.push('/admin/columns')
  }
}

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return

  try {
    await formRef.value.validate()
  } catch (error) {
    console.error('表单验证失败:', error)
    return
  }

  submitting.value = true

  try {
    // TODO: 处理封面图上传
    // if (coverPreview.value) {
    //   const coverUrl = await uploadCoverImage()
    //   form.cover_image = coverUrl
    // }

    // TODO: 替换为实际的API调用
    // if (isEditMode.value) {
    //   await columnApi.updateSystemColumn(route.params.id, form)
    //   ElMessage.success('系统专栏更新成功')
    // } else {
    //   await columnApi.createSystemColumn(form)
    //   ElMessage.success('系统专栏创建成功')
    // }

    // 模拟API调用
    await new Promise(resolve => setTimeout(resolve, 1000))

    ElMessage.success(isEditMode.value ? '系统专栏更新成功' : '系统专栏创建成功')

    // 返回列表页
    router.push('/admin/columns')

  } catch (error) {
    console.error('保存失败:', error)
    ElMessage.error(error?.response?.data?.message || '保存失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}

// 取消操作
const handleCancel = async () => {
  if (form.name || form.description || coverPreview.value) {
    try {
      await ElMessageBox.confirm(
        '确定要取消吗？未保存的修改将丢失。',
        '确认取消',
        {
          confirmButtonText: '确定',
          cancelButtonText: '继续编辑',
          type: 'warning',
        },
      )
      router.push('/admin/columns')
    } catch {
      // 用户选择继续编辑
    }
  } else {
    router.push('/admin/columns')
  }
}

// 查看统计
const handleViewStats = () => {
  router.push(`/admin/columns/${route.params.id}/stats`)
}

// 工具函数
const formatDate = (dateString) => {
  if (!dateString) return '未知'
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// 生命周期
onMounted(() => {
  if (isEditMode.value) {
    loadColumnData()
    document.title = '编辑系统专栏 - 管理员后台'
  } else {
    document.title = '创建系统专栏 - 管理员后台'
  }
})
</script>

<style scoped>
.system-column-form {
  font-family: 'Inter', 'SF Pro Text', -apple-system, sans-serif;
}

.form-item-custom :deep(.el-form-item__label) {
  padding-bottom: 8px;
}

.form-input-custom :deep(.el-input__wrapper) {
  background: rgba(30, 41, 59, 0.5);
  border: 1px solid rgba(71, 85, 105, 0.3);
  border-radius: 10px;
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;
}

.form-input-custom :deep(.el-input__wrapper:hover),
.form-input-custom :deep(.el-input__wrapper.is-focus) {
  border-color: rgba(56, 189, 248, 0.5);
  box-shadow: 0 0 0 1px rgba(56, 189, 248, 0.1);
}

.form-input-custom :deep(.el-input__inner) {
  color: #e2e8f0;
}

.form-textarea-custom :deep(.el-textarea__inner) {
  background: rgba(30, 41, 59, 0.5);
  border: 1px solid rgba(71, 85, 105, 0.3);
  border-radius: 10px;
  color: #e2e8f0;
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;
  font-family: inherit;
}

.form-textarea-custom :deep(.el-textarea__inner:hover),
.form-textarea-custom :deep(.el-textarea__inner:focus) {
  border-color: rgba(56, 189, 248, 0.5);
  box-shadow: 0 0 0 1px rgba(56, 189, 248, 0.1);
}

.cover-uploader :deep(.el-upload-dragger) {
  background: rgba(30, 41, 59, 0.3);
  border: 2px dashed rgba(71, 85, 105, 0.4);
  border-radius: 16px;
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;
  padding: 60px 20px;
}

.cover-uploader :deep(.el-upload-dragger:hover) {
  border-color: rgba(56, 189, 248, 0.5);
  background: rgba(30, 41, 59, 0.4);
}

.upload-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.upload-icon {
  font-size: 48px;
  color: rgba(148, 163, 184, 0.5);
  margin-bottom: 16px;
}

.upload-text {
  color: #94a3b8;
}

.recommend-switch :deep(.el-switch__core) {
  background: rgba(71, 85, 105, 0.5);
  border-color: rgba(100, 116, 139, 0.3);
}

.recommend-switch :deep(.is-checked .el-switch__core) {
  background: linear-gradient(135deg, #0ea5e9, #3b82f6);
  border-color: transparent;
}

.submit-button {
  background: linear-gradient(135deg, #0ea5e9, #3b82f6);
  border: none;
  padding: 0 32px;
  font-weight: 600;
  transition: all 0.3s ease;
}

.submit-button:hover {
  background: linear-gradient(135deg, #38bdf8, #60a5fa);
  transform: translateY(-2px);
  box-shadow: 0 10px 25px rgba(14, 165, 233, 0.3);
}

.submit-button:active {
  transform: translateY(0);
}

/* 动画效果 */
@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateX(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.system-column-form > * {
  animation: slideIn 0.5s ease-out;
}

/* 滚动条样式 */
::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: rgba(30, 41, 59, 0.3);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb {
  background: rgba(71, 85, 105, 0.5);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(100, 116, 139, 0.7);
}
</style>