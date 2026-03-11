<template>
  <section v-if="visible" class="feedback-card mb-6" role="alert" aria-live="polite">
    <Transition name="feedback-fade" appear>
      <div class="feedback-content">
        <div class="feedback-main">
          <div class="feedback-status" :class="reviewing ? 'reviewing' : 'success'">
            <div class="feedback-icon">
              <el-icon v-if="!reviewing"><Check /></el-icon>
              <el-icon v-else><Clock /></el-icon>
            </div>
            <span class="feedback-badge">
              {{ reviewing ? '审核中' : '已发布' }}
            </span>
            <h3 class="feedback-title">
              {{ reviewing ? '已提交审核' : '发布成功' }}
            </h3>
            <p class="feedback-description">{{ description }}</p>
          </div>
        </div>

        <div class="feedback-actions">
          <el-button
            v-if="dynamic"
            type="primary"
            size="large"
            class="feedback-action-primary"
            @click="$emit('view')"
          >
            <el-icon class="mr-1"><View /></el-icon>
            查看动态
          </el-button>
          <el-button size="large" class="feedback-action-secondary" @click="$emit('dismiss')">
            继续发布
          </el-button>
        </div>
      </div>
    </Transition>
  </section>
</template>

<script setup>
  import { Check, Clock, View } from '@element-plus/icons-vue'

  defineProps({
    visible: {
      type: Boolean,
      default: false,
    },
    reviewing: {
      type: Boolean,
      default: false,
    },
    description: {
      type: String,
      default: '',
    },
    dynamic: {
      type: Object,
      default: null,
    },
  })

  defineEmits(['view', 'dismiss'])
</script>

<style scoped>
  .feedback-card {
    padding: 1.125rem 1.25rem;
    border: 1px solid hsl(var(--border));
    border-radius: 24px;
    background:
      radial-gradient(circle at top right, hsl(var(--primary) / 0.08), transparent 32%),
      linear-gradient(180deg, hsl(var(--card)), hsl(var(--card)));
    box-shadow: 0 20px 45px hsl(var(--foreground) / 0.06);
  }
  .feedback-content {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .feedback-main {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  .feedback-status {
    display: inline-flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.5rem 1rem;
    border-radius: 999px;
    background: hsl(var(--muted) / 0.5);
    width: fit-content;
  }
  .feedback-status.success {
    background: hsl(var(--success) / 0.12);
  }
  .feedback-status.reviewing {
    background: hsl(var(--warning) / 0.12);
  }
  .feedback-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    font-size: 1rem;
  }
  .feedback-status.success .feedback-icon {
    background: hsl(var(--success) / 0.2);
    color: hsl(var(--success));
  }
  .feedback-status.reviewing .feedback-icon {
    background: hsl(var(--warning) / 0.2);
    color: hsl(var(--warning));
  }
  .feedback-badge {
    font-size: 0.875rem;
    font-weight: 700;
  }
  .feedback-status.success .feedback-badge {
    color: hsl(var(--success));
  }
  .feedback-status.reviewing .feedback-badge {
    color: hsl(var(--warning));
  }
  .feedback-title {
    margin-top: 0.875rem;
    font-size: 1.0625rem;
    font-weight: 700;
    color: hsl(var(--foreground));
  }
  .feedback-description {
    margin-top: 0.4rem;
    color: hsl(var(--muted-foreground));
    line-height: 1.6;
  }
  .feedback-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
  }
  .feedback-action-primary {
    flex: 1;
    min-width: 120px;
  }
  .feedback-action-secondary {
    flex: 1;
    min-width: 120px;
    border: 1px solid hsl(var(--border));
    background: hsl(var(--card));
    color: hsl(var(--foreground));
  }
  .feedback-action-secondary:hover {
    background: hsl(var(--muted));
    border-color: hsl(var(--primary) / 0.3);
  }

  .feedback-fade-enter-active {
    animation: feedback-in 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
  }

  .feedback-fade-leave-active {
    animation: feedback-out 0.25s ease-in forwards;
  }

  @keyframes feedback-in {
    from {
      opacity: 0;
      transform: translateY(-12px) scale(0.96);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  @keyframes feedback-out {
    from {
      opacity: 1;
      transform: translateY(0);
    }
    to {
      opacity: 0;
      transform: translateY(-8px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .feedback-fade-enter-active,
    .feedback-fade-leave-active {
      animation: none;
    }
  }
</style>
