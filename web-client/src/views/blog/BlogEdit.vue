<template>
  <div class="blog-edit-page min-h-screen bg-background">
    <!-- 加载状态 -->
    <div v-if="loading" class="flex justify-center items-center min-h-screen">
      <el-icon class="is-loading text-4xl text-primary">
        <Loading />
      </el-icon>
    </div>

    <!-- 编辑表单 -->
    <div v-else-if="blog" class="max-w-5xl mx-auto px-4 py-8">
      <!-- 页面标题 -->
      <div class="mb-6">
        <h1 class="text-3xl font-bold font-serif text-foreground">编辑文章</h1>
        <p class="text-muted-foreground mt-2">修改你的文章内容</p>
      </div>

      <!-- 表单 -->
      <div
        class="bg-card rounded-xl shadow-sm border border-border p-8 transition-shadow duration-300 ease-in-out hover:shadow-lg"
      >
        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" size="large">
          <!-- 标题 -->
          <el-form-item label="文章标题" prop="title">
            <el-input
              v-model="form.title"
              placeholder="请输入文章标题"
              maxlength="200"
              show-word-limit
            />
          </el-form-item>

          <!-- 摘要 -->
          <el-form-item label="文章摘要" prop="summary">
            <el-input
              v-model="form.summary"
              type="textarea"
              :rows="3"
              placeholder="请输入文章摘要（可选）"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>

          <!-- 封面图 -->
          <el-form-item label="封面图片">
            <div class="flex items-start gap-4">
              <div
                v-if="form.cover_image"
                class="relative w-48 h-32 rounded-lg overflow-hidden border border-slate-200"
              >
                <img :src="form.cover_image" alt="封面图" class="w-full h-full object-cover" />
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
          </el-form-item>

          <!-- 专栏选择 -->
          <el-form-item label="所属专栏">
            <el-select
              v-model="form.column_id"
              placeholder="请选择专栏（可选）"
              clearable
              filterable
              class="w-full"
            >
              <el-option
                v-for="column in columns"
                :key="column.id"
                :label="column.name"
                :value="column.id"
              />
            </el-select>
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
              <el-option v-for="tag in tags" :key="tag.id" :label="tag.name" :value="tag.name" />
            </el-select>
            <div class="text-xs text-slate-500 mt-2">最多选择5个标签，可以输入自定义标签</div>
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
                v-if="blog.status === 'draft'"
                type="primary"
                size="large"
                :loading="publishing"
                @click="handlePublish"
              >
                发布文章
              </el-button>
              <el-button type="primary" size="large" :loading="saving" @click="handleSave">
                保存修改
              </el-button>
              <el-button size="large" @click="handleCancel"> 取消 </el-button>
            </div>
          </el-form-item>
        </el-form>
      </div>
    </div>

    <!-- 404状态 -->
    <div v-else class="flex flex-col items-center justify-center min-h-screen">
      <el-empty description="文章不存在或已被删除">
        <el-button type="primary" @click="goBack">返回</el-button>
      </el-empty>
    </div>
  </div>
</template>

