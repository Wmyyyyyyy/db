<template>
  <section class="feed-toolbar-card mb-6">
    <div class="flex flex-col gap-5">
      <div class="toolbar-header">
        <!--        <div class="toolbar-header-content">-->
        <!--          <p class="toolbar-kicker">动态流</p>-->
        <!--          <h2 class="toolbar-title">筛选与排序</h2>-->
        <!--          <p class="toolbar-subtitle">按范围、类型和热度快速切换，移动端也能单手完成操作。</p>-->
        <!--        </div>-->
        <div class="toolbar-summary">
          <span class="toolbar-summary-item">{{ activeFilterLabel }}</span>
          <span class="toolbar-summary-dot"></span>
          <span class="toolbar-summary-item">{{ activeTypeLabel }}</span>
          <span class="toolbar-summary-dot"></span>
          <span class="toolbar-summary-item">{{ activeSortLabel }}</span>
        </div>
      </div>

      <div class="toolbar-section">
        <div class="toolbar-section-header">
          <span class="toolbar-label">范围</span>
          <span class="toolbar-section-indicator" :class="{ active: filterType !== 'all' }">
            {{ filterType === 'following' ? '关注' : '全部' }}
          </span>
        </div>
        <div class="toolbar-pill-group" role="tablist" aria-label="动态范围">
          <button
            v-for="option in filterOptions"
            :key="option.value"
            type="button"
            class="toolbar-pill"
            :class="{ active: filterType === option.value }"
            @click="$emit('filter-change', option.value)"
          >
            {{ option.label }}
          </button>
        </div>
      </div>

      <div class="toolbar-grid">
        <div class="toolbar-section">
          <div class="toolbar-section-header">
            <span class="toolbar-label">类型</span>
            <span v-if="dynamicType" class="toolbar-section-indicator active">
              {{ dynamicTypeOptions.find(opt => opt.value === dynamicType)?.label }}
            </span>
          </div>
          <div class="toolbar-scroll-row" role="tablist" aria-label="动态类型">
            <button
              v-for="option in dynamicTypeOptions"
              :key="option.value || 'all'"
              type="button"
              class="toolbar-chip"
              :class="{ active: dynamicType === option.value }"
              @click="$emit('type-change', option.value)"
            >
              {{ option.label }}
            </button>
          </div>
        </div>

        <div class="toolbar-section">
          <div class="toolbar-section-header">
            <span class="toolbar-label">排序</span>
            <span class="toolbar-section-indicator" :class="{ active: sortBy !== 'time' }">
              {{ sortOptions.find(opt => opt.value === sortBy)?.label }}
            </span>
          </div>
          <div class="sort-toggle" role="tablist" aria-label="动态排序">
            <button
              v-for="option in sortOptions"
              :key="option.value"
              type="button"
              class="sort-toggle-button"
              :class="{ active: sortBy === option.value }"
              @click="$emit('sort-change', option.value)"
            >
              <span class="sort-toggle-title">{{ option.label }}</span>
              <span class="sort-toggle-description">{{ option.description }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
  defineProps({
    filterType: {
      type: String,
      default: 'all',
    },
    dynamicType: {
      type: String,
      default: '',
    },
    sortBy: {
      type: String,
      default: 'time',
    },
    activeFilterLabel: {
      type: String,
      default: '全部',
    },
    activeTypeLabel: {
      type: String,
      default: '全部类型',
    },
    activeSortLabel: {
      type: String,
      default: '最新',
    },
  })

  defineEmits(['filter-change', 'type-change', 'sort-change'])

  const filterOptions = [
    { label: '全部', value: 'all' },
    { label: '关注', value: 'following' },
  ]

  const dynamicTypeOptions = [
    { label: '全部类型', value: '' },
    { label: '状态', value: 'status' },
    { label: '博客', value: 'blog' },
    { label: '关注', value: 'follow' },
  ]

  const sortOptions = [
    { label: '最新', value: 'time', description: '按发布时间' },
    { label: '最热', value: 'hot', description: '优先热门互动' },
  ]
</script>

<style scoped>
  .feed-toolbar-card {
    border: 1px solid hsl(var(--border));
    border-radius: 24px;
    background:
      radial-gradient(circle at top right, hsl(var(--primary) / 0.08), transparent 32%),
      linear-gradient(180deg, hsl(var(--card)), hsl(var(--card)));
    box-shadow: 0 20px 45px hsl(var(--foreground) / 0.06);
    padding: 1.25rem;
  }

  .toolbar-kicker {
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: hsl(var(--primary));
  }

  .toolbar-title {
    margin-top: 0.35rem;
    font-size: 1.25rem;
    font-weight: 700;
    color: hsl(var(--foreground));
  }

  .toolbar-subtitle {
    margin-top: 0.35rem;
    color: hsl(var(--muted-foreground));
    font-size: 0.9375rem;
    line-height: 1.6;
  }

  .toolbar-header {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .toolbar-header-content {
    flex: 1;
  }

  .toolbar-summary {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 1rem;
    border-radius: 999px;
    background: hsl(var(--muted) / 0.65);
    color: hsl(var(--muted-foreground));
    font-size: 0.875rem;
    font-weight: 600;
  }

  .toolbar-summary-item {
    font-weight: 600;
  }

  .toolbar-summary-dot {
    width: 4px;
    height: 4px;
    border-radius: 999px;
    background: hsl(var(--primary) / 0.5);
    flex-shrink: 0;
  }

  .toolbar-section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .toolbar-section-indicator {
    display: inline-flex;
    align-items: center;
    min-height: 28px;
    padding: 0 0.625rem;
    border-radius: 999px;
    background: hsl(var(--muted) / 0.5);
    color: hsl(var(--muted-foreground));
    font-size: 0.75rem;
    font-weight: 600;
    transition: all 0.2s ease;
  }

  .toolbar-section-indicator.active {
    background: hsl(var(--primary) / 0.15);
    color: hsl(var(--primary));
  }

  .toolbar-grid {
    display: grid;
    gap: 1rem;
  }

  .toolbar-section {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .toolbar-label {
    font-size: 0.875rem;
    font-weight: 600;
    color: hsl(var(--foreground));
  }

  .toolbar-pill-group,
  .toolbar-scroll-row {
    display: flex;
    gap: 0.625rem;
  }

  .toolbar-scroll-row {
    overflow-x: auto;
    padding-bottom: 0.25rem;
    scrollbar-width: none;
  }

  .toolbar-scroll-row::-webkit-scrollbar {
    display: none;
  }

  .toolbar-pill,
  .toolbar-chip,
  .sort-toggle-button {
    border: 1px solid hsl(var(--border));
    color: hsl(var(--muted-foreground));
    background: hsl(var(--card));
    transition:
      border-color 0.2s ease,
      background-color 0.2s ease,
      color 0.2s ease,
      box-shadow 0.2s ease,
      transform 0.2s ease;
  }

  .toolbar-pill,
  .toolbar-chip {
    min-height: 44px;
    padding: 0.75rem 1rem;
    border-radius: 999px;
    font-size: 0.9375rem;
    font-weight: 600;
    white-space: nowrap;
  }

  .toolbar-pill.active,
  .toolbar-chip.active,
  .sort-toggle-button.active {
    border-color: hsl(var(--primary));
    background: hsl(var(--primary) / 0.12);
    color: hsl(var(--primary));
    box-shadow: 0 10px 24px hsl(var(--primary) / 0.12);
  }

  .sort-toggle {
    display: grid;
    gap: 0.75rem;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .sort-toggle-button {
    min-height: 72px;
    padding: 0.875rem 1rem;
    border-radius: 18px;
    text-align: left;
  }

  .sort-toggle-title {
    display: block;
    font-size: 0.9375rem;
    font-weight: 700;
    color: hsl(var(--foreground));
  }

  .sort-toggle-description {
    display: block;
    margin-top: 0.25rem;
    font-size: 0.8125rem;
    line-height: 1.45;
    color: hsl(var(--muted-foreground));
  }

  .toolbar-pill:hover,
  .toolbar-chip:hover,
  .sort-toggle-button:hover {
    transform: translateY(-1px);
  }

  .toolbar-pill:focus-visible,
  .toolbar-chip:focus-visible,
  .sort-toggle-button:focus-visible {
    outline: 2px solid hsl(var(--primary));
    outline-offset: 2px;
  }

  @media (min-width: 768px) {
    .feed-toolbar-card {
      padding: 1.5rem;
    }

    .toolbar-header {
      flex-direction: row;
      align-items: flex-start;
      justify-content: space-between;
    }

    .toolbar-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 767px) {
    .feed-toolbar-card {
      border-radius: 20px;
      padding: 1rem;
    }

    .toolbar-header {
      gap: 0.75rem;
    }

    .toolbar-summary {
      width: 100%;
      justify-content: center;
    }

    .toolbar-pill-group {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .toolbar-pill,
    .toolbar-chip,
    .sort-toggle-button {
      transition: none;
    }
  }
</style>
