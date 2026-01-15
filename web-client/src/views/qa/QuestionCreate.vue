<template>
  <div class="question-create-page min-h-screen bg-background">
    <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- 页面标题 -->
      <div class="mb-8">
        <h1 class="text-4xl font-bold font-serif text-foreground mb-2">提出问题</h1>
        <p class="text-lg text-muted-foreground">清晰地描述你的问题，获得更好的答案</p>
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
          <el-form-item label="问题标题" prop="title">
            <el-input
              v-model="form.title"
              placeholder="请输入问题标题"
              maxlength="200"
              show-word-limit
            />
          </el-form-item>

          <!-- 内容编辑器 -->
          <el-form-item label="问题描述" prop="content_markdown">
            <div ref="editorContainer" class="w-full"></div>
          </el-form-item>

          <!-- 标签 -->
          <el-form-item label="标签" prop="tags">
            <el-select
              v-model="form.tags"
              multiple
              filterable
              allow-create
              default-first-option
              placeholder="选择或创建标签（最多5个）"
              class="w-full"
              :multiple-limit="5"
            >
              <el-option
                v-for="tag in availableTags"
                :key="tag"
                :label="tag"
                :value="tag"
              />
            </el-select>
            <div class="text-sm text-slate-500 mt-2">
              添加相关标签可以帮助其他人更容易找到你的问题
            </div>
          </el-form-item>

          <!-- 提交按钮 -->
          <el-form-item>
            <div class="flex items-center gap-4">
              <el-button
                type="primary"
                size="large"
                :loading="submitting"
                @click="handleSubmit"
              >
                发布问题
              </el-button>
              <el-button
                size="large"
                @click="handleCancel"
              >
                取消
              </el-button>
            </div>
          </el-form-item>
        </el-form>
      </div>

      <!-- 提示信息 -->
      <div class="mt-6 bg-secondary border border-border rounded-xl p-6 transition-shadow duration-300 ease-in-out hover:shadow-md">
        <h3 class="text-lg font-semibold text-foreground mb-3">提问技巧</h3>
        <ul class="space-y-2 text-muted-foreground">
          <li>• 使用清晰、具体的标题描述你的问题</li>
          <li>• 详细说明问题的背景和你已经尝试过的方法</li>
          <li>• 添加相关的标签，帮助其他人找到你的问题</li>
          <li>• 保持礼貌和尊重，感谢帮助你的人</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import Vditor from 'vditor'
import 'vditor/dist/index.css'
import { qaApi } from '@/api/qa'
import { commonApi } from '@/api/common'
import { isSuccess, getData, getCreatedId } from '@/utils/response'

const router = useRouter()

// 表单引用
const formRef = ref(null)
const editorContainer = ref(null)
const editor = ref(null)

// 表单数据
const form = ref({
  title: '',
  content_markdown: '',
  tags: [],
})

// 可用标签
const availableTags = ref([])

// 提交状态
const submitting = ref(false)

// 表单验证规则
const rules = {
  title: [
    { required: true, message: '请输入问题标题', trigger: 'blur' },
    { min: 5, message: '标题至少需要5个字符', trigger: 'blur' },
    { max: 200, message: '标题不能超过200个字符', trigger: 'blur' },
  ],
  content_markdown: [
    { required: true, message: '请输入问题描述', trigger: 'blur' },
    { min: 10, message: '问题描述至少需要10个字符', trigger: 'blur' },
  ],
}

// 初始化编辑器
const initEditor = () => {
  if (!editorContainer.value || editor.value) return

  editor.value = new Vditor(editorContainer.value, {
    height: 500,
    placeholder: '请详细描述你的问题...\n\n你可以使用Markdown格式来编写内容',
    theme: 'classic',
    mode: 'wysiwyg',
    toolbar: [
      'emoji',
      'headings',
      'bold',
      'italic',
      'strike',
      '|',
      'line',
      'quote',
      'list',
      'ordered-list',
      'check',
      '|',
      'code',
      'inline-code',
      'link',
      'table',
      '|',
      'upload',
      '|',
      'undo',
      'redo',
      '|',
      'preview',
      'fullscreen',
    ],
    upload: {
      url: '/api/v1/upload/image',
      fieldName: 'file',
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
      format(files, responseText) {
        const response = JSON.parse(responseText)
        if (response.code === 200) {
          return JSON.stringify({
            code: 0,
            data: {
              errFiles: [],
              succMap: {
                [files[0].name]: response.data.url,
              },
            },
          })
        }
        return JSON.stringify({
          code: 1,
          msg: response.message || '上传失败',
        })
      },
    },
    cache: {
      enable: false,
    },
    after: () => {
      // 编辑器初始化完成后的回调
      if (form.value.content_markdown) {
        editor.value.setValue(form.value.content_markdown)
      }
    },
  })
}

// 加载可用标签
const loadTags = async () => {
  try {
    const response = await commonApi.getTags()
    if (isSuccess(response)) {
      const data = getData(response)
      availableTags.value = data?.items?.map(tag => 
        typeof tag === 'object' ? tag.name : tag
      ) || []
    }
  } catch (error) {
    console.error('加载标签失败:', error)
  }
}

// 处理提交
const handleSubmit = async () => {
  if (!formRef.value) return

  // 获取编辑器内容
  if (editor.value) {
    form.value.content_markdown = editor.value.getValue()
  }

  // 验证表单
  try {
    await formRef.value.validate()
  } catch (error) {
    ElMessage.warning('请完善表单信息')
    return
  }

  // 提交问题
  submitting.value = true
  try {
    const response = await qaApi.createQuestion({
      title: form.value.title,
      content_markdown: form.value.content_markdown,
      tags: form.value.tags,
    })

    const questionId = getCreatedId(response)
    if (questionId) {
      ElMessage.success('问题发布成功')
      // 跳转到问题详情页
      router.push(`/qa/${questionId}`)
    } else {
      ElMessage.error('发布失败')
    }
  } catch (error) {
    console.error('发布问题失败:', error)
    ElMessage.error(error.response?.data?.message || '发布失败')
  } finally {
    submitting.value = false
  }
}

// 处理取消
const handleCancel = () => {
  router.back()
}

// 初始化
onMounted(() => {
  initEditor()
  loadTags()
})

// 清理
onUnmounted(() => {
  if (editor.value) {
    editor.value.destroy()
    editor.value = null
  }
})
</script>

<style scoped>
/* 自定义样式 */
:deep(.el-form-item__label) {
  font-weight: 500;
  color: var(--color-foreground);
}

:deep(.vditor) {
  border: 1px solid var(--color-border);
  border-radius: 0.5rem;
}

:deep(.vditor-toolbar) {
  background-color: var(--color-muted);
  border-bottom: 1px solid var(--color-border);
}
</style>