<script setup>
  import { ref, onMounted } from 'vue'
  import { useRouter, useRoute } from 'vue-router'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { Plus, Close, Loading } from '@element-plus/icons-vue'
  import { useAuthStore } from '@/stores/auth'
  import BlogEditor from '@/components/blog/BlogEditor.vue'
  import { blogApi } from '@/api/blog'
  import { columnApi } from '@/api/column'
  import { tagApi } from '@/api/tag'
  import { uploadApi } from '@/api/upload'
  import { isSuccess, getData, getPaginatedData, getErrorMessage } from '@/utils/response'

  const router = useRouter()
  const route = useRoute()
  const authStore = useAuthStore()

  // 表单引用
  const formRef = ref(null)
  const editorRef = ref(null)

  // 原始博客数据
  const blog = ref(null)

  // 表单数据
  const form = ref({
    title: '',
    summary: '',
    content_markdown: '',
    cover_image: '',
    column_id: null,
    tags: [],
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

  // 状态
  const loading = ref(false)
  const publishing = ref(false)
  const saving = ref(false)
  const columns = ref([])
  const tags = ref([])

  // 加载博客详情
  const loadBlogDetail = async () => {
    loading.value = true
    try {
      const blogId = route.params.id
      const response = await blogApi.getBlogDetail(blogId)

      if (isSuccess(response)) {
        blog.value = getData(response)

        // 填充表单
        form.value = {
          title: blog.value.title || '',
          summary: blog.value.summary || '',
          content_markdown: blog.value.content_markdown || '',
          cover_image: blog.value.cover_image || '',
          column_id: blog.value.column?.id || null,
          tags: blog.value.tags?.map(tag => (typeof tag === 'object' ? tag.name : tag)) || [],
        }
      }
    } catch (error) {
      console.error('加载博客详情失败:', error)
      if (error.response?.status === 404) {
        blog.value = null
      } else {
        ElMessage.error('加载博客详情失败')
      }
    } finally {
      loading.value = false
    }
  }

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
        tags.value = Array.isArray(data) ? data.slice(0, 50) : (data?.items || []).slice(0, 50)
      }
    } catch (error) {
      console.error('加载标签列表失败:', error)
    }
  }

  // 封面图上传前验证
  const beforeCoverUpload = file => {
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
      const formData = new FormData()
      formData.append('image', file) // 后端接收的字段名是 'image'

      const response = await uploadApi.uploadImage(formData)
      if (isSuccess(response)) {
        const data = getData(response)
        form.value.cover_image = data.url
        ElMessage.success('封面图上传成功')
      }
    } catch (error) {
      console.error('封面图上传失败:', error)
      ElMessage.error('封面图上传失败')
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

      saving.value = true

      // 更新博客
      const response = await blogApi.updateBlog(blog.value.id, form.value)

      if (isSuccess(response)) {
        ElMessage.success('保存成功')
        router.push(`/blog/${blog.value.id}`)
      } else {
        const errorMsg = getErrorMessage(response)
        ElMessage.error(errorMsg || '保存失败')
      }
    } catch (error) {
      console.error('保存失败:', error)
      // 如果是表单验证错误
      if (error && typeof error === 'object' && !error.response) {
        ElMessage.error('请检查表单填写是否正确')
      } else {
        ElMessage.error(error.response?.data?.message || '保存失败')
      }
    } finally {
      saving.value = false
    }
  }

  // 发布文章（仅草稿状态）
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

      // 先保存修改
      await blogApi.updateBlog(blog.value.id, form.value)

      // 发布博客
      await blogApi.publishBlog(blog.value.id)

      ElMessage.success('文章发布成功')
      router.push(`/blog/${blog.value.id}`)
    } catch (error) {
      if (error !== 'cancel') {
        console.error('发布文章失败:', error)
        ElMessage.error(error.response?.data?.message || '发布文章失败')
      }
    } finally {
      publishing.value = false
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

      router.back()
    } catch {
      // 用户取消
    }
  }

  // 返回
  const goBack = () => {
    router.back()
  }

  // 初始化
  onMounted(async () => {
    if (!authStore.isAuthenticated) {
      ElMessage.warning('请先登录')
      router.push('/login')
      return
    }
    await loadBlogDetail()
    loadColumns()
    loadTags()
  })
</script>

<style scoped>
  .cover-uploader :deep(.el-upload) {
    border: 1px dashed var(--color-border);
    border-radius: 8px;
    cursor: pointer;
    position: relative;
    overflow: hidden;
    transition: all 0.3s ease-in-out;
  }

  .cover-uploader :deep(.el-upload:hover) {
    border-color: var(--color-primary);
  }

  .upload-trigger {
    width: 180px;
    height: 120px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background-color: var(--color-muted);
  }
</style>
