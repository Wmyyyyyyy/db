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
        class="clear-btn absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors duration-300"
        @click="clearKeyword"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>

    <!-- 搜索下拉面板 -->
    <transition name="dropdown">
      <div
        v-if="showDropdown && (suggestions.length > 0 || history.length > 0 || hotKeywords.length > 0)"
        class="search-dropdown"
      >
        <!-- 搜索建议 -->
        <div v-if="suggestions.length > 0" class="dropdown-section">
          <div class="section-title">搜索建议</div>
          <div
            v-for="(item, index) in suggestions"
            :key="'suggestion-' + index"
            :class="['dropdown-item', { active: selectedIndex === index }]"
            @click="selectSuggestion(item.text)"
            @mouseenter="selectedIndex = index"
          >
            <svg class="item-icon w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span class="item-text" v-html="highlightSuggestion(item.text, keyword)"></span>
            <span v-if="item.count > 0" class="item-count">{{ formatCount(item.count) }}</span>
          </div>
        </div>

        <!-- 搜索历史 -->
        <div v-if="history.length > 0 && !keyword" class="dropdown-section">
          <div class="section-title">
            <span>搜索历史</span>
            <button class="clear-history-btn" @click.stop="clearHistory">
              清除
            </button>
          </div>
          <div
            v-for="(item, index) in history"
            :key="'history-' + item.id"
            :class="['dropdown-item', { active: selectedIndex === suggestions.length + index }]"
            @mouseenter="selectedIndex = suggestions.length + index"
          >
            <svg class="item-icon w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span class="item-text" @click="selectHistory(item.keyword)">{{ item.keyword }}</span>
            <button class="delete-btn" @click.stop="deleteHistoryItem(item.id)">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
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
              :class="['hot-keyword-tag', { 'top-3': index < 3 }]"
              @click="selectHot(item.keyword)"
            >
              <span class="rank">{{ index + 1 }}</span>
              {{ item.keyword }}
            </span>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { commonApi } from '@/api/common'
import { isSuccess, getData } from '@/utils/response'
import { highlightSuggestion } from '@/utils/highlight'
import { debounce } from '@/utils/debounce'

const props = defineProps({
  placeholder: {
    type: String,
    default: '搜索文章、问题、用户...'
  },
  inputClass: {
    type: String,
    default: 'w-full px-4 py-2 pl-10 pr-10 border border-border rounded-lg focus:border-primary focus:ring-2 focus:ring-ring transition-all duration-300 text-base text-foreground placeholder:text-muted-foreground'
  },
  autoFocus: {
    type: Boolean,
    default: false
  }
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
    const response = await commonApi.searchSuggestions({ q: keyword.value })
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
    query: { q: keyword.value.trim() }
  })
  showDropdown.value = false
  emit('search', keyword.value.trim())
}

// 保存到历史
const saveToHistory = (searchKeyword) => {
  try {
    const stored = localStorage.getItem('search_history')
    let historyList = stored ? JSON.parse(stored) : []
    
    // 移除重复项
    historyList = historyList.filter(item => item.keyword !== searchKeyword)
    
    // 添加到开头
    historyList.unshift({
      id: Date.now(),
      keyword: searchKeyword,
      time: new Date().toISOString()
    })
    
    // 只保留最近50条
    historyList = historyList.slice(0, 50)
    
    localStorage.setItem('search_history', JSON.stringify(historyList))
  } catch (error) {
    console.error('保存搜索历史失败:', error)
  }
}

// 选择建议
const selectSuggestion = (text) => {
  keyword.value = text
  handleSearch()
}

// 选择历史
const selectHistory = (text) => {
  keyword.value = text
  handleSearch()
}

// 选择热门
const selectHot = (text) => {
  keyword.value = text
  handleSearch()
}

// 删除单条历史
const deleteHistoryItem = (id) => {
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
const formatCount = (count) => {
  if (count >= 10000) {
    return (count / 10000).toFixed(1) + 'w'
  } else if (count >= 1000) {
    return (count / 1000).toFixed(1) + 'k'
  }
  return count
}

// 暴露方法给父组件
defineExpose({
  focus: () => searchInput.value?.focus(),
  clear: clearKeyword
})

// 组件挂载时
onMounted(() => {
  if (props.autoFocus) {
    searchInput.value?.focus()
  }
})
</script>

<style scoped>
.search-box-wrapper {
  position: relative;
  width: 100%;
}

.search-input-container {
  position: relative;
}

.search-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  right: 0;
  background: var(--card);
  border-radius: var(--radius-lg);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
  border: 1px solid var(--border);
  max-height: 500px;
  overflow-y: auto;
  z-index: 1000;
}

.dropdown-section {
  padding: 12px 0;
  border-bottom: 1px solid var(--border);
}

.dropdown-section:last-child {
  border-bottom: none;
}

.section-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 16px 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--muted-foreground);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.clear-history-btn {
  font-size: 12px;
  color: var(--primary);
  font-weight: 500;
  text-transform: none;
  letter-spacing: normal;
  transition: opacity 0.3s;
}

.clear-history-btn:hover {
  opacity: 0.8;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.dropdown-item:hover,
.dropdown-item.active {
  background-color: var(--muted);
}

.item-icon {
  flex-shrink: 0;
  color: var(--muted-foreground);
}

.item-text {
  flex: 1;
  font-size: 14px;
  color: var(--foreground);
}

.item-count {
  font-size: 12px;
  color: var(--muted-foreground);
}

.delete-btn {
  flex-shrink: 0;
  padding: 4px;
  color: var(--muted-foreground);
  transition: color 0.3s;
}

.delete-btn:hover {
  color: var(--destructive);
}

.hot-keywords-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 0 16px;
}

.hot-keyword-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: var(--secondary);
  border-radius: 16px;
  font-size: 13px;
  color: var(--secondary-foreground);
  cursor: pointer;
  transition: all 0.3s ease-in-out;
}

.hot-keyword-tag:hover {
  background: var(--accent);
  transform: translateY(-1px);
}

.hot-keyword-tag.top-3 {
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  color: #92400e;
  font-weight: 500;
}

.hot-keyword-tag .rank {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  background: var(--card);
  border-radius: 50%;
  font-size: 11px;
  font-weight: 600;
}

.hot-keyword-tag.top-3 .rank {
  background: #fff7ed;
  color: #c2410c;
}

/* 高亮样式 */
:deep(.suggestion-highlight) {
  color: var(--primary);
  font-weight: 600;
}

/* 过渡动画 */
.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.3s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

/* 滚动条样式 */
.search-dropdown::-webkit-scrollbar {
  width: 6px;
}

.search-dropdown::-webkit-scrollbar-track {
  background: var(--muted);
  border-radius: 3px;
}

.search-dropdown::-webkit-scrollbar-thumb {
  background: var(--border);
  border-radius: 3px;
}

.search-dropdown::-webkit-scrollbar-thumb:hover {
  background: var(--muted-foreground);
}
</style>
