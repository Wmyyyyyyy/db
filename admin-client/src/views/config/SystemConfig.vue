<template>
  <PageContainer title="系统配置">
    <el-card v-loading="loading" class="config-card" shadow="never">
      <el-form ref="formRef" :model="configForm" label-width="150px" class="config-form">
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
            <div class="form-tip config-tip">
              <strong>说明：</strong><br />
              • 自动发布：内容创建后直接发布，仅记录检测日志<br />
              • 人工审核：内容创建后进入待审核队列，需管理员手动批准
            </div>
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

        <!-- Password Policy Settings -->
        <div class="section">
          <h3 class="section-title">密码策略</h3>
          <el-form-item label="启用强密码策略">
            <el-switch v-model="passwordPolicyEnabled" />
            <span class="form-tip">开启后将强制用户设置符合策略的密码</span>
          </el-form-item>

          <template v-if="passwordPolicyEnabled">
            <el-form-item label="密码最小长度">
              <el-input-number
                v-model="configForm.password_min_length"
                :min="4"
                :max="32"
                controls-position="right"
              />
              <span class="form-tip">建议 6-12 位</span>
            </el-form-item>

            <el-form-item label="密码最大长度">
              <el-input-number
                v-model="configForm.password_max_length"
                :min="8"
                :max="128"
                controls-position="right"
              />
            </el-form-item>

            <el-form-item label="最少字符类型">
              <el-input-number
                v-model="configForm.password_min_types"
                :min="1"
                :max="3"
                controls-position="right"
              />
              <span class="form-tip">从字母、数字、符号中选择</span>
            </el-form-item>

            <el-form-item label="字符类型要求">
              <el-checkbox v-model="configForm.password_require_letter"
                >字母（a-z, A-Z）</el-checkbox
              >
              <el-checkbox v-model="configForm.password_require_number">数字（0-9）</el-checkbox>
              <el-checkbox v-model="configForm.password_require_symbol"
                >符号（!@#$%^&*等）</el-checkbox
              >
            </el-form-item>

            <el-form-item label="策略预览">
              <div class="policy-preview">
                <p>密码要求：</p>
                <ul>
                  <li>
                    长度 {{ configForm.password_min_length }}-{{ configForm.password_max_length }}
                    位
                  </li>
                  <li>至少包含 {{ configForm.password_min_types }} 种字符类型</li>
                  <li v-if="configForm.password_require_letter">必须包含字母</li>
                  <li v-if="configForm.password_require_number">必须包含数字</li>
                  <li v-if="configForm.password_require_symbol">必须包含符号</li>
                </ul>
              </div>
            </el-form-item>
          </template>
        </div>

        <!-- Actions -->
        <el-form-item class="form-actions">
          <el-button type="primary" :loading="saving" @click="handleSave">保存配置</el-button>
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
  import { ref, reactive, onMounted, computed } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { useRouter } from 'vue-router'
  import PageContainer from '@/components/common/PageContainer.vue'
  import configAPI from '@/api/admin/config'

  const loading = ref(false)
  const saving = ref(false)
  const formRef = ref(null)
  const router = useRouter()

  const configForm = reactive({
    site_name: '社区博客系统',
    site_description: '',
    contact_email: '',
    allow_registration: true,
    content_review_mode: 'auto',
    max_file_size: 5,
    allowed_file_types: 'jpg,jpeg,png,gif,webp',
    password_min_length: 6,
    password_max_length: 50,
    password_require_letter: true,
    password_require_number: true,
    password_require_symbol: false,
    password_min_types: 2,
  })

  const passwordPolicyEnabled = computed({
    get() {
      return configForm.password_min_types >= 2
    },
    set(value) {
      if (value) {
        configForm.password_min_types = 2
      } else {
        configForm.password_min_types = 1
      }
    },
  })

  /**
   * 加载系统配置
   */
  const loadConfig = async () => {
    loading.value = true
    try {
      const response = await configAPI.getConfigs()
      if (response && response.configs) {
        const configs = response.configs
        configForm.site_name = configs.site_name?.value || ''
        configForm.site_description = configs.site_description?.value || ''
        configForm.contact_email = configs.contact_email?.value || ''
        configForm.allow_registration = configs.allow_registration?.value === 'true'
        configForm.content_review_mode = configs.content_review_mode?.value || 'auto'
        configForm.max_file_size = Math.round(
          (parseInt(configs.max_upload_size?.value) || 5242880) / (1024 * 1024)
        )
        configForm.allowed_file_types = configs.allowed_file_types?.value || 'jpg,jpeg,png,gif,webp'
        configForm.password_min_length = parseInt(configs.password_min_length?.value) || 6
        configForm.password_max_length = parseInt(configs.password_max_length?.value) || 50
        configForm.password_require_letter = configs.password_require_letter?.value === 'true'
        configForm.password_require_number = configs.password_require_number?.value === 'true'
        configForm.password_require_symbol = configs.password_require_symbol?.value === 'true'
        configForm.password_min_types = parseInt(configs.password_min_types?.value) || 2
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
  /* eslint-disable complexity */
  const handleSave = async () => {
    const oldReviewMode = configForm.content_review_mode
    saving.value = true
    try {
      const configs = {
        site_name: configForm.site_name || '社区博客系统',
        site_description: configForm.site_description || '',
        contact_email: configForm.contact_email || '',
        allow_registration: configForm.allow_registration ? 'true' : 'false',
        content_review_mode: configForm.content_review_mode || 'auto',
        max_upload_size: String((configForm.max_file_size || 5) * 1024 * 1024),
        allowed_file_types: configForm.allowed_file_types || 'jpg,jpeg,png,gif,webp',
        password_min_length: String(configForm.password_min_length || 6),
        password_max_length: String(configForm.password_max_length || 50),
        password_require_letter: configForm.password_require_letter ? 'true' : 'false',
        password_require_number: configForm.password_require_number ? 'true' : 'false',
        password_require_symbol: configForm.password_require_symbol ? 'true' : 'false',
        password_min_types: String(configForm.password_min_types || 2),
      }
      const payload = { configs }
      // eslint-disable-next-line no-console
      console.log('[SystemConfig] 发送配置数据:', JSON.stringify(payload, null, 2))
      await configAPI.updateConfigs(payload)
      ElMessage.success('保存成功')

      // 如果修改了审核模式，提供额外提示
      if (oldReviewMode !== configForm.content_review_mode) {
        setTimeout(() => {
          ElMessageBox.confirm(
            `审核模式已从${oldReviewMode === 'manual' ? '人工审核' : '自动发布'}切换为${configForm.content_review_mode === 'manual' ? '人工审核' : '自动发布'}，是否前往审核队列查看？`,
            '配置已更新',
            {
              confirmButtonText: '前往审核队列',
              cancelButtonText: '留在当前页',
              type: 'info',
            }
          ).then(() => {
            router.push('/content/moderation/pending')
          })
        }, 500)
      }
    } catch (error) {
      console.error('Failed to save config:', error)
      console.error('错误详情:', error.response?.data)
      const errorMsg = error.response?.data?.message || error.message || '保存失败'
      const errorDetails = error.response?.data?.errors
      if (errorDetails) {
        console.error('验证错误详情:', errorDetails)
        if (errorDetails.configs && Array.isArray(errorDetails.configs)) {
          console.error('configs错误数组:', errorDetails.configs)
          ElMessage.error(`${errorMsg} - ${errorDetails.configs.join(', ')}`)
        } else if (typeof errorDetails === 'object') {
          const detailMsg = Object.entries(errorDetails)
            .map(
              ([key, val]) => `${key}: ${Array.isArray(val) ? val.join(', ') : JSON.stringify(val)}`
            )
            .join('; ')
          ElMessage.error(`${errorMsg} - ${detailMsg}`)
        } else {
          ElMessage.error(errorMsg)
        }
      } else {
        ElMessage.error(errorMsg)
      }
    } finally {
      saving.value = false
    }
  }
  /* eslint-enable complexity */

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

  .form-tip {
    margin-left: 12px;
    color: #909399;
    font-size: 12px;
  }

  .config-tip {
    margin-left: 0;
    margin-top: 8px;
    padding: 12px;
    background-color: #f5f7fa;
    border-radius: 4px;
    line-height: 1.8;
  }

  .policy-preview {
    background-color: #f5f7fa;
    border-radius: 4px;
    padding: 12px 16px;
    font-size: 14px;
    color: #606266;
  }

  .policy-preview p {
    margin: 0 0 8px 0;
    font-weight: 500;
  }

  .policy-preview ul {
    margin: 0;
    padding-left: 20px;
  }

  .policy-preview li {
    margin: 4px 0;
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
