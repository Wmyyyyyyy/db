<template>
  <div class="system-config">
    <h1 class="page-title">系统配置</h1>
    
    <el-card v-loading="loading" class="config-card" shadow="never">
      <el-form
        ref="formRef"
        :model="configForm"
        label-width="150px"
        class="config-form"
      >
        <!-- Website Info -->
        <div class="section">
          <h3 class="section-title">网站信息</h3>
          <el-form-item label="网站名称">
            <el-input v-model="configForm.site_name" placeholder="请输入网站名称" />
          </el-form-item>
          <el-form-item label="网站描述">
            <el-input
              v-model="configForm.site_description"
              type="textarea"
              :rows="3"
              placeholder="请输入网站描述"
            />
          </el-form-item>
          <el-form-item label="联系邮箱">
            <el-input v-model="configForm.contact_email" placeholder="请输入联系邮箱" />
          </el-form-item>
        </div>
        
        <!-- Registration Settings -->
        <div class="section">
          <h3 class="section-title">注册设置</h3>
          <el-form-item label="允许用户注册">
            <el-switch v-model="configForm.allow_registration" />
          </el-form-item>
        </div>
        
        <!-- Content Settings -->
        <div class="section">
          <h3 class="section-title">内容设置</h3>
          <el-form-item label="内容审核模式">
            <el-radio-group v-model="configForm.content_review_mode">
              <el-radio value="auto">自动发布</el-radio>
              <el-radio value="manual">人工审核</el-radio>
            </el-radio-group>
          </el-form-item>
        </div>
        
        <!-- Upload Settings -->
        <div class="section">
          <h3 class="section-title">上传设置</h3>
          <el-form-item label="最大文件大小">
            <el-input v-model.number="configForm.max_file_size" type="number">
              <template #append>MB</template>
            </el-input>
          </el-form-item>
          <el-form-item label="允许的文件类型">
            <el-input
              v-model="configForm.allowed_file_types"
              placeholder="例如: jpg,png,gif,webp"
            />
          </el-form-item>
        </div>
        
        <!-- Actions -->
        <el-form-item>
          <el-button type="primary" @click="handleSave" :loading="saving">保存配置</el-button>
          <el-button @click="loadConfig">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import configAPI from '@/api/admin/config'

const loading = ref(false)
const saving = ref(false)
const formRef = ref(null)

const configForm = reactive({
  site_name: '',
  site_description: '',
  contact_email: '',
  allow_registration: true,
  content_review_mode: 'auto',
  max_file_size: 5,
  allowed_file_types: 'jpg,jpeg,png,gif,webp',
})

const loadConfig = async () => {
  loading.value = true
  try {
    const response = await configAPI.getConfigs()
    if (response.code === 200) {
      Object.assign(configForm, response.data)
    }
  } catch (error) {
    console.error('Failed to load config:', error)
    ElMessage.error('加载配置失败')
  } finally {
    loading.value = false
  }
}

const handleSave = async () => {
  saving.value = true
  try {
    const response = await configAPI.updateConfigs(configForm)
    if (response.code === 200) {
      ElMessage.success('保存成功')
    }
  } catch (error) {
    console.error('Failed to save config:', error)
    ElMessage.error('保存失败')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadConfig()
})
</script>

<style scoped>
.system-config {
  padding: 24px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 24px 0;
  font-family: 'Noto Serif TC', serif;
}

.config-card {
  margin-bottom: 16px;
}

.config-form {
  max-width: 800px;
}

.section {
  margin-bottom: 32px;
}

.section-title {
  font-size: 18px;
  font-weight: 500;
  color: #1e293b;
  margin: 0 0 16px 0;
  padding-bottom: 8px;
  border-bottom: 2px solid #e2e8f0;
}

@media (max-width: 768px) {
  .system-config {
    padding: 16px;
  }
  
  .page-title {
    font-size: 20px;
    margin-bottom: 16px;
  }
  
  .config-form {
    max-width: 100%;
  }
  
  .config-form :deep(.el-form-item__label) {
    width: 120px !important;
  }
}
</style>
