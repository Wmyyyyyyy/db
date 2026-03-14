<template>
  <PageContainer title="内容审核队列">
    <div class="moderation-container">
      <!-- 审核模式提示 -->
      <el-alert
        :title="`当前审核模式：${currentReviewMode === 'manual' ? '人工审核' : '自动发布'}`"
        :type="currentReviewMode === 'manual' ? 'warning' : 'success'"
        show-icon
        :closable="false"
        class="mode-alert"
      >
        <template #default>
          <el-link type="primary" @click="goToConfig">前往审核设置</el-link>
        </template>
      </el-alert>

      <!-- 统计卡片 -->
      <div class="stats-cards">
        <el-card class="stat-card" shadow="never">
          <div class="stat-content">
            <div class="stat-icon blog-icon">
              <svg viewBox="0 0 24 24" width="24" height="24">
                <path
                  fill="currentColor"
                  d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 12H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z"
                />
              </svg>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.blogs || 0 }}</div>
              <div class="stat-label">博客待审</div>
            </div>
          </div>
        </el-card>

        <el-card class="stat-card" shadow="never">
          <div class="stat-content">
            <div class="stat-icon comment-icon">
              <svg viewBox="0 0 24 24" width="24" height="24">
                <path
                  fill="currentColor"
                  d="M21.99 4c0-1.1-.89-2-1.99-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4-.01-18zM18 14H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z"
                />
              </svg>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.comments || 0 }}</div>
              <div class="stat-label">评论待审</div>
            </div>
          </div>
        </el-card>

        <el-card class="stat-card" shadow="never">
          <div class="stat-content">
            <div class="stat-icon dynamic-icon">
              <svg viewBox="0 0 24 24" width="24" height="24">
                <path
                  fill="currentColor"
                  d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"
                />
              </svg>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.dynamics || 0 }}</div>
              <div class="stat-label">动态待审</div>
            </div>
          </div>
        </el-card>

        <el-card class="stat-card" shadow="never">
          <div class="stat-content">
            <div class="stat-icon total-icon">
              <svg viewBox="0 0 24 24" width="24" height="24">
                <path
                  fill="currentColor"
                  d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"
                />
              </svg>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.total || 0 }}</div>
              <div class="stat-label">总计待审</div>
            </div>
          </div>
        </el-card>
      </div>

      <!-- 过滤和操作栏 -->
      <el-card class="filter-card" shadow="never">
        <div class="filter-container">
          <div class="filter-left">
            <el-select
              v-model="filters.contentType"
              placeholder="全部内容类型"
              clearable
              class="type-select"
              @change="handleFilterChange"
            >
              <el-option label="全部类型" value="" />
              <el-option label="博客" value="blog" />
              <el-option label="评论" value="comment" />
              <el-option label="动态" value="dynamic" />
            </el-select>

            <el-button type="primary" :loading="loading" class="refresh-btn" @click="refreshList">
              <template #icon>
                <svg viewBox="0 0 24 24" width="16" height="16">
                  <path
                    fill="currentColor"
                    d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"
                  />
                </svg>
              </template>
              刷新
            </el-button>
            <el-button class="log-link-btn" @click="goToLogs">
              <template #icon>
                <svg viewBox="0 0 24 24" width="16" height="16">
                  <path
                    fill="currentColor"
                    d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"
                  />
                </svg>
              </template>
              审核日志
            </el-button>
          </div>

          <div class="filter-right">
            <div v-if="selectedItems.length > 0" class="batch-actions">
              <span class="selected-count">已选择 {{ selectedItems.length }} 项</span>
              <el-button
                type="success"
                :loading="batchProcessing"
                class="batch-btn"
                @click="handleBatchApprove"
              >
                <template #icon>
                  <svg viewBox="0 0 24 24" width="16" height="16">
                    <path
                      fill="currentColor"
                      d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"
                    />
                  </svg>
                </template>
                批量批准
              </el-button>
              <el-button
                type="danger"
                :loading="batchProcessing"
                class="batch-btn batch-reject-btn"
                @click="handleBatchReject"
              >
                <template #icon>
                  <svg viewBox="0 0 24 24" width="16" height="16">
                    <path
                      fill="currentColor"
                      d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                    />
                  </svg>
                </template>
                批量拒绝
              </el-button>
            </div>
          </div>
        </div>
      </el-card>

      <!-- 内容列表 -->
      <el-card v-loading="loading" class="content-card" shadow="never">
        <div v-if="items.length === 0" class="empty-state">
          <div class="empty-icon">
            <svg viewBox="0 0 24 24" width="64" height="64">
              <path
                fill="currentColor"
                d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 12h-2v-2h2v2zm0-4h-2V6h2v4z"
              />
            </svg>
          </div>
          <h3>暂无待审核内容</h3>
          <p>所有内容都已审核完毕，干得漂亮！</p>
        </div>

        <div v-else class="content-list">
          <div
            v-for="item in items"
            :key="`${item.content_type}-${item.id}`"
            class="content-item"
            :class="{ selected: selectedItems.includes(item.id) }"
          >
            <div class="item-checkbox" @click="toggleSelect(item.id)">
              <div class="checkbox" :class="{ checked: selectedItems.includes(item.id) }">
                <svg
                  v-if="selectedItems.includes(item.id)"
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                >
                  <path fill="currentColor" d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                </svg>
              </div>
            </div>

            <div class="item-content">
              <div class="item-header">
                <div class="item-type">
                  <span class="type-badge" :class="item.content_type">
                    {{ getTypeLabel(item.content_type) }}
                  </span>
                </div>
                <div class="item-title">{{ item.title }}</div>
              </div>

              <div class="item-preview">{{ item.content_preview }}</div>

              <div class="item-footer">
                <div class="item-author">
                  <el-avatar :size="24" :src="item.author?.avatar" class="author-avatar">
                    {{ item.author?.username?.charAt(0) || '?' }}
                  </el-avatar>
                  <span class="author-name">{{ item.author?.username || '未知用户' }}</span>
                </div>
                <div class="item-time">
                  <el-icon>
                    <svg viewBox="0 0 24 24" width="14" height="14">
                      <path
                        fill="currentColor"
                        d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"
                      />
                    </svg>
                  </el-icon>
                  <span>{{ formatTime(item.created_at) }}</span>
                </div>
              </div>
            </div>

            <div class="item-actions">
              <el-button
                type="success"
                size="small"
                :loading="processingItems[item.id] === 'approve'"
                class="approve-btn"
                @click="handleApprove(item)"
              >
                <template #icon>
                  <svg viewBox="0 0 24 24" width="14" height="14">
                    <path
                      fill="currentColor"
                      d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"
                    />
                  </svg>
                </template>
                批准
              </el-button>
              <el-button
                type="danger"
                size="small"
                :loading="processingItems[item.id] === 'reject'"
                class="reject-btn"
                @click="handleReject(item)"
              >
                <template #icon>
                  <svg viewBox="0 0 24 24" width="14" height="14">
                    <path
                      fill="currentColor"
                      d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                    />
                  </svg>
                </template>
                拒绝
              </el-button>
            </div>
          </div>
        </div>

        <!-- 分页 -->
        <div v-if="items.length > 0" class="pagination-container">
          <el-pagination
            v-model:current-page="pagination.page"
            v-model:page-size="pagination.pageSize"
            :page-sizes="[10, 20, 50, 100]"
            :total="pagination.total"
            layout="total, sizes, prev, pager, next, jumper"
            class="pagination"
            @size-change="handlePageSizeChange"
            @current-change="handlePageChange"
          />
        </div>
      </el-card>

      <!-- 拒绝理由对话框 -->
      <el-dialog
        v-model="rejectDialog.visible"
        title="请输入拒绝理由"
        width="500px"
        :close-on-click-modal="false"
      >
        <el-form :model="rejectDialog" label-width="80px">
          <el-form-item label="拒绝理由">
            <el-input
              v-model="rejectDialog.reason"
              type="textarea"
              :rows="4"
              placeholder="请输入拒绝此内容的理由（可选）"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>
        </el-form>
        <template #footer>
          <span class="dialog-footer">
            <el-button @click="rejectDialog.visible = false">取消</el-button>
            <el-button type="danger" :loading="rejectDialog.loading" @click="confirmReject">
              确认拒绝
            </el-button>
          </span>
        </template>
      </el-dialog>

      <!-- 批量操作确认对话框 -->
      <el-dialog
        v-model="batchDialog.visible"
        title="批量批准确认"
        width="400px"
        :close-on-click-modal="false"
      >
        <p>确认批量批准选中的 {{ selectedItems.length }} 个内容吗？</p>
        <template #footer>
          <span class="dialog-footer">
            <el-button @click="batchDialog.visible = false">取消</el-button>
            <el-button type="success" :loading="batchDialog.loading" @click="confirmBatchApprove">
              确认批准
            </el-button>
          </span>
        </template>
      </el-dialog>

      <!-- 批量拒绝确认对话框 -->
      <el-dialog
        v-model="batchRejectDialog.visible"
        title="批量拒绝确认"
        width="500px"
        :close-on-click-modal="false"
      >
        <el-form :model="batchRejectDialog" label-width="80px">
          <el-form-item label="拒绝理由">
            <el-input
              v-model="batchRejectDialog.reason"
              type="textarea"
              :rows="4"
              placeholder="请输入批量拒绝的理由（可选）"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>
        </el-form>
        <p>确认批量拒绝选中的 {{ selectedItems.length }} 个内容吗？</p>
        <template #footer>
          <span class="dialog-footer">
            <el-button @click="batchRejectDialog.visible = false">取消</el-button>
            <el-button
              type="danger"
              :loading="batchRejectDialog.loading"
              @click="confirmBatchReject"
            >
              确认拒绝
            </el-button>
          </span>
        </template>
      </el-dialog>
    </div>
  </PageContainer>
