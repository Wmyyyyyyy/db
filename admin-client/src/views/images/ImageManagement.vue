<template>
  <PageContainer title="图片管理">
    <template #actions>
      <el-button type="primary" @click="showUploadDialog = true">
        <el-icon><Upload /></el-icon>
        上传图片
      </el-button>
      <el-button type="warning" :disabled="selectedImages.length === 0" @click="batchCompress">
        <el-icon><Refresh /></el-icon>
        批量压缩
      </el-button>
      <el-button @click="loadStatistics">
        <el-icon><DataAnalysis /></el-icon>
        统计信息
      </el-button>
    </template>

    <!-- 统计卡片 -->
    <div class="statistics-cards">
      <el-card class="stat-card">
        <div class="stat-content">
          <div class="stat-number">{{ statistics.total_images || 0 }}</div>
          <div class="stat-label">总图片数</div>
        </div>
        <el-icon class="stat-icon"><Picture /></el-icon>
      </el-card>

      <el-card class="stat-card">
        <div class="stat-content">
          <div class="stat-number">
            {{ statistics.compression_statistics?.total_original_size_mb || 0 }}MB
          </div>
          <div class="stat-label">原始大小</div>
        </div>
        <el-icon class="stat-icon"><FolderOpened /></el-icon>
      </el-card>

      <el-card class="stat-card">
        <div class="stat-content">
          <div class="stat-number">
            {{ statistics.compression_statistics?.total_compressed_size_mb || 0 }}MB
          </div>
          <div class="stat-label">压缩后大小</div>
        </div>
        <el-icon class="stat-icon"><Folder /></el-icon>
      </el-card>

      <el-card class="stat-card success">
        <div class="stat-content">
          <div class="stat-number">
            {{ statistics.compression_statistics?.space_saved_mb || 0 }}MB
          </div>
          <div class="stat-label">节省空间</div>
        </div>
        <el-icon class="stat-icon"><TrendCharts /></el-icon>
      </el-card>
    </div>

    <!-- 筛选和搜索 -->
    <SearchFilter @search="loadImages" @reset="resetFilters">
      <el-form-item label="图片类型">
        <el-select v-model="filters.type" placeholder="全部类型" clearable style="width: 150px">
          <el-option label="头像" value="avatar" />
          <el-option label="封面" value="cover" />
          <el-option label="内容图片" value="content" />
          <el-option label="通用图片" value="general" />
        </el-select>
      </el-form-item>

      <el-form-item label="处理状态">
        <el-select v-model="filters.status" placeholder="全部状态" clearable style="width: 150px">
          <el-option label="待处理" value="pending" />
          <el-option label="处理中" value="processing" />
          <el-option label="已完成" value="completed" />
          <el-option label="处理失败" value="failed" />
        </el-select>
      </el-form-item>
    </SearchFilter>

    <!-- 图片列表 -->
    <DataTable
      ref="tableRef"
      v-model:page="pagination.page"
      v-model:limit="pagination.pageSize"
      :data="images"
      :loading="loading"
      :total="pagination.total"
      @change="loadImages"
      @selection-change="handleSelectionChange"
    >
      <el-table-column type="selection" width="55" />

      <el-table-column label="预览" width="100">
        <template #default="{ row }">
          <div class="image-preview" @click="previewImage(row)">
            <el-image
              :src="row.thumbnail_url || row.compressed_url || row.original_url"
              fit="cover"
              lazy
            >
              <template #error>
                <div class="image-slot">
                  <el-icon><Picture /></el-icon>
                </div>
              </template>
            </el-image>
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
              :stroke-width="4"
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
          <el-button link type="primary" @click="previewImage(row)">预览</el-button>
          <el-button link type="primary" @click="downloadImage(row)">下载</el-button>
          <el-button link type="danger" @click="deleteImage(row)"> 删除 </el-button>
        </template>
      </el-table-column>
    </DataTable>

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
      width="800px"
      class="image-preview-dialog"
    >
      <div v-if="previewImageData" class="preview-content">
        <div class="preview-image-container">
          <el-image
            :src="previewImageData.compressed_url || previewImageData.original_url"
            :alt="previewImageData.name"
            class="preview-image"
            fit="contain"
            :preview-src-list="[previewImageData.original_url]"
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
                <span class="value"
                  >{{ previewImageData.original_width }}×{{
                    previewImageData.original_height
                  }}</span
                >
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
                  {{
                    formatFileSize(
                      previewImageData.original_size - (previewImageData.compressed_size || 0)
                    )
                  }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </el-dialog>
  </PageContainer>
</template>

<script setup>
  /**
   * 图片管理页面
   * 负责图片的上传、列表展示、批量处理及统计
   */
  import { ref, reactive, onMounted } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import {
    Upload,
    Refresh,
    DataAnalysis,
    Picture,
    FolderOpened,
    Folder,
    TrendCharts,
  } from '@element-plus/icons-vue'
  import PageContainer from '@/components/common/PageContainer.vue'
  import SearchFilter from '@/components/common/SearchFilter.vue'
  import DataTable from '@/components/common/DataTable.vue'
  import ImageUploader from '@/components/common/ImageUploader.vue'
  import { imageApi } from '@/api/image'

  // 响应式数据
  const loading = ref(false)
  const images = ref([])
  const selectedImages = ref([])
  const statistics = ref({})
  const tableRef = ref(null)

  // 分页
  const pagination = reactive({
    page: 1,
    pageSize: 20,
    total: 0,
  })

  // 筛选条件
  const filters = reactive({
    type: '',
    status: '',
  })

  // 对话框状态
  const showUploadDialog = ref(false)
  const showPreviewDialog = ref(false)
  const previewImageData = ref(null)

  // 上传组件引用
  const uploaderRef = ref(null)

  // 方法

  /**
   * 加载图片列表
   */
  const loadImages = async () => {
    loading.value = true

    try {
      const params = {
        page: pagination.page,
        page_size: pagination.pageSize,
        ...filters,
      }

      // API 已在拦截器处理成功/失败，此处直接获取数据载荷
      const data = await imageApi.getImages(params)
      images.value = data.items || []
      pagination.total = data.total || 0
    } catch (error) {
      console.error('加载图片列表失败:', error)
      ElMessage.error('加载图片列表失败')
    } finally {
      loading.value = false
    }
  }

  /**
   * 加载统计信息
   */
  const loadStatistics = async () => {
    try {
      const response = await imageApi.getImageStatistics()
      statistics.value = response
    } catch (error) {
      console.error('加载统计信息失败:', error)
    }
  }

  /**
   * 重置筛选
   */
  const resetFilters = () => {
    filters.type = ''
    filters.status = ''
    pagination.page = 1
    loadImages()
  }

  /**
   * 选择项变化回调
   */
  const handleSelectionChange = selection => {
    selectedImages.value = selection
  }

  /**
   * 批量压缩处理
   */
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
      await imageApi.batchCompress({
        image_ids: imageIds,
        quality: 80,
      })

      ElMessage.success('批量压缩任务已提交')
      loadImages()
      loadStatistics()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('批量压缩失败:', error)
        ElMessage.error('批量压缩失败')
      }
    }
  }

  /**
   * 预览图片
   */
  const previewImage = image => {
    previewImageData.value = image
    showPreviewDialog.value = true
  }

  /**
   * 下载图片
   */
  const downloadImage = image => {
    const url = image.compressed_url || image.original_url
    const link = document.createElement('a')
    link.href = url
    link.download = image.name
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  /**
   * 删除图片
   */
  const deleteImage = async image => {
    try {
      await ElMessageBox.confirm(`确定要删除图片 "${image.name}" 吗？`, '确认删除', {
        type: 'warning',
      })

      await imageApi.deleteImage(image.id)
      ElMessage.success('图片删除成功')
      loadImages()
      loadStatistics()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('删除图片失败:', error)
        ElMessage.error('删除图片失败')
      }
    }
  }

  /**
   * 上传成功回调
   */
  const handleUploadSuccess = () => {
    loadImages()
    loadStatistics()
  }

  /**
   * 对话框关闭回调
   */
  const handleUploadDialogClose = () => {
    if (uploaderRef.value) {
      uploaderRef.value.clearImages()
    }
  }

  // 辅助工具方法

  /**
   * 格式化文件大小
   */
  const formatFileSize = bytes => {
    if (!bytes) {
      return '0 B'
    }

    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  /**
   * 格式化时间
   */
  const formatDateTime = dateString => {
    if (!dateString) {
      return '-'
    }
    return new Date(dateString).toLocaleString('zh-CN')
  }

  /**
   * 获取类型显示名称
   */
  const getTypeDisplayName = type => {
    const typeMap = {
      avatar: '头像',
      cover: '封面',
      content: '内容图片',
      general: '通用图片',
    }
    return typeMap[type] || type
  }

  /**
   * 获取类型标签样式
   */
  const getTypeTagType = type => {
    const typeMap = {
      avatar: 'success',
      cover: 'warning',
      content: 'info',
      general: '',
    }
    return typeMap[type] || ''
  }

  /**
   * 获取状态显示名称
   */
  const getStatusDisplayName = status => {
    const statusMap = {
      pending: '待处理',
      processing: '处理中',
      completed: '已完成',
      failed: '处理失败',
    }
    return statusMap[status] || status
  }

  /**
   * 获取状态标签样式
   */
  const getStatusTagType = status => {
    const statusMap = {
      pending: 'info',
      processing: 'warning',
      completed: 'success',
      failed: 'danger',
    }
    return statusMap[status] || ''
  }

  /**
   * 获取压缩率颜色
   */
  const getCompressionColor = percentage => {
    if (percentage >= 50) {
      return '#67c23a'
    }
    if (percentage >= 30) {
      return '#e6a23c'
    }
    return '#f56c6c'
  }

  // 挂载加载数据
  onMounted(() => {
    loadImages()
    loadStatistics()
  })
</script>

<style scoped>
  .statistics-cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 16px;
    margin-bottom: 24px;
  }

  .stat-card {
    border: none;
    box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
    transition: all 0.3s;
  }

  .stat-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 21, 41, 0.12);
  }

  .stat-card.success {
    border-left: 4px solid #67c23a;
  }

  :deep(.stat-card .el-card__body) {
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

  .image-preview {
    width: 60px;
    height: 60px;
    border-radius: 4px;
    overflow: hidden;
    cursor: pointer;
    border: 1px solid #ebeef5;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: #f5f7fa;
  }

  .image-preview :deep(.el-image) {
    width: 100%;
    height: 100%;
  }

  .image-slot {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    height: 100%;
    color: #909399;
    font-size: 20px;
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
    width: 60px;
  }

  .rate-text {
    font-size: 12px;
    font-weight: 500;
  }

  .no-compression {
    font-size: 12px;
    color: #c0c4cc;
  }

  .image-preview-dialog :deep(.el-dialog__body) {
    padding-top: 10px;
  }

  .preview-content {
    display: flex;
    gap: 24px;
  }

  .preview-image-container {
    flex: 1;
    text-align: center;
    background-color: #f5f7fa;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 400px;
  }

  .preview-image {
    max-width: 100%;
    max-height: 500px;
    border-radius: 4px;
  }

  .preview-info {
    width: 280px;
    flex-shrink: 0;
  }

  .info-section {
    margin-bottom: 24px;
  }

  .info-section h4 {
    margin: 0 0 12px 0;
    font-size: 15px;
    color: #1e293b;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 8px;
  }

  .info-grid {
    display: grid;
    gap: 10px;
  }

  .info-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 13px;
  }

  .info-item .label {
    color: #64748b;
  }

  .info-item .value {
    color: #1e293b;
    font-weight: 500;
  }

  .info-item .value.success {
    color: #10b981;
  }

  /* 响应式设计 */
  @media (max-width: 768px) {
    .preview-content {
      flex-direction: column;
    }

    .preview-info {
      width: 100%;
    }
  }
</style>
