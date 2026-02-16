<template>
  <div
    class="skeleton-article max-w-5xl mx-auto px-4 py-8"
    aria-busy="true"
    aria-label="正在加载文章…"
  >
    <!-- 封面占位 -->
    <div class="aspect-[21/9] bg-muted rounded-xl mb-6 animate-pulse" ></div>

    <div class="bg-card rounded-xl shadow-sm border border-border overflow-hidden p-8 md:p-12">
      <!-- 标题 -->
      <div class="h-9 md:h-10 bg-muted rounded-md w-[85%] mb-2 animate-pulse" ></div>
      <div class="h-9 md:h-10 bg-muted rounded-md w-3/4 mb-8 animate-pulse" ></div>

      <!-- 作者信息 -->
      <div class="flex items-center gap-4 mb-8">
        <div class="w-12 h-12 rounded-full bg-muted animate-pulse" ></div>
        <div class="flex-1 space-y-2">
          <div class="h-5 w-24 bg-muted rounded animate-pulse" ></div>
          <div class="h-4 w-40 bg-muted rounded animate-pulse" ></div>
        </div>
      </div>

      <!-- 标签 -->
      <div class="flex gap-2 mb-8">
        <div class="h-8 w-20 bg-muted rounded-full animate-pulse" ></div>
        <div class="h-8 w-16 bg-muted rounded-full animate-pulse" ></div>
        <div class="h-8 w-24 bg-muted rounded-full animate-pulse" ></div>
      </div>

      <!-- 操作栏 -->
      <div class="flex gap-3 pb-8 mb-8 border-b border-border">
        <div class="h-10 w-24 bg-muted rounded-lg animate-pulse" ></div>
        <div class="h-10 w-20 bg-muted rounded-lg animate-pulse" ></div>
      </div>

      <!-- 正文段落 -->
      <div class="space-y-4">
        <div class="h-4 bg-muted rounded w-full animate-pulse" ></div>
        <div class="h-4 bg-muted rounded w-full animate-pulse" ></div>
        <div class="h-4 bg-muted rounded w-[92%] animate-pulse" ></div>
        <div class="h-4 bg-muted rounded w-full animate-pulse" ></div>
        <div class="h-4 bg-muted rounded w-[80%] animate-pulse" ></div>
        <div class="h-4 bg-muted rounded w-full animate-pulse" ></div>
        <div class="h-4 bg-muted rounded w-[83%] animate-pulse" ></div>
      </div>
    </div>

    <!-- 评论区占位 -->
    <div class="bg-card rounded-xl shadow-sm border border-border p-8 mt-6">
      <div class="h-6 w-24 bg-muted rounded mb-6 animate-pulse" ></div>
      <div class="space-y-4">
        <div class="flex gap-3">
          <div class="w-10 h-10 rounded-full bg-muted animate-pulse flex-shrink-0" ></div>
          <div class="flex-1 space-y-2">
            <div class="h-4 w-20 bg-muted rounded animate-pulse" ></div>
            <div class="h-4 w-full bg-muted rounded animate-pulse" ></div>
          </div>
        </div>
        <div class="flex gap-3">
          <div class="w-10 h-10 rounded-full bg-muted animate-pulse flex-shrink-0" ></div>
          <div class="flex-1 space-y-2">
            <div class="h-4 w-16 bg-muted rounded animate-pulse" ></div>
            <div class="h-4 w-4/5 bg-muted rounded animate-pulse" ></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
// 文章详情页骨架，用于博客/问答详情加载态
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
