<template>
  <div class="image-uploader">
    <!-- 上传区域 -->
    <el-upload
      ref="uploadRef"
      :action="uploadUrl"
      :headers="uploadHeaders"
      :data="uploadData"
      :before-upload="beforeUpload"
      :on-success="handleSuccess"
      :on-error="handleError"
      :on-progress="handleProgress"
      :show-file-list="false"
      :accept="acceptTypes"
      :multiple="multiple"
      :disabled="uploading"
      drag
    >
      <div class="upload-content">
        <el-icon v-if="!uploading" class="upload-icon"><Plus /></el-icon>
        <el-icon v-else class="upload-icon loading"><Loading /></el-icon>

        <div class="upload-text">
          <p v-if="!uploading">点击或拖拽图片到此处上传</p>
          <p v-else>上传中... {{ uploadProgress }}%</p>
        </div>

        <div class="upload-hint">
          <p>支持 JPG、PNG、WebP 格式</p>
          <p>文件大小不超过 {{ maxSizeMB }}MB</p>
          <p v-if="autoCompress">上传后将自动压缩为 WebP 格式</p>
        </div>
      </div>
    </el-upload>

    <!-- 压缩设置 -->
    <div v-if="showSettings" class="compression-settings">
      <h4>压缩设置</h4>

      <div class="setting-item">
        <label>压缩质量:</label>
        <el-slider
          v-model="compressionQuality"
          :min="10"
          :max="100"
          :step="5"
          show-stops
          show-tooltip
        />
        <span class="quality-text">{{ compressionQuality }}%</span>
      </div>

      <div class="setting-item">
        <label>输出格式:</label>
        <el-select v-model="outputFormat" placeholder="选择格式">
          <el-option label="WebP (推荐)" value="WEBP" />
          <el-option label="JPEG" value="JPEG" />
          <el-option label="PNG" value="PNG" />
        </el-select>
      </div>

      <div class="setting-item">
        <el-checkbox v-model="generateSizes">生成多尺寸图片</el-checkbox>
      </div>
    </div>

    <!-- 上传结果预览 -->
    <div v-if="uploadedImages.length > 0" class="upload-results">
      <h4>上传结果</h4>

      <div class="image-grid">
        <div v-for="image in uploadedImages" :key="image.id" class="image-item">
          <OptimizedImage
            :src="image.compressed_url || image.original_url"
            :webp-src="image.compressed_url"
            :alt="image.name"
            :show-info="true"
            :image-info="{
              width: image.original_width,
              height: image.original_height,
              size: image.compressed_size || image.original_size,
              compression: image.compression_percentage,
            }"
            class="preview-image"
            clickable
            @click="handleImageClick(image)"
          />

          <div class="image-actions">
            <el-button type="primary" size="small" @click="copyImageUrl(image)">
              复制链接
            </el-button>
            <el-button type="danger" size="small" @click="deleteImage(image)"> 删除 </el-button>
          </div>

          <div class="image-stats">
            <div class="stat-item">
              <span class="stat-label">原始:</span>
              <span class="stat-value">{{ formatFileSize(image.original_size) }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">压缩:</span>
              <span class="stat-value">{{ formatFileSize(image.compressed_size) }}</span>
            </div>
            <div class="stat-item success">
              <span class="stat-label">节省:</span>
              <span class="stat-value">{{ image.compression_percentage }}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { ref, computed } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { Plus, Loading } from '@element-plus/icons-vue'
  import OptimizedImage from './OptimizedImage.vue'
  import { useAuthStore } from '@/stores/auth'
  import { imageApi } from '@/api/image'
  import { isSuccess, getData, getErrorMessage } from '@/utils/response'

  const props = defineProps({
    // 图片类型
    imageType: {
      type: String,
      default: 'general',
    },

    // 是否允许多选
    multiple: {
      type: Boolean,
      default: false,
    },

    // 最大文件大小(MB)
    maxSizeMB: {
      type: Number,
      default: 5,
    },

    // 是否自动压缩
    autoCompress: {
      type: Boolean,
      default: true,
    },

    // 是否显示压缩设置
    showSettings: {
      type: Boolean,
      default: false,
    },

    // 接受的文件类型
    acceptTypes: {
      type: String,
      default: 'image/jpeg,image/png,image/webp',
    },
  })

  const emit = defineEmits(['upload-success', 'upload-error'])

  // 响应式数据
  const uploadRef = ref(null)
  const uploading = ref(false)
  const uploadProgress = ref(0)
  const uploadedImages = ref([])

  // 压缩设置
  const compressionQuality = ref(80)
  const outputFormat = ref('WEBP')
  const generateSizes = ref(true)

  // 认证store
  const authStore = useAuthStore()

  // 计算属性
  const uploadUrl = computed(() => {
    return '/api/v1/common/images/upload/'
  })

  const uploadHeaders = computed(() => {
    return {
      Authorization: `Bearer ${authStore.token}`,
    }
  })

  const uploadData = computed(() => {
    return {
      type: props.imageType,
      quality: compressionQuality.value,
      format: outputFormat.value,
      generate_sizes: generateSizes.value,
    }
  })

  // 方法
  const beforeUpload = file => {
    // 检查文件类型
    const isValidType = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)
    if (!isValidType) {
      ElMessage.error('只支持 JPG、PNG、WebP、GIF 格式的图片')
      return false
    }

    // 检查文件大小
    const isValidSize = file.size / 1024 / 1024 < props.maxSizeMB
    if (!isValidSize) {
      ElMessage.error(`图片大小不能超过 ${props.maxSizeMB}MB`)
      return false
    }

    uploading.value = true
    uploadProgress.value = 0

    return true
  }

  const handleProgress = event => {
    uploadProgress.value = Math.round(event.percent)
  }

  const handleSuccess = response => {
    uploading.value = false
    uploadProgress.value = 0

    if (isSuccess(response)) {
      const imageData = getData(response)
      uploadedImages.value.push(imageData)

      ElMessage.success('图片上传并压缩成功')
      emit('upload-success', imageData)
    } else {
      ElMessage.error(getErrorMessage(response))
      emit('upload-error', response)
    }
  }

  const handleError = error => {
    uploading.value = false
    uploadProgress.value = 0

    ElMessage.error('图片上传失败')
    emit('upload-error', error)
  }

  const handleImageClick = image => {
    // 可以实现图片预览功能
    console.log('点击图片:', image)
  }

  const copyImageUrl = async image => {
    const url = image.compressed_url || image.original_url

    try {
      await navigator.clipboard.writeText(url)
      ElMessage.success('图片链接已复制到剪贴板')
    } catch {
      // 降级方案
      const textArea = document.createElement('textarea')
      textArea.value = url
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
      ElMessage.success('图片链接已复制到剪贴板')
    }
  }

  const deleteImage = async image => {
    try {
      await ElMessageBox.confirm('确定要删除这张图片吗？', '确认删除', {
        type: 'warning',
      })

      const response = await imageApi.deleteImage(image.id)

      if (isSuccess(response)) {
        const index = uploadedImages.value.findIndex(img => img.id === image.id)
        if (index > -1) {
          uploadedImages.value.splice(index, 1)
        }
        ElMessage.success('图片删除成功')
      } else {
        ElMessage.error(getErrorMessage(response))
      }
    } catch (error) {
      if (error !== 'cancel') {
        ElMessage.error('删除图片失败')
      }
    }
  }

  const formatFileSize = bytes => {
    if (!bytes) return '0 B'

    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  // 暴露方法
  defineExpose({
    clearImages: () => {
      uploadedImages.value = []
    },
    getUploadedImages: () => {
      return uploadedImages.value
    },
  })
</script>

<style scoped>
  .image-uploader {
    width: 100%;
  }

  .upload-content {
    padding: 40px 20px;
    text-align: center;
  }

  .upload-icon {
    font-size: 48px;
    color: #c0c4cc;
    margin-bottom: 16px;
  }

  .upload-icon.loading {
    animation: rotate 2s linear infinite;
  }

  @keyframes rotate {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  .upload-text p {
    margin: 0 0 8px 0;
    font-size: 16px;
    color: #606266;
  }

  .upload-hint p {
    margin: 0 0 4px 0;
    font-size: 12px;
    color: #909399;
  }

  .compression-settings {
    margin-top: 20px;
    padding: 16px;
    background: #f9f9f9;
    border-radius: 8px;
  }

  .compression-settings h4 {
    margin: 0 0 16px 0;
    font-size: 14px;
    color: #303133;
  }

  .setting-item {
    display: flex;
    align-items: center;
    margin-bottom: 12px;
  }

  .setting-item:last-child {
    margin-bottom: 0;
  }

  .setting-item label {
    width: 80px;
    font-size: 13px;
    color: #606266;
  }

  .setting-item .el-slider {
    flex: 1;
    margin: 0 12px;
  }

  .quality-text {
    width: 40px;
    font-size: 13px;
    color: #909399;
  }

  .upload-results {
    margin-top: 20px;
  }

  .upload-results h4 {
    margin: 0 0 16px 0;
    font-size: 14px;
    color: #303133;
  }

  .image-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 16px;
  }

  .image-item {
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    overflow: hidden;
    background: white;
  }

  .preview-image {
    width: 100%;
    height: 150px;
    object-fit: cover;
  }

  .image-actions {
    padding: 8px;
    display: flex;
    gap: 8px;
  }

  .image-actions .el-button {
    flex: 1;
  }

  .image-stats {
    padding: 8px;
    border-top: 1px solid #f0f0f0;
    font-size: 12px;
  }

  .stat-item {
    display: flex;
    justify-content: space-between;
    margin-bottom: 4px;
  }

  .stat-item:last-child {
    margin-bottom: 0;
  }

  .stat-item.success .stat-value {
    color: #67c23a;
    font-weight: 500;
  }

  .stat-label {
    color: #909399;
  }

  .stat-value {
    color: #303133;
  }

  /* 响应式设计 */
  @media (max-width: 768px) {
    .image-grid {
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 12px;
    }

    .preview-image {
      height: 120px;
    }

    .setting-item {
      flex-direction: column;
      align-items: flex-start;
    }

    .setting-item label {
      width: auto;
      margin-bottom: 8px;
    }

    .setting-item .el-slider {
      width: 100%;
      margin: 0;
    }
  }
</style>
