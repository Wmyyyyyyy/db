<template>
  <div class="search-box-wrapper" v-click-outside="closeDropdown">
    <!-- 搜索输入框 -->
    <div class="search-input-container relative">
      <input
        ref="searchInput"
        v-model="keyword"
        type="text"
        :placeholder="placeholder"
        :class="inputClass"
        @input="handleInput"
        @focus="handleFocus"
        @keyup.enter="handleSearch"
        @keydown.down.prevent="navigateDown"
        @keydown.up.prevent="navigateUp"
      />
      <svg
        class="search-icon absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
        />
      </svg>

      <!-- 清除按钮 -->
      <button
        v-if="keyword"
        class="clear-btn absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors duration-300 touch-target p-2 touch-feedback"
        @click="clearKeyword"
        aria-label="清除搜索内容"
      >
        <svg class="w-5 h-5"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </div>

    <!-- 搜索下拉面板 -->
    <transition
      name="dropdown"
      enter-active-class="transition-all duration-300 ease-out-expo"
      enter-from-class="opacity-0 translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition-all duration-200 ease-in-expo"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 translate-y-2"
    >
      <div
        v-if="
          showDropdown && (suggestions.length > 0 || history.length > 0 || hotKeywords.length > 0)
        "
        class="search-dropdown"
        role="listbox"
        aria-label="搜索建议"
      >
        <!-- 搜索建议 -->
        <div v-if="suggestions.length > 0" class="dropdown-section">
          <div class="section-title flex items-center justify-between">
            <span>搜索建议</span>
            <span class="text-xs text-muted-foreground font-normal">
              {{ suggestions.length }} 条结果
            </span>
          </div>
          <div
            v-for="(item, index) in suggestions"
            :key="'suggestion-' + index"
            :class="['dropdown-item', { active: selectedIndex === index, 'mobile-item': isMobile }]"
            @click="selectSuggestion(item.text)"
            @mouseenter="selectedIndex = index"
            role="option"
            :aria-selected="selectedIndex === index"
          >
            <svg
              class="item-icon w-4 h-4 text-muted-foreground flex-shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <span class="item-text flex-1 truncate">
              <template
                v-for="(segment, segmentIndex) in getHighlightSegments(item.text, keyword)"
                :key="`${item.text}-${segmentIndex}`"
              >
                <mark v-if="segment.highlight">{{ segment.text }}</mark>
                <span v-else>{{ segment.text }}</span>
              </template>
            </span>
            <span v-if="item.count > 0" class="item-count">{{ formatCount(item.count) }}</span>
          </div>
        </div>

        <!-- 搜索历史 -->
        <div v-if="history.length > 0 && !keyword" class="dropdown-section">
          <div class="section-title flex items-center justify-between">
            <span>搜索历史</span>
            <button
              class="clear-history-btn touch-target px-3 py-2 text-sm touch-feedback"
              @click.stop="clearHistory"
              aria-label="清除搜索历史"
            >
              清除
            </button>
          </div>
          <div
            v-for="(item, index) in history"
            :key="'history-' + item.id"
            :class="[
              'dropdown-item',
              { active: selectedIndex === suggestions.length + index, 'mobile-item': isMobile },
            ]"
            @mouseenter="selectedIndex = suggestions.length + index"
            role="option"
            :aria-selected="selectedIndex === suggestions.length + index"
          >
            <svg
              class="item-icon w-4 h-4 text-muted-foreground flex-shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span class="item-text flex-1 truncate" @click="selectHistory(item.keyword)">
              {{ item.keyword }}
            </span>
            <button
              class="delete-btn touch-target p-2 touch-feedback"
              @click.stop="deleteHistoryItem(item.id)"
              aria-label="删除此历史记录"
            >
              <svg class="w-4 h-4"
fill="none"
stroke="currentColor"
viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>

        <!-- 热门搜索 -->
        <div v-if="hotKeywords.length > 0 && !keyword" class="dropdown-section">
          <div class="section-title">热门搜索</div>
          <div class="hot-keywords-grid">
            <span
              v-for="(item, index) in hotKeywords"
              :key="'hot-' + item.keyword"
              :class="['hot-keyword-tag', { 'top-3': index < 3, 'mobile-tag': isMobile }]"
              @click="selectHot(item.keyword)"
              role="button"
              tabindex="0"
              @keydown.enter="selectHot(item.keyword)"
              @keydown.space.prevent="selectHot(item.keyword)"
            >
              <span class="rank">{{ index + 1 }}</span>
              <span class="truncate">{{ item.keyword }}</span>
            </span>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { commonApi } from '@/api/common'
import { isSuccess, getData } from '@/utils/response'
import { debounce } from '@/utils/debounce'
import { useResponsive } from '@/composables/useResponsive'

