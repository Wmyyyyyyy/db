<template>
  <div class="blog-create-page min-h-screen bg-background">
    <div class="max-w-5xl mx-auto px-4 py-8">
      <!-- 页面标题 -->
      <div class="mb-6">
        <h1 class="text-3xl font-bold font-serif text-foreground">创建文章</h1>
        <p class="text-muted-foreground mt-2">分享你的知识和见解</p>
      </div>

      <!-- 表单 -->
      <div class="bg-card rounded-xl shadow-sm border border-border p-8 transition-shadow duration-300 ease-in-out hover:shadow-lg">
        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          size="large"
        >
          <!-- 标题 -->
          <el-form-item label="文章标题" prop="title">
            <el-input
              v-model="form.title"
              placeholder="请输入文章标题"
              maxlength="200"
              show-word-limit
            />
          </el-form-item>

          <!-- 摘要 - 已注释 -->
          <!-- <el-form-item label="文章摘要" prop="summary">
            <el-input
              v-model="form.summary"
              type="textarea"
              :rows="3"
              placeholder="请输入文章摘要（可选）"
              maxlength="500"
              show-word-limit
            />
          </el-form-item> -->

          <!-- 封面图 - 已注释 -->
          <!-- <el-form-item label="封面图片">
            <div class="flex items-start gap-4">
              <div
                v-if="form.cover_image"
                class="relative w-48 h-32 rounded-lg overflow-hidden border border-slate-200"
              >
                <img
                  :src="form.cover_image"
                  alt="封面图"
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
              建议尺寸：1200x630px，支持JPG、PNG格式，大小不超过5MB
            </div>
          </el-form-item> -->

          <!-- 专栏选择 -->
          <el-form-item label="所属专栏">
            <div class="flex gap-2">
              <el-select
                v-model="form.column_id"
                placeholder="请选择专栏（可选）"
                clearable
                filterable
                class="flex-1"
              >
                <el-option
                  v-for="column in columns"
                  :key="column.id"
                  :label="column.name"
                  :value="column.id"
                />
              </el-select>
              <el-button type="primary" :icon="Plus" @click="showCreateColumnDialog">
                新建专栏
              </el-button>
            </div>
          </el-form-item>

          <!-- 标签选择 -->
          <el-form-item label="文章标签">
            <el-select
              v-model="form.tags"
              multiple
              filterable
              allow-create
              default-first-option
              placeholder="请选择或输入标签"
              class="w-full"
            >
              <el-option
                v-for="tag in tags"
                :key="tag.id"
                :label="tag.name"
                :value="tag.name"
              />
            </el-select>
            <div class="text-xs text-slate-500 mt-2">
              最多选择5个标签，可以输入自定义标签
            </div>
          </el-form-item>

          <!-- 文章内容 -->
          <el-form-item label="文章内容" prop="content_markdown">
            <BlogEditor
              ref="editorRef"
              v-model="form.content_markdown"
              height="600px"
              placeholder="开始写作..."
            />
          </el-form-item>

          <!-- 操作按钮 -->
          <el-form-item>
            <div class="flex gap-3">
              <el-button
                type="primary"
                size="large"
                :loading="publishing"
                @click="handlePublish"
              >
                发布文章
              </el-button>
              <el-button
                size="large"
                :loading="saving"
                @click="handleSaveDraft"
              >
                保存草稿
              </el-button>
              <el-button size="large" @click="handleCancel">
                取消
              </el-button>
            </div>
          </el-form-item>
        </el-form>
      </div>
    </div>
    
    <!-- 创建专栏对话框 -->
    <el-dialog
      v-model="createColumnDialogVisible"
      title="创建专栏"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="columnFormRef"
        :model="columnForm"
        :rules="columnRules"
        label-position="top"
      >
        <el-form-item label="专栏名称" prop="name">
          <el-input
            v-model="columnForm.name"
            placeholder="请输入专栏名称"
            maxlength="50"
            show-word-limit
          />
        </el-form-item>
        
        <el-form-item label="专栏描述" prop="description">
          <el-input
            v-model="columnForm.description"
            type="textarea"
            :rows="4"
            placeholder="请输入专栏描述"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <div class="flex justify-end gap-2">
          <el-button @click="createColumnDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="creatingColumn" @click="handleCreateColumn">
            创建
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Close } from '@element-plus/icons-vue'
import BlogEditor from '@/components/blog/BlogEditor.vue'
import { blogApi } from '@/api/blog'
import { columnApi } from '@/api/column'
import { tagApi } from '@/api/tag'
import { uploadApi } from '@/api/upload'
import { isSuccess, getData, getPaginatedData, getCreatedId } from '@/utils/response'

const router = useRouter()

// 表单引用
const formRef = ref(null)
const editorRef = ref(null)
const columnFormRef = ref(null)

// 表单数据
const form = ref({
  title: '',
  summary: '',
  content_markdown: '',
  cover_image: '',
  column_id: null,
  tags: [],
})

// 专栏表单数据
const columnForm = ref({
  name: '',
  description: '',
})

// 验证规则
const rules = {
  title: [
    { required: true, message: '请输入文章标题', trigger: 'blur' },
    { min: 1, max: 200, message: '标题长度在1到200个字符之间', trigger: 'blur' },
  ],
  content_markdown: [
    { required: true, message: '请输入文章内容', trigger: 'blur' },
    { min: 10, message: '文章内容至少10个字符', trigger: 'blur' },
  ],
}

