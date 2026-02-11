<template>
  <div class="search-bar" v-click-outside="closeSuggestions">
    <div class="search-input-wrapper">
      <el-input
        v-model="keyword"
        :placeholder="placeholder"
        @input="handleInput"
        @keyup.enter="handleSearch"
        @focus="showSuggestions = true"
        clearable
        class="search-input"
        :class="{ 'mobile-input': isMobile }"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>

      <el-button
        type="primary"
        @click="handleSearch"
        class="search-button"
        :class="{ 'mobile-button': isMobile }"
      >
        搜索
      </el-button>
    </div>

    <!-- 搜索建议 -->
    <div
      v-if="showSuggestions && (suggestions.length > 0 || hotKeywords.length > 0)"
      class="suggestions-dropdown"
      :class="{ 'mobile-dropdown': isMobile }"
      role="listbox"
      aria-label="搜索建议"
    >
      <!-- 搜索建议 -->
      <div v-if="suggestions.length > 0" class="suggestions-section">
        <div class="section-title">搜索建议</div>
        <div
          v-for="item in suggestions"
          :key="item.text"
          class="suggestion-item"
          :class="{ 'mobile-item': isMobile }"
          @click="selectSuggestion(item.text)"
          role="option"
          tabindex="0"
          @keydown.enter="selectSuggestion(item.text)"
          @keydown.space.prevent="selectSuggestion(item.text)"
        >
          <el-icon v-if="item.type === 'history'" class="icon"><Clock /></el-icon>
          <el-icon v-else class="icon hot"><TrendCharts /></el-icon>
          <span class="text">{{ item.text }}</span>
          <span v-if="item.count > 0" class="count">{{ item.count }}</span>
        </div>
      </div>

      <!-- 热门搜索 -->
      <div v-if="hotKeywords.length > 0 && !keyword" class="suggestions-section">
        <div class="section-title">热门搜索</div>
        <div
          v-for="(item, index) in hotKeywords"
          :key="item.keyword"
          class="suggestion-item hot-keyword"
          :class="{ 'mobile-item': isMobile, 'mobile-hot-item': isMobile }"
          @click="selectSuggestion(item.keyword)"
          role="button"
          tabindex="0"
          @keydown.enter="selectSuggestion(item.keyword)"
          @keydown.space.prevent="selectSuggestion(item.keyword)"
        >
          <span class="rank" :class="{ top: index < 3 }">{{ index + 1 }}</span>
          <span class="text">{{ item.keyword }}</span>
          <el-icon v-if="item.trend === 'up'" class="trend up"><CaretTop /></el-icon>
          <el-icon v-else-if="item.trend === 'down'" class="trend down"><CaretBottom /></el-icon>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { Search, Clock, TrendCharts, CaretTop, CaretBottom } from '@element-plus/icons-vue'
import { commonApi } from '@/api/common'
import { isSuccess, getData } from '@/utils/response'
import { useResponsive } from '@/composables/useResponsive'

const props = defineProps({
  placeholder: {
    type: String,
    default: '搜索博客、专栏、动态...',
  },
  autoFocus: {
    type: Boolean,
    default: false,
  },
})

const router = useRouter()
const keyword = ref('')
const suggestions = ref([])
const hotKeywords = ref([])
const showSuggestions = ref(false)
let inputTimer = null

// 响应式检测
const { isMobile } = useResponsive()

onMounted(() => {
  loadHotKeywords()
})

// 加载热门搜索词
const loadHotKeywords = async () => {
  try {
    const response = await commonApi.getHotKeywords()
    if (isSuccess(response)) {
      const data = getData(response)
      hotKeywords.value = data.items || []
    }
  } catch (error) {
    console.error('加载热门搜索词失败:', error)
  }
}

// 输入处理（防抖）
const handleInput = () => {
  clearTimeout(inputTimer)

  if (keyword.value.length < 2) {
    suggestions.value = []
    return
  }

  inputTimer = setTimeout(async () => {
    await loadSuggestions()
  }, 300)
}

// 加载搜索建议
const loadSuggestions = async () => {
  try {
    const response = await commonApi.getSearchSuggestions({ q: keyword.value })
    if (isSuccess(response)) {
      const data = getData(response)
      suggestions.value = data.suggestions || []
      showSuggestions.value = true
    }
  } catch (error) {
    console.error('加载搜索建议失败:', error)
  }
}

// 执行搜索
const handleSearch = () => {
  if (!keyword.value.trim()) {
    return
  }

  showSuggestions.value = false
  router.push({
    name: 'SearchResult',
    query: { q: keyword.value },
  })
}