const props = defineProps({
  placeholder: {
    type: String,
    default: '搜索文章、问题、用户...',
  },
  inputClass: {
    type: String,
    default:
        'w-full px-4 py-2 pl-10 pr-10 border border-border rounded-lg focus:border-primary focus:ring-2 focus:ring-ring transition-all duration-300 text-base text-foreground placeholder:text-muted-foreground',
  },
  autoFocus: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['search'])

const router = useRouter()
const searchInput = ref(null)
const keyword = ref('')
const showDropdown = ref(false)
const suggestions = ref([])
const history = ref([])
const hotKeywords = ref([])
const selectedIndex = ref(-1)

// 响应式检测
const { isMobile } = useResponsive()

onMounted(() => {
  if (props.autoFocus) {
    searchInput.value?.focus()
  }
})

// 防抖处理输入
const handleInput = debounce(async () => {
  if (keyword.value.length >= 2) {
    await loadSuggestions()
  } else {
    suggestions.value = []
  }
}, 300)

// 加载搜索建议
const loadSuggestions = async () => {
  try {
    const response = await commonApi.getSearchSuggestions({ q: keyword.value })
    if (isSuccess(response)) {
      const data = getData(response)
      suggestions.value = data.suggestions || []
      showDropdown.value = true
    }
  } catch (error) {
    console.error('加载搜索建议失败:', error)
  }
}

// 聚焦时显示历史和热门
const handleFocus = () => {
  showDropdown.value = true
  if (!keyword.value) {
    loadHistory()
    loadHotKeywords()
  }
}

// 加载搜索历史（从localStorage）
const loadHistory = () => {
  try {
    const stored = localStorage.getItem('search_history')
    if (stored) {
      history.value = JSON.parse(stored).slice(0, 5)
    }
  } catch (error) {
    console.error('加载搜索历史失败:', error)
    history.value = []
  }
}

// 加载热门搜索
const loadHotKeywords = async () => {
  try {
    const response = await commonApi.getHotKeywords()
    if (isSuccess(response)) {
      const data = getData(response)
      hotKeywords.value = (data.items || []).slice(0, 10)
    }
  } catch (error) {
    console.error('加载热门搜索失败:', error)
  }
}

// 执行搜索
const handleSearch = () => {
  if (!keyword.value.trim()) {
    ElMessage.warning('请输入搜索关键词')
    return
  }

  saveToHistory(keyword.value.trim())
  router.push({
    path: '/search',
    query: { q: keyword.value.trim() },
  })
  showDropdown.value = false
  emit('search', keyword.value.trim())
}

// 保存到历史
const saveToHistory = searchKeyword => {
  try {
    const stored = localStorage.getItem('search_history')
    let historyList = stored ? JSON.parse(stored) : []

    // 移除重复项
    historyList = historyList.filter(item => item.keyword !== searchKeyword)

    // 添加到开头
    historyList.unshift({
      id: Date.now(),
      keyword: searchKeyword,
      time: new Date().toISOString(),
    })

    // 只保留最近50条
    historyList = historyList.slice(0, 50)

    localStorage.setItem('search_history', JSON.stringify(historyList))
  } catch (error) {
    console.error('保存搜索历史失败:', error)
  }
}

// 选择建议
const selectSuggestion = text => {
  keyword.value = text
  handleSearch()
}

// 选择历史
const selectHistory = text => {
  keyword.value = text
  handleSearch()
}

// 选择热门
const selectHot = text => {
  keyword.value = text
  handleSearch()
}

// 删除单条历史
const deleteHistoryItem = id => {
  try {
    const stored = localStorage.getItem('search_history')
    if (stored) {
      let historyList = JSON.parse(stored)
      historyList = historyList.filter(item => item.id !== id)
      localStorage.setItem('search_history', JSON.stringify(historyList))
      loadHistory()
    }
  } catch (error) {
    console.error('删除搜索历史失败:', error)
  }
}

// 清除所有历史
const clearHistory = () => {
  try {
    localStorage.removeItem('search_history')
    history.value = []
    ElMessage.success('已清除搜索历史')
  } catch (error) {
    console.error('清除搜索历史失败:', error)
  }
}

// 清除关键词
const clearKeyword = () => {
  keyword.value = ''
  searchInput.value?.focus()
}

// 关闭下拉
const closeDropdown = () => {
  showDropdown.value = false
  selectedIndex.value = -1
}

// 键盘导航 - 向下
const navigateDown = () => {
  const totalItems = suggestions.value.length + history.value.length
  if (selectedIndex.value < totalItems - 1) {
    selectedIndex.value++
  }
}

// 键盘导航 - 向上
const navigateUp = () => {
  if (selectedIndex.value > 0) {
    selectedIndex.value--
  }
}

// 格式化数量
const formatCount = count => {
  if (count >= 10000) {
    return (count / 10000).toFixed(1) + 'w'
  } else if (count >= 1000) {
    return (count / 1000).toFixed(1) + 'k'
  }
  return count
}

const getHighlightSegments = (text, query) => {
  const safeText = String(text || '')
  const safeQuery = String(query || '').trim()
  if (!safeQuery) {
    return [{ text: safeText, highlight: false }]
  }

  const lowerText = safeText.toLowerCase()
  const lowerQuery = safeQuery.toLowerCase()
  const segments = []
  let cursor = 0

  while (cursor < safeText.length) {
    const start = lowerText.indexOf(lowerQuery, cursor)
    if (start === -1) {
      segments.push({
        text: safeText.slice(cursor),
        highlight: false,
      })
      break
    }

    if (start > cursor) {
      segments.push({
        text: safeText.slice(cursor, start),
        highlight: false,
      })
    }

    const end = start + safeQuery.length
    segments.push({
      text: safeText.slice(start, end),
      highlight: true,
    })
    cursor = end
  }

  return segments
}

// 暴露方法给父组件
defineExpose({
  focus: () => searchInput.value?.focus(),
  clear: clearKeyword,
})
</script>

<style scoped src="./SearchBox.css"></style>