// 专栏验证规则
const columnRules = {
  name: [
    { required: true, message: '请输入专栏名称', trigger: 'blur' },
    { min: 2, max: 50, message: '专栏名称长度在2到50个字符之间', trigger: 'blur' },
  ],
  description: [
    { required: true, message: '请输入专栏描述', trigger: 'blur' },
    { min: 2, max: 500, message: '专栏描述长度在2到500个字符之间', trigger: 'blur' },
  ],
}

// 状态
const publishing = ref(false)
const saving = ref(false)
const columns = ref([])
const tags = ref([])
const createColumnDialogVisible = ref(false)
const creatingColumn = ref(false)

// 加载专栏列表
const loadColumns = async () => {
  try {
    const response = await columnApi.getColumns()
    if (isSuccess(response)) {
      const { items } = getPaginatedData(response)
      columns.value = items
    }
  } catch (error) {
    console.error('加载专栏列表失败:', error)
  }
}

// 加载标签列表
const loadTags = async () => {
  try {
    const response = await tagApi.getTags({ sort: 'popular' })
    if (isSuccess(response)) {
      const data = getData(response)
      // 支持数组或分页对象格式
      const tagList = Array.isArray(data) ? data : (data?.items || [])
      tags.value = tagList.slice(0, 50) // 只显示前50个热门标签
    }
  } catch (error) {
    console.error('加载标签列表失败:', error)
  }
}

// 封面图上传前验证 - 已注释
// const beforeCoverUpload = (file) => {
//   const isImage = file.type.startsWith('image/')
//   const isLt5M = file.size / 1024 / 1024 < 5

//   if (!isImage) {
//     ElMessage.error('只能上传图片文件!')
//     return false
//   }
//   if (!isLt5M) {
//     ElMessage.error('图片大小不能超过5MB!')
//     return false
//   }
//   return true
// }

// 处理封面图上传 - 已注释
// const handleCoverUpload = async ({ file }) => {
//   try {
//     // 直接传递文件，uploadApi.uploadImage会创建FormData
//     const response = await uploadApi.uploadImage(file)
//     if (isSuccess(response)) {
//       const data = getData(response)
//       form.value.cover_image = data?.url || ''
//       ElMessage.success('封面图上传成功')
//     } else {
//       ElMessage.error('封面图上传失败')
//     }
//   } catch (error) {
//     console.error('封面图上传失败:', error)
//     ElMessage.error(error.response?.data?.message || '封面图上传失败')
//   }
// }

// 移除封面图 - 已注释
// const removeCoverImage = () => {
//   form.value.cover_image = ''
// }

// 显示创建专栏对话框
const showCreateColumnDialog = () => {
  // 重置表单
  columnForm.value = {
    name: '',
    description: '',
  }
  createColumnDialogVisible.value = true
}

// 创建专栏
const handleCreateColumn = async () => {
  try {
    // 验证表单
    await columnFormRef.value.validate()
    
    creatingColumn.value = true
    
    // 调用API创建专栏
    const response = await columnApi.createColumn(columnForm.value)
    
    if (isSuccess(response)) {
      const newColumn = getData(response)
      
      ElMessage.success('专栏创建成功')
      
      // 关闭对话框
      createColumnDialogVisible.value = false
      
      // 重新加载专栏列表
      await loadColumns()
      
      // 自动选中新创建的专栏
      form.value.column_id = newColumn.id
    } else {
      ElMessage.error('创建专栏失败')
    }
  } catch (error) {
    if (error.errors) {
      // 表单验证错误
      return
    }
    console.error('创建专栏失败:', error)
    ElMessage.error(error.response?.data?.message || '创建专栏失败')
  } finally {
    creatingColumn.value = false
  }
}

// 发布文章
const handlePublish = async () => {
  try {
    // 验证表单
    await formRef.value.validate()

    // 确认发布
    await ElMessageBox.confirm('确定要发布这篇文章吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'info',
    })

    publishing.value = true

    // 创建博客
    const response = await blogApi.createBlog({
      ...form.value,
      status: 'draft', // 先创建为草稿
    })

    const blogId = getCreatedId(response)
    if (blogId) {
      // 发布博客
      await blogApi.publishBlog(blogId)

      ElMessage.success('文章发布成功')
      router.push(`/blog/${blogId}`)
    } else {
      ElMessage.error('创建文章失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('发布文章失败:', error)
      ElMessage.error(error.response?.data?.message || '发布文章失败')
    }
  } finally {
    publishing.value = false
  }
}

// 保存草稿
const handleSaveDraft = async () => {
  try {
    // 验证表单
    await formRef.value.validate()

    saving.value = true

    // 创建草稿
    const response = await blogApi.createBlog({
      ...form.value,
      status: 'draft',
    })

    const blogId = getCreatedId(response)
    if (blogId) {
      ElMessage.success('草稿保存成功')
      router.push('/user/blogs')
    } else {
      ElMessage.error('保存草稿失败')
    }
  } catch (error) {
    console.error('保存草稿失败:', error)
    ElMessage.error(error.response?.data?.message || '保存草稿失败')
  } finally {
    saving.value = false
  }
}

// 取消
const handleCancel = async () => {
  try {
    await ElMessageBox.confirm('确定要取消吗？未保存的内容将丢失', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '继续编辑',
      type: 'warning',
    })

    router.back()
  } catch (error) {
    // 用户取消
  }
}

// 初始化
onMounted(() => {
  loadColumns()
  loadTags()
})
</script>

<style scoped>
/* 封面图上传样式 - 已注释 */
/* .cover-uploader :deep(.el-upload) {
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
  width: 180px;
  height: 120px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: #f8fafc;
} */
</style>