</template>

<script setup>
  import configAPI from '@/api/admin/config'
  import moderationAPI from '@/api/admin/moderation.js'
  import PageContainer from '@/components/common/PageContainer.vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useRouter } from 'vue-router'

  // 数据状态
  const loading = ref(false)
  const items = ref([])
  const selectedItems = ref([])
  const processingItems = ref({})
  const batchProcessing = ref(false)
  const currentReviewMode = ref('auto')
  const router = useRouter()

  // 分页和过滤
  const pagination = reactive({
    page: 1,
    pageSize: 20,
    total: 0,
  })

  const filters = reactive({
    contentType: '',
  })

  // 对话框状态
  const rejectDialog = reactive({
    visible: false,
    loading: false,
    reason: '',
    currentItem: null,
  })

  const batchDialog = reactive({
    visible: false,
    loading: false,
  })

  const batchRejectDialog = reactive({
    visible: false,
    loading: false,
    reason: '',
  })

  // 计算统计信息
  const stats = computed(() => {
    const result = { blogs: 0, comments: 0, dynamics: 0, total: 0 }
    items.value.forEach(item => {
      if (item.content_type === 'blog') {
        result.blogs++
      } else if (item.content_type === 'comment') {
        result.comments++
      } else if (item.content_type === 'dynamic') {
        result.dynamics++
      }
      result.total++
    })
    return result
  })

  // 工具函数
  const getTypeLabel = type => {
    const map = {
      blog: '博客',
      comment: '评论',
      dynamic: '动态',
    }
    return map[type] || type
  }

  const formatTime = timeStr => {
    if (!timeStr) {
      return ''
    }
    const date = new Date(timeStr)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const fetchReviewMode = async () => {
    try {
      const response = await configAPI.getConfigs()
      if (response?.configs?.content_review_mode) {
        currentReviewMode.value = response.configs.content_review_mode.value
      }
    } catch (error) {
      console.error('获取审核模式失败:', error)
    }
  }

  const goToConfig = () => {
    router.push('/system/config')
  }

  const goToLogs = () => {
    router.push('/security/logs/moderation')
  }

  // 数据获取
  const fetchPendingList = async () => {
    loading.value = true
    try {
      const params = {
        page: pagination.page,
        page_size: pagination.pageSize,
      }
      if (filters.contentType) {
        params.content_type = filters.contentType
      }

      const response = await moderationAPI.getPendingList(params)
      items.value = response.items || []
      pagination.total = response.total || 0
    } catch (error) {
      console.error('获取待审核列表失败:', error)
      ElMessage.error('获取待审核列表失败，请检查网络连接')
    } finally {
      loading.value = false
    }
  }

  // 刷新列表
  const refreshList = () => {
    pagination.page = 1
    fetchPendingList()
  }

  // 过滤变更处理
  const handleFilterChange = () => {
    pagination.page = 1
    fetchPendingList()
  }

  // 分页处理
  const handlePageSizeChange = size => {
    pagination.pageSize = size
    pagination.page = 1
    fetchPendingList()
  }

  const handlePageChange = page => {
    pagination.page = page
    fetchPendingList()
  }

  // 选择项处理
  const toggleSelect = itemId => {
    const index = selectedItems.value.indexOf(itemId)
    if (index > -1) {
      selectedItems.value.splice(index, 1)
    } else {
      selectedItems.value.push(itemId)
    }
  }

  // 单个操作
  const handleApprove = async item => {
    try {
      processingItems.value[item.id] = 'approve'
      await moderationAPI.performAction({
        content_type: item.content_type,
        content_id: item.id,
        action: 'approve',
      })

      // 从列表中移除
      items.value = items.value.filter(
        i => !(i.id === item.id && i.content_type === item.content_type)
      )
      // 从选择中移除
      const selectedIndex = selectedItems.value.indexOf(item.id)
      if (selectedIndex > -1) {
        selectedItems.value.splice(selectedIndex, 1)
      }

      setTimeout(() => {
        ElMessageBox.confirm('内容已批准成功，是否查看审核日志？', '操作成功', {
          confirmButtonText: '查看日志',
          cancelButtonText: '继续审核',
          type: 'success',
        })
          .then(() => {
            router.push('/security/logs/moderation')
          })
          .catch(() => {})
      }, 500)
    } catch (error) {
      console.error('批准操作失败:', error)
      ElMessage.error('批准失败，请重试')
    } finally {
      delete processingItems.value[item.id]
    }
  }

  const handleReject = item => {
    rejectDialog.currentItem = item
    rejectDialog.reason = ''
    rejectDialog.visible = true
  }

  const confirmReject = async () => {
    if (!rejectDialog.currentItem) {
      return
    }

    rejectDialog.loading = true
    try {
      await moderationAPI.performAction({
        content_type: rejectDialog.currentItem.content_type,
        content_id: rejectDialog.currentItem.id,
        action: 'reject',
        reason: rejectDialog.reason,
      })

      // 从列表中移除
      items.value = items.value.filter(
        i =>
          !(
            i.id === rejectDialog.currentItem.id &&
            i.content_type === rejectDialog.currentItem.content_type
          )
      )
      // 从选择中移除
      const selectedIndex = selectedItems.value.indexOf(rejectDialog.currentItem.id)
      if (selectedIndex > -1) {
        selectedItems.value.splice(selectedIndex, 1)
      }
      rejectDialog.visible = false

      setTimeout(() => {
        ElMessageBox.confirm('内容已拒绝成功，是否查看审核日志？', '操作成功', {
          confirmButtonText: '查看日志',
          cancelButtonText: '继续审核',
          type: 'success',
        })
          .then(() => {
            router.push('/security/logs/moderation')
          })
          .catch(() => {})
      }, 500)
    } catch (error) {
      console.error('拒绝操作失败:', error)
      ElMessage.error('拒绝失败，请重试')
    } finally {
      rejectDialog.loading = false
    }
  }

  // 批量操作
  const handleBatchApprove = () => {
    if (selectedItems.value.length === 0) {
      ElMessage.warning('请先选择要批准的内容')
      return
    }
    batchDialog.visible = true
  }

  const confirmBatchApprove = async () => {
    batchDialog.loading = true
    batchProcessing.value = true

    const failedItems = []
    const totalCount = selectedItems.value.length

    try {
      // 逐个处理选中的项目
      for (const itemId of selectedItems.value) {
        const item = items.value.find(i => i.id === itemId)
        if (!item) {
          continue
        }

        try {
          await moderationAPI.performAction({
            content_type: item.content_type,
            content_id: item.id,
            action: 'approve',
          })
        } catch (error) {
          failedItems.push({ id: itemId, reason: '网络错误' })
        }
      }

      // 更新列表（移除成功的项目）
      items.value = items.value.filter(item => !selectedItems.value.includes(item.id))

      // 清空选择
      selectedItems.value = []

      if (failedItems.length === 0) {
        ElMessage.success(`批量批准完成，成功处理了${totalCount}个内容`)
      } else {
        ElMessage.warning(
          `批量批准完成，成功${totalCount - failedItems.length}个，失败${failedItems.length}个`
        )
      }

      batchDialog.visible = false
    } catch (error) {
      console.error('批量批准失败:', error)
      ElMessage.error('批量批准失败')
    } finally {
      batchDialog.loading = false
      batchProcessing.value = false
    }
  }

  // 批量拒绝
  const handleBatchReject = () => {
    if (selectedItems.value.length === 0) {
      ElMessage.warning('请先选择要拒绝的内容')
      return
    }
    batchRejectDialog.reason = ''
    batchRejectDialog.visible = true
  }

  const confirmBatchReject = async () => {
    batchRejectDialog.loading = true
    batchProcessing.value = true

    const failedItems = []
    const totalCount = selectedItems.value.length

    try {
      for (const itemId of selectedItems.value) {
        const item = items.value.find(i => i.id === itemId)
        if (!item) {
          continue
        }

        try {
          await moderationAPI.performAction({
            content_type: item.content_type,
            content_id: item.id,
            action: 'reject',
            reason: batchRejectDialog.reason,
          })
        } catch (error) {
          failedItems.push({ id: itemId, reason: '网络错误' })
        }
      }

      items.value = items.value.filter(item => !selectedItems.value.includes(item.id))
      selectedItems.value = []

      if (failedItems.length === 0) {
        ElMessage.success(`批量拒绝完成，成功处理了${totalCount}个内容`)
      } else {
        ElMessage.warning(
          `批量拒绝完成，成功${totalCount - failedItems.length}个，失败${failedItems.length}个`
        )
      }

      batchRejectDialog.visible = false

      setTimeout(() => {
        ElMessageBox.confirm('批量拒绝完成，是否查看审核日志？', '操作成功', {
          confirmButtonText: '查看日志',
          cancelButtonText: '继续审核',
          type: 'success',
        })
          .then(() => {
            router.push('/security/logs/moderation')
          })
          .catch(() => {})
      }, 500)
    } catch (error) {
      console.error('批量拒绝失败:', error)
      ElMessage.error('批量拒绝失败')
    } finally {
      batchRejectDialog.loading = false
      batchProcessing.value = false
    }
  }

  // 初始化
  onMounted(() => {
    fetchPendingList()
    fetchReviewMode()
  })
</script>

<style scoped>
  .moderation-container {
    padding: 20px;
  }

  .mode-alert {
    margin-bottom: 24px;
  }

  .log-link-btn {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  /* 统计卡片样式 */
  .stats-cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 16px;
    margin-bottom: 24px;
  }

  .stat-card {
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    transition: all 0.3s ease;
  }

  .stat-card:hover {
    border-color: #409eff;
    box-shadow: 0 4px 12px rgba(64, 158, 255, 0.1);
  }

  .stat-content {
    display: flex;
    align-items: center;
    padding: 16px;
  }

  .stat-icon {
    width: 48px;
    height: 48px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-right: 16px;
  }

  .blog-icon {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
  }

  .comment-icon {
    background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
    color: white;
  }

  .dynamic-icon {
    background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
    color: white;
  }

  .total-icon {
    background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
    color: white;
  }

  .stat-info {
    flex: 1;
  }

  .stat-value {
    font-size: 24px;
    font-weight: 700;
    color: #303133;
    margin-bottom: 4px;
  }

  .stat-label {
    font-size: 14px;
    color: #909399;
  }

  /* 过滤卡片样式 */
  .filter-card {
    margin-bottom: 24px;
    border: 1px solid #e4e7ed;
    border-radius: 8px;
  }

  .filter-container {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .filter-left {
    display: flex;
    gap: 12px;
    align-items: center;
  }

  .type-select {
    width: 180px;
  }

  .refresh-btn {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .batch-btn {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .filter-right {
    display: flex;
    align-items: center;
  }

  .batch-actions {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 16px;
    background: linear-gradient(135deg, #f5f7fa 0%, #e4e7ed 100%);
    border-radius: 8px;
    border: 1px solid #dcdfe6;
  }

  .selected-count {
    font-size: 14px;
    font-weight: 600;
    color: #409eff;
    white-space: nowrap;
  }

  .batch-actions .batch-btn {
    border-radius: 6px;
    font-weight: 500;
    padding: 10px 20px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    transition: all 0.3s ease;
  }

  .batch-actions .batch-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
  }

  .batch-actions .batch-btn:active {
    transform: translateY(0);
  }

  /* 内容卡片样式 */
  .content-card {
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    min-height: 400px;
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 60px 20px;
    text-align: center;
  }

  .empty-icon {
    color: #dcdfe6;
    margin-bottom: 20px;
  }

  .empty-state h3 {
    font-size: 18px;
    color: #303133;
    margin-bottom: 8px;
  }

  .empty-state p {
    font-size: 14px;
    color: #909399;
  }

  /* 内容列表样式 */
  .content-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .content-item {
    display: flex;
    align-items: flex-start;
    padding: 16px;
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    transition: all 0.3s ease;
    background: white;
  }

  .content-item:hover {
    border-color: #409eff;
    box-shadow: 0 4px 12px rgba(64, 158, 255, 0.1);
  }

  .content-item.selected {
    border-color: #67c23a;
    background-color: rgba(103, 194, 58, 0.05);
  }

  .item-checkbox {
    margin-right: 12px;
    cursor: pointer;
  }

  .checkbox {
    width: 20px;
    height: 20px;
    border: 2px solid #dcdfe6;
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.3s ease;
  }

  .checkbox.checked {
    border-color: #67c23a;
    background-color: #67c23a;
    color: white;
  }

  .item-content {
    flex: 1;
    min-width: 0;
  }

  .item-header {
    display: flex;
    align-items: center;
    margin-bottom: 8px;
    gap: 8px;
  }

  .item-type {
    flex-shrink: 0;
  }

  .type-badge {
    display: inline-block;
    padding: 2px 8px;
    font-size: 12px;
    border-radius: 12px;
    font-weight: 500;
  }

  .type-badge.blog {
    background-color: rgba(102, 126, 234, 0.1);
    color: #667eea;
    border: 1px solid rgba(102, 126, 234, 0.2);
  }

  .type-badge.comment {
    background-color: rgba(240, 147, 251, 0.1);
    color: #f093fb;
    border: 1px solid rgba(240, 147, 251, 0.2);
  }

  .type-badge.dynamic {
    background-color: rgba(79, 172, 254, 0.1);
    color: #4facfe;
    border: 1px solid rgba(79, 172, 254, 0.2);
  }

  .item-title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .item-preview {
    font-size: 14px;
    color: #606266;
    line-height: 1.5;
    margin-bottom: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .item-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
    color: #909399;
  }

  .item-author {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .author-avatar {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  }

  .author-name {
    font-size: 13px;
  }

  .item-time {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .item-actions {
    display: flex;
    gap: 8px;
    margin-left: 12px;
    flex-shrink: 0;
  }

  .approve-btn {
    background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
    border: none;
    color: white;
  }

  .approve-btn:hover {
    background: linear-gradient(135deg, #36d46a 0%, #2ce0c4 100%);
  }

  .reject-btn {
    background: linear-gradient(135deg, #ff9a9e 0%, #fad0c4 100%);
    border: none;
    color: white;
  }

  .reject-btn:hover {
    background: linear-gradient(135deg, #ff7b81 0%, #f8b8a8 100%);
  }

  /* 分页样式 */
  .pagination-container {
    margin-top: 24px;
    display: flex;
    justify-content: center;
  }

  .pagination {
    margin: 0 auto;
  }

  /* 对话框样式 */
  .dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
  }

  /* 响应式设计 */
  @media (max-width: 768px) {
    .stats-cards {
      grid-template-columns: repeat(2, 1fr);
    }

    .filter-container {
      flex-direction: column;
      gap: 12px;
      align-items: stretch;
    }

    .filter-left,
    .filter-right {
      width: 100%;
    }

    .type-select {
      width: 100%;
    }

    .content-item {
      flex-direction: column;
    }

    .item-checkbox {
      margin-right: 0;
      margin-bottom: 12px;
      align-self: flex-start;
    }

    .item-actions {
      margin-left: 0;
      margin-top: 12px;
      width: 100%;
      justify-content: flex-end;
    }

    .item-footer {
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
    }
  }

  @media (max-width: 480px) {
    .stats-cards {
      grid-template-columns: 1fr;
    }

    .moderation-container {
      padding: 12px;
    }
  }
</style>
