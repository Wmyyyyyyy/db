<template>
  <div class="skeleton-card bg-card rounded-xl shadow-sm border border-border overflow-hidden">
    <!-- 封面占位 -->
    <div class="aspect-[3/2] md:aspect-[16/9] bg-muted animate-pulse" ></div>

    <div class="p-4 md:p-6">
      <!-- 标题 -->
      <div class="h-5 md:h-6 bg-muted rounded-md w-[85%] mb-2 animate-pulse" ></div>
      <div class="h-5 md:h-6 bg-muted rounded-md w-2/3 mb-3 md:mb-4 animate-pulse" ></div>

      <!-- 摘要 -->
      <div class="space-y-2 mb-3 md:mb-4">
        <div class="h-4 bg-muted rounded w-full animate-pulse" ></div>
        <div class="h-4 bg-muted rounded w-[83%] animate-pulse" ></div>
      </div>

      <!-- 标签 -->
      <div class="flex gap-2 mb-3 md:mb-4">
        <div class="h-6 w-16 bg-muted rounded-full animate-pulse" ></div>
        <div class="h-6 w-20 bg-muted rounded-full animate-pulse" ></div>
        <div class="h-6 w-14 bg-muted rounded-full animate-pulse" ></div>
      </div>

      <!-- 作者 + 统计 -->
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <div class="w-8 h-8 rounded-full bg-muted animate-pulse" ></div>
          <div class="h-4 w-20 bg-muted rounded animate-pulse" ></div>
        </div>
        <div class="h-4 w-16 bg-muted rounded animate-pulse" ></div>
      </div>
    </div>
  </div>
</template>

<script setup>
// 列表卡片骨架，用于博客/问答/专栏列表加载态
</script>

<style scoped>
  .animate-pulse {
    animation: skeleton-pulse 1.5s ease-in-out infinite;
  }

  @keyframes skeleton-pulse {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.5;
    }
  }
</style>
