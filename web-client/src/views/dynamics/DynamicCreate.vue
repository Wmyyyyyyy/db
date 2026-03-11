<template>
  <div class="dynamic-create-page min-h-screen bg-background pt-16">
    <PageHeading title="发布动态" subtitle="分享此刻的想法、见闻或记录下来的图片" />

    <div class="create-container">
      <div class="create-card">
        <div class="create-header">
          <UserAvatar :user="authStore.user" size="lg" bordered border-color="primary/20" />
          <div class="create-body">
            <el-input
              v-model="statusContent"
              type="textarea"
              :rows="6"
              placeholder="分享此刻的想法、见闻或一张让你想记录下来的图片..."
              maxlength="500"
              class="zen-textarea"
              :class="{ 'has-content': statusContent.trim() }"
            />
            <div class="create-body-footer">
              <span class="create-counter">{{ contentLength }}/500</span>
            </div>
          </div>
        </div>

        <div class="create-upload-panel">
          <div class="upload-header">
            <h3 class="upload-title">配图</h3>
            <p class="upload-hint">支持 JPG、PNG、GIF、WebP，最多 9 张，单张最大 20MB</p>
          </div>
          <div class="upload-status" :class="{ active: uploadState.active }">
            <template v-if="uploadState.active">
              <span class="upload-status-text">{{ uploadState.activeUploadCount }} 张上传中</span>
              <span class="upload-status-percent">{{ uploadState.percentage }}%</span>
            </template>
            <template v-else>
              <span class="upload-status-text">{{ uploadedImages.length }} 张已就绪</span>
            </template>
          </div>
        </div>

        <ImageUpload
          v-model="uploadedImages"
          :max-count="9"
          :max-size="20"
          :compress="true"
          :compress-options="{
            maxWidth: 2000,
            maxHeight: 2000,
            quality: 0.8,
          }"
          @upload-progress="handleUploadProgress"
          @upload-success="handleUploadSuccess"
          @upload-error="handleUploadError"
        />
      </div>

      <div class="create-footer">
        <VisibilitySelector v-model="visibility" />

        <div class="create-actions">
          <p class="create-helper-text">{{ publishHelperText }}</p>
          <el-button
            type="primary"
            size="large"
            class="zen-publish-button"
            :loading="publishing"
            :disabled="!canPublish || uploadState.active"
            @click="publishStatus"
          >
            <el-icon v-if="!publishing" class="mr-1"><Promotion /></el-icon>
            <span>{{ publishing ? '发布中...' : '发布动态' }}</span>
          </el-button>
        </div>
      </div>
    </div>

    <PublishFeedback
      :visible="publishFeedback.visible"
      :reviewing="publishFeedback.reviewing"
      :description="publishFeedback.description"
      :dynamic="publishFeedback.dynamic"
      @view="viewPublishedDynamic"
      @dismiss="dismissPublishFeedback"
    />
  </div>
</template>

<script setup>
  import { Promotion } from '@element-plus/icons-vue'
  import { useAuthStore } from '@/stores/auth'
  import UserAvatar from '@/components/common/UserAvatar.vue'
  import PageHeading from '@/components/common/PageHeading.vue'
  import ImageUpload from '@/components/upload/ImageUpload.vue'
  import VisibilitySelector from '@/components/dynamic/VisibilitySelector.vue'
  import PublishFeedback from '@/components/dynamic/PublishFeedback.vue'
  import { useDynamicCreate } from '@/composables/useDynamicCreate'

  const authStore = useAuthStore()

  const {
    statusContent,
    uploadedImages,
    visibility,
    publishing,
    uploadState,
    publishFeedback,
    contentLength,
    canPublish,
    publishHelperText,
    publishStatus,
    handleUploadProgress,
    handleUploadSuccess,
    handleUploadError,
    dismissPublishFeedback,
    viewPublishedDynamic,
  } = useDynamicCreate()
</script>

<style scoped>
  .dynamic-create-page {
    min-height: 100vh;
    background: hsl(var(--background));
  }

  .create-container {
    max-width: 640px;
    margin: 0 auto;
    padding: 0 1rem;
  }
  .create-card {
    border: 1px solid hsl(var(--border));
    border-radius: 24px;
    background:
      radial-gradient(circle at top right, hsl(var(--primary) / 0.08), transparent 32%),
      linear-gradient(180deg, hsl(var(--card)), hsl(var(--card)));
    box-shadow: 0 20px 45px hsl(var(--foreground) / 0.06);
  }
  .create-header {
    display: flex;
    align-items: flex-start;
    gap: 1rem;
    padding: 1.25rem;
    padding-bottom: 1rem;
    border-bottom: 1px solid hsl(var(--border));
  }
  .create-body {
    flex: 1;
  }
  .create-body-footer {
    display: flex;
    justify-content: flex-end;
    margin-top: 0.5rem;
  }
  .create-counter {
    font-size: 0.875rem;
    color: hsl(var(--muted-foreground));
  }
  .create-upload-panel {
    padding: 1.25rem;
    border-top: 1px solid hsl(var(--border));
  }
  .upload-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .upload-title {
    font-size: 1.125rem;
    font-weight: 700;
    color: hsl(var(--foreground));
  }
  .upload-hint {
    margin-top: 0.25rem;
    font-size: 0.875rem;
    color: hsl(var(--muted-foreground));
  }
  .upload-status {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 1rem;
    border-radius: 999px;
    background: hsl(var(--muted) / 0.7);
    color: hsl(var(--muted-foreground));
    font-size: 0.8125rem;
    font-weight: 600;
  }
  .upload-status.active {
    background: hsl(var(--primary) / 0.12);
    color: hsl(var(--primary));
  }
  .upload-status-text {
    font-weight: 600;
  }
  .upload-status-percent {
    font-weight: 700;
    color: hsl(var(--primary));
  }
  .create-footer {
    padding: 1.25rem;
    border-top: 1px solid hsl(var(--border));
  }
  .create-actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
    margin-top: 1rem;
  }
  .create-helper-text {
    color: hsl(var(--muted-foreground));
    font-size: 0.875rem;
    line-height: 1.6;
  }
  .zen-publish-button {
    width: 100%;
    min-height: 48px;
    font-weight: 600;
    border-radius: 16px;
    box-shadow: 0 10px 24px hsl(var(--primary) / 0.18);
  }
  .zen-publish-button:hover {
    transform: translateY(-1px);
  }

  @media (min-width: 768px) {
    .create-card {
      padding: 1.5rem;
    }
    .zen-publish-button {
      width: auto;
      min-width: 144px;
    }
  }
  @media (max-width: 767px) {
    .create-card {
      border-radius: 20px;
      padding: 1rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .zen-publish-button {
      transition: none;
    }
  }
</style>
