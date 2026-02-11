<template>
  <PageContainer title="系统配置">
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
        <el-form-item class="form-actions">
          <el-button type="primary" @click="handleSave" :loading="saving">保存配置</el-button>
          <el-button @click="loadConfig">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </PageContainer>
</template>

<script setup>
/**
 * 系统配置页面
 * 负责管理网站基本信息、注册设置、内容审核及上传配置
 */
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/common/PageContainer.vue'
import configAPI from '@/api/admin/config'

const loading = ref(false)
const saving = ref(false)
const formRef = ref(null)

// 配置表单数据
const configForm = reactive({
  site_name: '',
  site_description: '',
  contact_email: '',
  allow_registration: true,
  content_review_mode: 'auto',
  max_file_size: 5,
  allowed_file_types: 'jpg,jpeg,png,gif,webp',
})

/**
 * 加载系统配置
 */
const loadConfig = async () => {
  loading.value = true
  try {
    const response = await configAPI.getConfigs()
    if (response) {
      Object.assign(configForm, response)
    }
  } catch (error) {
    console.error('Failed to load config:', error)
    ElMessage.error('加载配置失败')
  } finally {
    loading.value = false
  }
}

/**
 * 保存配置修改
 */
const handleSave = async () => {
  saving.value = true
  try {
    await configAPI.updateConfigs(configForm)
    ElMessage.success('保存成功')
  } catch (error) {
    console.error('Failed to save config:', error)
    ElMessage.error(error.message || '保存失败')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadConfig()
})
</script>

<style scoped>
.config-card {
  border: none;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
}

.config-form {
  max-width: 800px;
  padding: 20px 0;
}

.section {
  margin-bottom: 32px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 20px 0;
  padding-bottom: 10px;
  border-bottom: 1px solid #f1f5f9;
  position: relative;
}

.section-title::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  width: 40px;
  height: 2px;
  background-color: #409eff;
}

.form-actions {
  margin-top: 40px;
  padding-top: 20px;
  border-top: 1px solid #f1f5f9;
}

@media (max-width: 768px) {
  .config-form {
    max-width: 100%;
  }
  
  :deep(.el-form-item__label) {
    float: none;
    display: block;
    text-align: left;
    margin-bottom: 8px;
    width: 100% !important;
  }
  
  :deep(.el-form-item__content) {
    margin-left: 0 !important;
  }
}
</style>
