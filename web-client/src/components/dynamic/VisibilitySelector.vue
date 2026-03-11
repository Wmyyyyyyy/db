<template>
  <div class="visibility-selector">
    <div class="visibility-header">
      <span class="visibility-label">可见范围</span>
      <span class="visibility-badge">{{ activeLabel }}</span>
    </div>
    <div class="visibility-grid" role="tablist" aria-label="动态可见范围">
      <button
        v-for="option in options"
        :key="option.value"
        type="button"
        class="visibility-option"
        :class="{ active: modelValue === option.value }"
        @click="$emit('update:modelValue', option.value)"
      >
        <span class="visibility-title">{{ option.label }}</span>
        <span class="visibility-description">{{ option.description }}</span>
      </button>
    </div>
  </div>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    modelValue: {
      type: String,
      default: 'public',
    },
  })

  defineEmits(['update:modelValue'])

  const options = [
    { label: '公开', value: 'public', description: '所有人可见' },
    { label: '仅关注者', value: 'followers', description: '关注你的人可见' },
    { label: '私密', value: 'private', description: '仅自己可见' },
  ]

  const activeLabel = computed(
    () => options.find(option => option.value === props.modelValue)?.label || '公开'
  )
</script>

<style scoped>
  .visibility-section {
    margin-bottom: 1rem;
  }
  .visibility-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .visibility-label {
    font-size: 0.875rem;
    font-weight: 600;
    color: hsl(var(--foreground));
  }
  .visibility-badge {
    display: inline-flex;
    align-items: center;
    min-height: 28px;
    padding: 0 0.625rem;
    border-radius: 999px;
    background: hsl(var(--primary) / 0.15);
    color: hsl(var(--primary));
    font-size: 0.75rem;
    font-weight: 600;
  }
  .visibility-grid {
    display: grid;
    gap: 0.75rem;
    margin-top: 0.75rem;
  }
  .visibility-option {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-height: 72px;
    padding: 0.875rem 1rem;
    border-radius: 18px;
    text-align: left;
    border: 1px solid hsl(var(--border));
    background: hsl(var(--card));
    color: hsl(var(--muted-foreground));
    transition: all 0.2s ease;
  }
  .visibility-option:hover {
    background: hsl(var(--muted) / 0.5);
  }
  .visibility-option.active {
    border-color: hsl(var(--primary));
    background: hsl(var(--primary) / 0.12);
    color: hsl(var(--primary));
  }
  .visibility-title {
    display: block;
    font-size: 0.9375rem;
    font-weight: 700;
    color: hsl(var(--foreground));
  }
  .visibility-description {
    display: block;
    margin-top: 0.25rem;
    font-size: 0.8125rem;
    line-height: 1.45;
    color: hsl(var(--muted-foreground));
  }

  @media (min-width: 768px) {
    .visibility-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  @media (max-width: 767px) {
    .visibility-grid {
      grid-template-columns: 1fr;
    }
    .visibility-option {
      min-height: 64px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .visibility-option {
      transition: none;
    }
  }
</style>
