<template>
  <div class="interaction-demo p-8 max-w-4xl mx-auto">
    <h1 class="text-3xl font-bold mb-8">InteractionButton Demo</h1>

    <div class="space-y-8">
      <!-- 1. 点赞按钮演示 -->
      <section class="p-6 border rounded-lg bg-white shadow-sm">
        <h2 class="text-xl font-semibold mb-4">1. 点赞按钮 (Like)</h2>
        <div class="flex flex-wrap gap-8 items-center">
          <!-- 默认状态 -->
          <div class="flex flex-col items-center gap-2">
            <span class="text-sm text-gray-500">默认状态</span>
            <InteractionButton 
              type="like" 
              :is-active="likeState.active" 
              :count="likeState.count"
              @click="toggleLike"
            />
          </div>

          <!-- 显示文字 -->
          <div class="flex flex-col items-center gap-2">
            <span class="text-sm text-gray-500">显示文字</span>
            <InteractionButton 
              type="like" 
              :is-active="likeState.active" 
              show-text
              @click="toggleLike"
            />
          </div>

          <!-- 自定义大小 -->
          <div class="flex flex-col items-center gap-2">
            <span class="text-sm text-gray-500">大图标 (24px)</span>
            <InteractionButton 
              type="like" 
              :is-active="likeState.active" 
              :icon-size="24"
              @click="toggleLike"
            />
          </div>

           <!-- 禁用状态 -->
           <div class="flex flex-col items-center gap-2">
            <span class="text-sm text-gray-500">禁用状态</span>
            <InteractionButton 
              type="like" 
              disabled
            />
          </div>
        </div>
      </section>

      <!-- 2. 收藏按钮演示 -->
      <section class="p-6 border rounded-lg bg-white shadow-sm">
        <h2 class="text-xl font-semibold mb-4">2. 收藏按钮 (Collect)</h2>
        <div class="flex flex-wrap gap-8 items-center">
          <div class="flex flex-col items-center gap-2">
            <span class="text-sm text-gray-500">默认状态</span>
            <InteractionButton 
              type="collect" 
              :is-active="collectState.active" 
              :count="collectState.count"
              @click="toggleCollect"
            />
          </div>

          <div class="flex flex-col items-center gap-2">
            <span class="text-sm text-gray-500">显示文字</span>
            <InteractionButton 
              type="collect" 
              :is-active="collectState.active" 
              show-text
              @click="toggleCollect"
            />
          </div>
        </div>
      </section>

      <!-- 3. 其他类型演示 -->
      <section class="p-6 border rounded-lg bg-white shadow-sm">
        <h2 class="text-xl font-semibold mb-4">3. 其他类型</h2>
        <div class="flex flex-wrap gap-8 items-center">
          <!-- 评论 -->
          <div class="flex flex-col items-center gap-2">
            <span class="text-sm text-gray-500">评论</span>
            <InteractionButton type="comment" :count="5" />
          </div>

          <!-- 分享 -->
          <div class="flex flex-col items-center gap-2">
            <span class="text-sm text-gray-500">分享</span>
            <InteractionButton type="share" />
          </div>

          <!-- 浏览 -->
          <div class="flex flex-col items-center gap-2">
            <span class="text-sm text-gray-500">浏览</span>
            <InteractionButton type="view" :count="100" disabled />
          </div>
          
          <!-- 删除 -->
          <div class="flex flex-col items-center gap-2">
            <span class="text-sm text-gray-500">删除</span>
            <InteractionButton type="delete" />
          </div>

          <!-- 举报 -->
          <div class="flex flex-col items-center gap-2">
            <span class="text-sm text-gray-500">举报</span>
            <InteractionButton type="report" />
          </div>

          <!-- 订阅 -->
          <div class="flex flex-col items-center gap-2">
            <span class="text-sm text-gray-500">订阅</span>
            <InteractionButton 
              type="subscribe" 
              :is-active="subscribeState.active"
              :count="subscribeState.count"
              @click="toggleSubscribe"
            />
          </div>
        </div>
      </section>

      <!-- 4. 模拟网络请求 -->
      <section class="p-6 border rounded-lg bg-white shadow-sm">
        <h2 class="text-xl font-semibold mb-4">4. 模拟网络请求 (Loading)</h2>
        <div class="flex flex-wrap gap-8 items-center">
          <div class="flex flex-col items-center gap-2">
            <span class="text-sm text-gray-500">点击触发请求</span>
            <InteractionButton 
              type="like" 
              :is-active="asyncState.active" 
              :loading="asyncState.loading"
              :count="asyncState.count"
              @click="handleAsyncLike"
            />
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import InteractionButton from '@/components/common/InteractionButton.vue'

// 点赞状态
const likeState = reactive({
  active: false,
  count: 120,
})

const toggleLike = () => {
  likeState.active = !likeState.active
  likeState.count += likeState.active ? 1 : -1
}

// 收藏状态
const collectState = reactive({
  active: false,
  count: 45,
})

const toggleCollect = () => {
  collectState.active = !collectState.active
  collectState.count += collectState.active ? 1 : -1
}

// 订阅状态
const subscribeState = reactive({
  active: false,
  count: 88,
})

const toggleSubscribe = () => {
  subscribeState.active = !subscribeState.active
  subscribeState.count += subscribeState.active ? 1 : -1
}

// 异步状态
const asyncState = reactive({
  active: false,
  count: 0,
  loading: false,
})

const handleAsyncLike = () => {
  asyncState.loading = true
  // 模拟 API 请求
  setTimeout(() => {
    asyncState.active = !asyncState.active
    asyncState.count += asyncState.active ? 1 : -1
    asyncState.loading = false
  }, 1000)
}
</script>
