<template>
  <div class="image-management">
    <!-- 页面头部 -->
    <div class="page-header">
      <h1>图片管理</h1>
      <div class="header-actions">
        <el-button type="primary" @click="showUploadDialog = true">
          <el-icon><Upload /></el-icon>
          上传图片
        </el-button>
        <el-button 
          type="warning" 
          :disabled="selectedImages.length === 0"
          @click="batchCompress"
        >
          <el-icon><Refresh /></el-icon>
          批量压缩
        </el-button>
        <el-button @click="loadStatistics">
          <el-icon><DataAnalysis /></el-icon>
          统计信息
        </el-button>
      </div>
    </div>

    <!-- 统计卡片 -->
    <div class="statistics-cards">
      <el-card class="stat-card">
        <div class="stat-content">
          <div class="stat-number">{{ statistics.total_images }}</div>
          <div class="stat-label">总图片数</div>
        </div>
        <el-icon class="stat-icon"><Picture /></el-icon>
      </el-card>
      
      <el-card class="stat-card">
        <div class="stat-content">
          <div class="stat-number">{{ statistics.compression_statistics?.total_original_size_mb || 0 }}MB</div>
          <div class="stat-label">原始大小</div>
        </div>
        <el-icon class="stat-icon"><FolderOpened /></el-icon>
      </el-card>
      
      <el-card class="stat-card">
        <div class="stat-content">
          <div class="stat-number">{{ statistics.compression_statistics?.total_compressed_size_mb || 0 }}MB</div>
          <div class="stat-label">压缩后大小</div>
        </div>
        <el-icon class="stat-icon"><Folder /></el-icon>
      </el-card>
      
      <el-card class="stat-card success">
        <div class="stat-content">
          <div class="stat-number">{{ statistics.compression_statistics?.space_saved_mb || 0 }}MB</div>
          <div class="stat-label">节省空间</div>
        </div>
        <el-icon class="stat-icon"><TrendCharts /></el-icon>
      </el-card>
    </div>

    <!-- 筛选和搜索 -->
    <el-card class="filter-card">
      <div class="filter-row">
        <div class="filter-item">
          <label>图片类型:</label>
          <el-select v-model="filters.type" placeholder="全部类型" clearable>
            <el-option label="头像" value="avatar" />
            <el-option label="封面" value="cover" />
            <el-option label="内容图片" value="content" />
            <el-option label="通用图片" value="general" />
          </el-select>
        </div>
        
        <div class="filter-item">
          <label>处理状态:</label>
          <el-select v-model="filters.status" placeholder="全部状态" clearable>
            <el-option label="待处理" value="pending" />
            <el-option label="处理中" value="processing" />
            <el-option label="已完成" value="completed" />
            <el-option label="处理失败" value="failed" />
          </el-select>
        </div>
        
        <div class="filter-item">
          <el-button type="primary" @click="loadImages">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="resetFilters">重置</el-button>
        </div>
      </div>
    </el-card>

    <!-- 图片列表 -->
    <el-card class="table-card">
      <div class="table-header">
        <div class="table-title">图片列表</div>
        <div class="table-actions">
          <el-checkbox 
            v-model="selectAll" 
            :indeterminate="isIndeterminate"
            @change="handleSelectAll"
          >
            全选
          </el-checkbox>
        </div>
      </div>

      <el-table
        v-loading="loading"
        :data="images"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        
        <el-table-column label="预览" width="100">
          <template #default="{ row }">
            <div class="image-preview">
              <img 
                :src="row.thumbnail_url || row.compressed_url || row.original_url" 
                :alt="row.name"
                @click="previewImage(row)"
              />
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="name" label="图片名称" min-width="200">
          <template #default="{ row }">
            <div class="image-name">
              <div class="name-text">{{ row.name }}</div>
              <div class="name-meta">
                {{ row.original_width }}×{{ row.original_height }} | 
                {{ row.original_format }}
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="image_type" label="类型" width="100">
          <template #default="{ row }">
            <el-tag :type="getTypeTagType(row.image_type)">
              {{ getTypeDisplayName(row.image_type) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column label="文件大小" width="120">
          <template #default="{ row }">
            <div class="size-info">
              <div class="original-size">原始: {{ formatFileSize(row.original_size) }}</div>
              <div v-if="row.compressed_size" class="compressed-size">
                压缩: {{ formatFileSize(row.compressed_size) }}
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="压缩率" width="100">
          <template #default="{ row }">
            <div v-if="row.compression_percentage > 0" class="compression-rate">
              <el-progress 
                :percentage="row.compression_percentage" 
                :color="getCompressionColor(row.compression_percentage)"
                :show-text="false"
              />
              <span class="rate-text">{{ row.compression_percentage }}%</span>
            </div>
            <span v-else class="no-compression">未压缩</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusTagType(row.status)">
              {{ getStatusDisplayName(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="created_at" label="上传时间" width="160">
          <template #default="{ row }">
            {{ formatDateTime(row.created_at) }}
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="previewImage(row)">预览</el-button>
            <el-button size="small" @click="downloadImage(row)">下载</el-button>
            <el-button 
              size="small" 
              type="danger" 
              @click="deleteImage(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :total="pagination.total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="loadImages"
          @current-change="loadImages"
        />
      </div>
    </el-card>

    <!-- 上传对话框 -->
    <el-dialog
      v-model="showUploadDialog"
      title="上传图片"
      width="600px"
      @closed="handleUploadDialogClose"
    >
      <ImageUploader
        ref="uploaderRef"
        :multiple="true"
        :show-settings="true"
        @upload-success="handleUploadSuccess"
      />
    </el-dialog>

    <!-- 图片预览对话框 -->
    <el-dialog
      v-model="showPreviewDialog"
      :title="previewImageData?.name"
      width="80%"
      class="image-preview-dialog"
    >
      <div v-if="previewImageData" class="preview-content">
        <div class="preview-image-container">
          <img 
            :src="previewImageData.compressed_url || previewImageData.original_url"
            :alt="previewImageData.name"
            class="preview-image"
          />
        </div>
        
        <div class="preview-info">
          <div class="info-section">
            <h4>基本信息</h4>
            <div class="info-grid">
              <div class="info-item">
                <span class="label">文件名:</span>
                <span class="value">{{ previewImageData.name }}</span>
              </div>
              <div class="info-item">
                <span class="label">类型:</span>
                <span class="value">{{ getTypeDisplayName(previewImageData.image_type) }}</span>
              </div>
              <div class="info-item">
                <span class="label">尺寸:</span>
                <span class="value">{{ previewImageData.original_width }}×{{ previewImageData.original_height }}</span>
              </div>
              <div class="info-item">
                <span class="label">格式:</span>
                <span class="value">{{ previewImageData.original_format }}</span>
              </div>
            </div>
          </div>
          
          <div class="info-section">
            <h4>压缩信息</h4>
            <div class="info-grid">
              <div class="info-item">
                <span class="label">原始大小:</span>
                <span class="value">{{ formatFileSize(previewImageData.original_size) }}</span>
              </div>
              <div class="info-item">
                <span class="label">压缩大小:</span>
                <span class="value">{{ formatFileSize(previewImageData.compressed_size) }}</span>
              </div>
              <div class="info-item">
                <span class="label">压缩率:</span>
                <span class="value success">{{ previewImageData.compression_percentage }}%</span>
              </div>
              <div class="info-item">
                <span class="label">节省空间:</span>
                <span class="value success">
                  {{ formatFileSize(previewImageData.original_size - previewImageData.compressed_size) }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Upload, Refresh, DataAnalysis, Picture, FolderOpened, 
  Folder, TrendCharts, Search
} from '@element-plus/icons-vue'
import ImageUploader from '@/components/common/ImageUploader.vue'
import { imageApi } from '@/api/image'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'

// 响应式数据
const loading = ref(false)
const images = ref([])
const selectedImages = ref([])
const statistics = ref({})

// 分页
const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0
})

// 筛选条件
const filters = reactive({
  type: '',
  status: ''
})

// 对话框状态
const showUploadDialog = ref(false)
const showPreviewDialog = ref(false)
const previewImageData = ref(null)

// 上传组件引用
const uploaderRef = ref(null)

// 全选状态
const selectAll = ref(false)
const isIndeterminate = computed(() => {
  const selectedCount = selectedImages.value.length
  return selectedCount > 0 && selectedCount < images.value.length
})

// 方法
const loadImages = async () => {
  loading.value = true
  
  try {
    const params = {
      page: pagination.page,
      page_size: pagination.pageSize,
      ...filters
    }
    
    const response = await imageApi.getImages(params)
    
    if (isSuccess(response)) {
      const data = getData(response)
      images.value = data.items || []
      pagination.total = data.total || 0
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    ElMessage.error('加载图片列表失败')
  } finally {
    loading.value = false
  }
}

const loadStatistics = async () => {
  try {
    const response = await imageApi.getImageStatistics()
    
    if (isSuccess(response)) {
      statistics.value = getData(response)
    }
  } catch (error) {
    console.error('加载统计信息失败:', error)
  }
}

const resetFilters = () => {
  filters.type = ''
  filters.status = ''
  pagination.page = 1
  loadImages()
}

const handleSelectionChange = (selection) => {
  selectedImages.value = selection
  selectAll.value = selection.length === images.value.length
}

const handleSelectAll = (checked) => {
  // 这里需要通过表格组件的方法来实现全选
  // 由于我们使用的是 el-table，需要通过 ref 来操作
}

const batchCompress = async () => {
  if (selectedImages.value.length === 0) {
    ElMessage.warning('请选择要压缩的图片')
    return
  }
  
  try {
    await ElMessageBox.confirm(
      `确定要重新压缩选中的 ${selectedImages.value.length} 张图片吗？`,
      '批量压缩',
      { type: 'warning' }
    )
    
    const imageIds = selectedImages.value.map(img => img.id)
    const response = await imageApi.batchCompress({
      image_ids: imageIds,
      quality: 80
    })
    
    if (isSuccess(response)) {
      ElMessage.success('批量压缩任务已提交')
      loadImages()
      loadStatistics()
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('批量压缩失败')
    }
  }
}

const previewImage = (image) => {
  previewImageData.value = image
  showPreviewDialog.value = true
}

const downloadImage = (image) => {
  const url = image.compressed_url || image.original_url
  const link = document.createElement('a')
  link.href = url
  link.download = image.name
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

const deleteImage = async (image) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除图片 "${image.name}" 吗？`,
      '确认删除',
      { type: 'warning' }
    )
    
    const response = await imageApi.deleteImage(image.id)
    
    if (isSuccess(response)) {
      ElMessage.success('图片删除成功')
      loadImages()
      loadStatistics()
    } else {
      ElMessage.error(getErrorMessage(response))
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除图片失败')
    }
  }
}

const handleUploadSuccess = () => {
  loadImages()
  loadStatistics()
}

const handleUploadDialogClose = () => {
  if (uploaderRef.value) {
    uploaderRef.value.clearImages()
  }
}

// 工具方法
const formatFileSize = (bytes) => {
  if (!bytes) return '0 B'
  
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const formatDateTime = (dateString) => {
  return new Date(dateString).toLocaleString('zh-CN')
}

const getTypeDisplayName = (type) => {
  const typeMap = {
    avatar: '头像',
    cover: '封面',
    content: '内容图片',
    general: '通用图片'
  }
  return typeMap[type] || type
}

const getTypeTagType = (type) => {
  const typeMap = {
    avatar: 'success',
    cover: 'warning',
    content: 'info',
    general: ''
  }
  return typeMap[type] || ''
}

const getStatusDisplayName = (status) => {
  const statusMap = {
    pending: '待处理',
    processing: '处理中',
    completed: '已完成',
    failed: '处理失败'
  }
  return statusMap[status] || status
}

const getStatusTagType = (status) => {
  const statusMap = {
    pending: 'info',
    processing: 'warning',
    completed: 'success',
    failed: 'danger'
  }
  return statusMap[status] || ''
}

const getCompressionColor = (percentage) => {
  if (percentage >= 50) return '#67c23a'
  if (percentage >= 30) return '#e6a23c'
  return '#f56c6c'
}

// 组件挂载时加载数据
onMounted(() => {
  loadImages()
  loadStatistics()
})
</script>

<style scoped>
.image-management {
  padding: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.page-header h1 {
  margin: 0;
  font-size: 24px;
  color: #303133;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.statistics-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.stat-card {
  border: none;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.stat-card.success {
  border-left: 4px solid #67c23a;
}

.stat-card .el-card__body {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
}

.stat-content {
  flex: 1;
}

.stat-number {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.stat-icon {
  font-size: 32px;
  color: #c0c4cc;
}

.filter-card {
  margin-bottom: 20px;
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}

.filter-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.filter-item label {
  font-size: 14px;
  color: #606266;
  white-space: nowrap;
}

.table-card {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.table-title {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
}

.image-preview {
  width: 60px;
  height: 60px;
  border-radius: 4px;
  overflow: hidden;
  cursor: pointer;
}

.image-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-name {
  line-height: 1.4;
}

.name-text {
  font-weight: 500;
  color: #303133;
  margin-bottom: 4px;
}

.name-meta {
  font-size: 12px;
  color: #909399;
}

.size-info {
  font-size: 12px;
  line-height: 1.4;
}

.original-size {
  color: #606266;
}

.compressed-size {
  color: #67c23a;
  font-weight: 500;
}

.compression-rate {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.rate-text {
  font-size: 12px;
  font-weight: 500;
}

.no-compression {
  font-size: 12px;
  color: #c0c4cc;
}

.pagination-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

.image-preview-dialog .preview-content {
  display: flex;
  gap: 20px;
}

.preview-image-container {
  flex: 1;
  text-align: center;
}

.preview-image {
  max-width: 100%;
  max-height: 500px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.preview-info {
  width: 300px;
  flex-shrink: 0;
}

.info-section {
  margin-bottom: 20px;
}

.info-section h4 {
  margin: 0 0 12px 0;
  font-size: 14px;
  color: #303133;
  border-bottom: 1px solid #e4e7ed;
  padding-bottom: 8px;
}

.info-grid {
  display: grid;
  gap: 8px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
}

.info-item .label {
  color: #909399;
}

.info-item .value {
  color: #303133;
  font-weight: 500;
}

.info-item .value.success {
  color: #67c23a;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }
  
  .statistics-cards {
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  }
  
  .filter-row {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .image-preview-dialog .preview-content {
    flex-direction: column;
  }
  
  .preview-info {
    width: 100%;
  }
}
</style>