<template>
  <div class="blog-create-page min-h-screen bg-background">
    <div class="max-w-5xl mx-auto px-4 py-8">
      <!-- 页面标题 -->
      <div class="mb-6">
        <h1 class="text-3xl font-bold font-serif text-foreground">创建文章</h1>
        <p class="text-muted-foreground mt-2">分享你的知识和见解</p>
      </div>

      <!-- 表单 -->
      <div
        class="bg-card rounded-xl shadow-sm border border-border p-8 transition-shadow duration-300 ease-in-out hover:shadow-lg"
      >
        <el-form ref="formRef"
:model="form"
:rules="rules"
label-position="top"
size="large">
          <!-- 标题 -->
          <el-form-item label="文章标题" prop="title">
            <el-input
              v-model="form.title"
              placeholder="请输入文章标题"
              maxlength="200"
              show-word-limit
            />
          </el-form-item>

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
              <el-button type="primary" @click="showCreateColumnDialog">
                <el-icon class="mr-2"><Plus /></el-icon>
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
              <el-option v-for="tag in tags"
:key="tag.id"
:label="tag.name"
:value="tag.name" />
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
            <div class="flex flex-col gap-3">
              <div class="flex gap-3">
                <el-button type="primary"
size="large"
:loading="publishing"
@click="handlePublish">
                  发布文章
                </el-button>
                <el-button size="large" :loading="saving" @click="handleSaveDraft">
                  保存草稿
                </el-button>
                <el-button size="large" @click="handleCancel"> 取消 </el-button>
              </div>
              <div v-if="lastAutosave" class="text-xs text-muted-foreground">
                上次自动保存：{{ lastAutosave }}
              </div>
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
      <el-form ref="columnFormRef"
:model="columnForm"
:rules="columnRules"
label-position="top">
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

    <!-- 敏感词警告对话框 -->
    <SensitiveWordDialog
      v-model="sensitiveWordDialogVisible"
      :message="sensitiveWordMessage"
      :detected-words="detectedWords"
      :can-force-publish="canForcePublish"
      :risk-level="riskLevel"
      @cancel="handleSensitiveWordCancel"
      @force-publish="handleForcePublish"
    />
  </div>
</template>

<script setup>
import { Plus } from '@element-plus/icons-vue'
import { useBlogCreatePage } from '@/composables/useBlogCreatePage'
import { watch } from 'vue'

const {
  BlogEditor,
  SensitiveWordDialog,
  formRef,
  editorRef,
  columnFormRef,
  form,
  columnForm,
  rules,
  columnRules,
  fieldErrors,
  publishing,
  saving,
  columns,
  tags,
  createColumnDialogVisible,
  creatingColumn,
  lastAutosave,
  sensitiveWordDialogVisible,
  sensitiveWordMessage,
  detectedWords,
  canForcePublish,
  riskLevel,
  showCreateColumnDialog,
  handleCreateColumn,
  handlePublish,
  handleSaveDraft,
  handleCancel,
  handleSensitiveWordCancel,
  handleForcePublish,
} = useBlogCreatePage()

// 监听字段错误并设置到表单
watch(
  fieldErrors,
  (newErrors) => {
    if (!formRef.value) return

    // 清除所有字段错误
    Object.keys(rules).forEach(field => {
      formRef.value.clearValidate(field)
    })

    // 设置新的字段错误
    Object.entries(newErrors).forEach(([field, message]) => {
      formRef.value.setFields({
        [field]: {
          errors: [message],
        },
      })
    })
  },
  { immediate: true, deep: true },
)
</script>
