<template>
  <div class="editor-skeleton" :class="{ 'is-ready': isReady }">
    <div class="editor-skeleton__toolbar">
      <div
        v-for="i in 12"
        :key="i"
        class="editor-skeleton__button"
        :style="{ animationDelay: `${i * 0.05}s` }"
      ></div>
    </div>

    <div class="editor-skeleton__content">
      <div
        v-for="i in 8"
        :key="i"
        class="editor-skeleton__line"
        :class="{
          'editor-skeleton__line--short': i % 3 === 0,
          'editor-skeleton__line--title': i === 1,
        }"
        :style="{ animationDelay: `${(i + 12) * 0.05}s` }"
      ></div>
    </div>

    <div class="editor-skeleton__footer">
      <div class="editor-skeleton__status"></div>
      <div class="editor-skeleton__counter"></div>
    </div>

    <!-- 加载提示 -->
    <div class="editor-skeleton__loading-hint">正在加载编辑器资源...</div>
  </div>
</template>

<script setup>
  defineProps({
    isReady: {
      type: Boolean,
      default: false,
    },
  })
</script>

<style scoped>
  .editor-skeleton {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(180deg, #fafafa 0%, #ffffff 100%);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    transition: opacity 0.3s ease;
    z-index: 10;
  }

  .editor-skeleton.is-ready {
    opacity: 0;
    pointer-events: none;
  }

  @keyframes shimmer {
    0% {
      background-position: -1000px 0;
    }
    100% {
      background-position: 1000px 0;
    }
  }

  .editor-skeleton__toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 12px;
    border-bottom: 1px solid #e8e8e8;
    background: #ffffff;
  }

  .editor-skeleton__button {
    width: 36px;
    height: 36px;
    border-radius: 4px;
    background: linear-gradient(90deg, #f0f0f0 0%, #f5f5f5 20%, #e8e8e8 40%, #f0f0f0 100%);
    background-size: 1000px 100%;
    animation: shimmer 2s infinite linear;
  }

  .editor-skeleton__content {
    flex: 1;
    padding: 20px 24px;
    overflow: hidden;
  }

  .editor-skeleton__line {
    height: 16px;
    border-radius: 2px;
    background: linear-gradient(90deg, #f0f0f0 0%, #f5f5f5 20%, #e8e8e8 40%, #f0f0f0 100%);
    background-size: 1000px 100%;
    animation: shimmer 2s infinite linear;
    margin-bottom: 12px;
  }

  .editor-skeleton__line--title {
    height: 24px;
    width: 40%;
    margin-bottom: 20px;
  }

  .editor-skeleton__line--short {
    width: 60%;
  }

  .editor-skeleton__footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 16px;
    border-top: 1px solid #e8e8e8;
    background: #ffffff;
  }

  .editor-skeleton__status {
    width: 100px;
    height: 14px;
    border-radius: 2px;
    background: linear-gradient(90deg, #f0f0f0 0%, #f5f5f5 20%, #e8e8e8 40%, #f0f0f0 100%);
    background-size: 1000px 100%;
    animation: shimmer 2s infinite linear;
  }

  .editor-skeleton__counter {
    width: 60px;
    height: 14px;
    border-radius: 2px;
    background: linear-gradient(90deg, #f0f0f0 0%, #f5f5f5 20%, #e8e8e8 40%, #f0f0f0 100%);
    background-size: 1000px 100%;
    animation: shimmer 2s infinite linear;
  }

  .editor-skeleton__loading-hint {
    position: absolute;
    bottom: 60px;
    left: 0;
    right: 0;
    text-align: center;
    color: #666;
    font-size: 14px;
    padding: 8px;
    opacity: 0.8;
    animation: pulse 1.5s infinite ease-in-out;
  }

  @keyframes pulse {
    0%,
    100% {
      opacity: 0.6;
    }
    50% {
      opacity: 1;
    }
  }

  @media (max-width: 767px) {
    .editor-skeleton__toolbar {
      padding: 8px;
      gap: 4px;
    }

    .editor-skeleton__button {
      width: 44px;
      height: 44px;
    }

    .editor-skeleton__content {
      padding: 16px;
    }

    .editor-skeleton__line {
      height: 14px;
      margin-bottom: 10px;
    }

    .editor-skeleton__line--title {
      height: 20px;
      width: 50%;
    }
  }

  .dark .editor-skeleton {
    background: linear-gradient(180deg, #1a1a1a 0%, #242424 100%);
  }

  .dark .editor-skeleton__toolbar,
  .dark .editor-skeleton__footer {
    background: #242424;
    border-color: #383838;
  }

  .dark .editor-skeleton__button,
  .dark .editor-skeleton__line,
  .dark .editor-skeleton__status,
  .dark .editor-skeleton__counter {
    background: linear-gradient(90deg, #2a2a2a 0%, #333333 20%, #222222 40%, #2a2a2a 100%);
    background-size: 1000px 100%;
  }
</style>