// 选择建议
const selectSuggestion = text => {
  keyword.value = text
  handleSearch()
}

// 关闭建议
const closeSuggestions = () => {
  showSuggestions.value = false
}

// 点击外部关闭指令
const vClickOutside = {
  mounted(el, binding) {
    el.clickOutsideEvent = event => {
      if (!(el === event.target || el.contains(event.target))) {
        binding.value()
      }
    }
    document.addEventListener('click', el.clickOutsideEvent)
  },
  unmounted(el) {
    document.removeEventListener('click', el.clickOutsideEvent)
  },
}

onMounted(() => {
  loadHotKeywords()
})
</script>

<style scoped>
  .search-bar {
    position: relative;
    width: 100%;
  }

  .search-input-wrapper {
    display: flex;
    gap: 12px;
    align-items: center;
  }

  .search-input {
    flex: 1;
  }

  .search-input :deep(.el-input__wrapper) {
    border-radius: 24px;
    padding: 8px 20px;
    transition: all 0.3s ease;
  }

  .search-input :deep(.el-input__wrapper:hover) {
    box-shadow: 0 2px 12px rgba(90, 125, 110, 0.15);
  }

  .search-input :deep(.el-input__wrapper.is-focus) {
    box-shadow: 0 2px 12px rgba(90, 125, 110, 0.25);
  }

  .search-button {
    border-radius: 24px;
    padding: 0 32px;
    height: 40px;
  }

  .suggestions-dropdown {
    position: absolute;
    top: calc(100% + 8px);
    left: 0;
    right: 60px;
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color);
    border-radius: 12px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
    max-height: 400px;
    overflow-y: auto;
    z-index: 1000;
  }

  .suggestions-section {
    padding: 12px 0;
  }

  .suggestions-section + .suggestions-section {
    border-top: 1px solid var(--el-border-color-lighter);
  }

  .section-title {
    padding: 8px 20px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    font-weight: 500;
  }

  .suggestion-item {
    display: flex;
    align-items: center;
    padding: 10px 20px;
    cursor: pointer;
    transition: all 0.3s ease;
  }

  .suggestion-item:hover {
    background: var(--el-fill-color-light);
  }

  .suggestion-item .icon {
    margin-right: 12px;
    color: var(--el-text-color-secondary);
    font-size: 16px;
  }

  .suggestion-item .icon.hot {
    color: #f56c6c;
  }

  .suggestion-item .text {
    flex: 1;
    font-size: 14px;
    color: var(--el-text-color-primary);
  }

  .suggestion-item .count {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    margin-left: 8px;
  }

  .hot-keyword .rank {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    margin-right: 12px;
    font-size: 12px;
    font-weight: 600;
    color: var(--el-text-color-secondary);
    background: var(--el-fill-color);
    border-radius: 4px;
  }

  .hot-keyword .rank.top {
    background: linear-gradient(135deg, #f56c6c 0%, #ff8787 100%);
    color: white;
  }

  .hot-keyword .trend {
    margin-left: 8px;
    font-size: 14px;
  }

  .hot-keyword .trend.up {
    color: #f56c6c;
  }

  .hot-keyword .trend.down {
    color: #67c23a;
  }

  /* 响应式 */
  @media (max-width: 768px) {
    .search-input-wrapper {
      gap: 8px;
    }

    .search-input.mobile-input {
      flex: 1;
    }

    .search-input.mobile-input :deep(.el-input__wrapper) {
      padding: 12px 16px;
      border-radius: 20px;
    }

    .search-button.mobile-button {
      padding: 0 20px;
      height: 44px; /* 确保触摸目标最小44px */
      min-width: 44px;
      border-radius: 20px;
    }

    .suggestions-dropdown.mobile-dropdown {
      position: fixed;
      top: auto;
      left: 1rem;
      right: 1rem;
      bottom: 1rem;
      max-height: 70vh;
      border-radius: 12px;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
    }

    .suggestion-item.mobile-item {
      padding: 14px 20px;
      min-height: 3.5rem; /* 56px 确保触摸目标足够大 */
    }

    .suggestion-item.mobile-hot-item {
      padding: 12px 20px;
      min-height: 3rem;
    }

    .section-title {
      padding: 12px 20px 8px;
      font-size: 14px;
    }
  }

  /* 深色模式适配 */
  .dark .suggestions-dropdown {
    --el-bg-color: #1f1f1f;
    --el-border-color: #3f3f3f;
    --el-border-color-lighter: #333333;
    --el-text-color-primary: #e5e5e5;
    --el-text-color-secondary: #a3a3a3;
    --el-fill-color-light: #2a2a2a;
  }
</style>
