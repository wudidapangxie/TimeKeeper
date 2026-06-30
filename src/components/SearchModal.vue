<script setup lang="ts">
import { ref, watch, computed, onMounted, onUnmounted } from 'vue'
import { getRecordsByDate, getTagsByBoard, getSetting, setSetting } from '@/db/operations'
import type { Record, Tag } from '@/db/schema'
import { ElDatePicker } from 'element-plus'

// Props
interface Props {
  visible: boolean
}
defineProps<Props>()

// Emits
const emit = defineEmits<{
  close: []
}>()

// 搜索关键词
const searchKeyword = ref('')

// 搜索结果
const searchResults = ref<Record[]>([])

// 筛选条件
const boardFilter = ref<'all' | 'work' | 'life'>('all')
const timeFilter = ref<'all' | 'today' | 'week' | 'month' | 'custom'>('all')
const customDateRange = ref<[string, string] | null>(null)
const tagFilter = ref<string[]>([])

// 所有标签
const allTags = ref<Tag[]>([])

// 最近搜索
const recentSearches = ref<string[]>([])
const RECENT_SEARCHES_KEY = 'recent_searches'
const MAX_RECENT_SEARCHES = 5

// 防抖定时器
let debounceTimer: ReturnType<typeof setTimeout> | null = null

// 加载最近搜索
function loadRecentSearches() {
  try {
    const stored = getSetting(RECENT_SEARCHES_KEY, '')
    if (stored) {
      recentSearches.value = JSON.parse(stored)
    }
  } catch (e) {
    console.error('[SearchModal] 加载最近搜索失败:', e)
  }
}

// 保存最近搜索
function saveRecentSearch(keyword: string) {
  if (!keyword.trim()) return
  
  // 移除已存在的相同关键词
  const filtered = recentSearches.value.filter(k => k !== keyword)
  // 添加到最前面
  filtered.unshift(keyword)
  // 只保留最近5条
  recentSearches.value = filtered.slice(0, MAX_RECENT_SEARCHES)
  
  // 保存到数据库
  setSetting(RECENT_SEARCHES_KEY, JSON.stringify(recentSearches.value))
}

// 加载所有标签
function loadAllTags() {
  const workTags = getTagsByBoard('work')
  const lifeTags = getTagsByBoard('life')
  allTags.value = [...workTags, ...lifeTags]
}

// 执行搜索
function performSearch() {
  const keyword = searchKeyword.value.trim()
  
  // 保存到最近搜索
  if (keyword) {
    saveRecentSearch(keyword)
  }
  
  // 获取所有记录
  let records: Record[] = []
  if (boardFilter.value === 'all') {
    records = [...getRecordsByDate('work'), ...getRecordsByDate('life')]
  } else {
    records = getRecordsByDate(boardFilter.value)
  }
  
  // 按关键词过滤
  if (keyword) {
    const lowerKeyword = keyword.toLowerCase()
    records = records.filter(record => {
      // 匹配 content_raw
      if (record.content_raw.toLowerCase().includes(lowerKeyword)) return true
      // 匹配 tags
      if (record.tags && record.tags.some((tag: string) => tag.toLowerCase().includes(lowerKeyword))) return true
      // 匹配 event_time
      if (record.event_time && record.event_time.includes(keyword)) return true
      return false
    })
  }
  
  // 按时间筛选
  if (timeFilter.value !== 'all') {
    const now = new Date()
    const today = now.toISOString().split('T')[0]
    
    if (timeFilter.value === 'today') {
      records = records.filter(r => r.created_at.startsWith(today))
    } else if (timeFilter.value === 'week') {
      const weekStart = new Date(now)
      weekStart.setDate(now.getDate() - now.getDay() + 1)
      const weekStartStr = weekStart.toISOString().split('T')[0]
      records = records.filter(r => {
        const date = r.created_at.split('T')[0]
        return date >= weekStartStr && date <= today
      })
    } else if (timeFilter.value === 'month') {
      const monthStart = today.substring(0, 7) + '-01'
      records = records.filter(r => {
        const date = r.created_at.split('T')[0]
        return date >= monthStart && date <= today
      })
    } else if (timeFilter.value === 'custom' && customDateRange.value) {
      const [startDate, endDate] = customDateRange.value
      records = records.filter(r => {
        const date = r.created_at.split('T')[0]
        return date >= startDate && date <= endDate
      })
    }
  }
  
  // 按标签筛选
  if (tagFilter.value.length > 0) {
    records = records.filter(record => {
      if (!record.tags || record.tags.length === 0) return false
      return tagFilter.value.some(filterTag => record.tags.includes(filterTag))
    })
  }
  
  // 按时间倒序排列
  records.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  
  searchResults.value = records
}

// 防抖搜索
function debounceSearch() {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
  }
  debounceTimer = setTimeout(() => {
    performSearch()
  }, 300)
}

// 监听搜索关键词变化
watch(searchKeyword, () => {
  debounceSearch()
})

// 监听筛选条件变化
watch([boardFilter, timeFilter, customDateRange, tagFilter], () => {
  performSearch()
}, { deep: true })

// 点击最近搜索
function clickRecentSearch(keyword: string) {
  searchKeyword.value = keyword
  performSearch()
}

// 切换标签筛选
function toggleTagFilter(tagName: string) {
  const index = tagFilter.value.indexOf(tagName)
  if (index > -1) {
    tagFilter.value.splice(index, 1)
  } else {
    tagFilter.value.push(tagName)
  }
}

// 高亮关键词
function highlightText(text: string): string {
  if (!searchKeyword.value.trim()) return text
  const keyword = searchKeyword.value.trim()
  const regex = new RegExp(`(${keyword})`, 'gi')
  return text.replace(regex, '<mark>$1</mark>')
}

// 格式化时间
function formatTime(isoString: string): string {
  const date = new Date(isoString)
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
}

// 关闭弹窗
function closeModal() {
  searchKeyword.value = ''
  searchResults.value = []
  boardFilter.value = 'all'
  timeFilter.value = 'all'
  customDateRange.value = null
  tagFilter.value = []
  emit('close')
}

// ESC 键关闭
function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    closeModal()
  }
}

// 计算属性：是否显示空状态
const showEmptyState = computed(() => {
  if (!searchKeyword.value.trim()) {
    return false // 有默认提示文字
  }
  return searchResults.value.length === 0
})

// 计算属性：空状态文字
const emptyStateText = computed(() => {
  if (!searchKeyword.value.trim()) {
    return '输入关键词开始搜索'
  }
  return '没有找到相关记录'
})

onMounted(() => {
  loadRecentSearches()
  loadAllTags()
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
  if (debounceTimer) {
    clearTimeout(debounceTimer)
  }
})
</script>

<template>
  <Teleport to="body">
    <Transition name="slide-down">
      <div v-if="visible" class="search-overlay" @click.self="closeModal">
        <div class="search-modal">
          <!-- 搜索头部 -->
          <div class="search-header">
            <div class="search-input-wrapper">
              <span class="search-icon">🔍</span>
              <input
                v-model="searchKeyword"
                type="text"
                class="search-input"
                placeholder="搜索..."
                autofocus
              />
            </div>
            <button class="cancel-btn" @click="closeModal">取消</button>
          </div>

          <!-- 最近搜索 -->
          <div v-if="recentSearches.length > 0 && !searchKeyword" class="recent-searches">
            <div class="section-title">最近搜索：</div>
            <div class="recent-tags">
              <span
                v-for="keyword in recentSearches"
                :key="keyword"
                class="recent-tag"
                @click="clickRecentSearch(keyword)"
              >
                {{ keyword }}
              </span>
            </div>
          </div>

          <!-- 筛选条件 -->
          <div class="filter-section">
            <!-- 板块筛选 -->
            <div class="filter-row">
              <span class="filter-label">板块</span>
              <div class="filter-buttons">
                <button
                  :class="['filter-btn', { active: boardFilter === 'all' }]"
                  @click="boardFilter = 'all'"
                >全部</button>
                <button
                  :class="['filter-btn', 'work-btn', { active: boardFilter === 'work' }]"
                  @click="boardFilter = 'work'"
                >工作</button>
                <button
                  :class="['filter-btn', 'life-btn', { active: boardFilter === 'life' }]"
                  @click="boardFilter = 'life'"
                >生活</button>
              </div>
            </div>

            <!-- 时间筛选 -->
            <div class="filter-row">
              <span class="filter-label">时间</span>
              <div class="filter-buttons">
                <button
                  :class="['filter-btn', { active: timeFilter === 'all' }]"
                  @click="timeFilter = 'all'"
                >全部</button>
                <button
                  :class="['filter-btn', { active: timeFilter === 'today' }]"
                  @click="timeFilter = 'today'"
                >今天</button>
                <button
                  :class="['filter-btn', { active: timeFilter === 'week' }]"
                  @click="timeFilter = 'week'"
                >本周</button>
                <button
                  :class="['filter-btn', { active: timeFilter === 'month' }]"
                  @click="timeFilter = 'month'"
                >本月</button>
              </div>
            </div>

            <!-- 自定义日期范围 -->
            <div v-if="timeFilter === 'custom'" class="filter-row custom-date">
              <ElDatePicker
                v-model="customDateRange![0]"
                type="date"
                placeholder="开始日期"
                class="date-picker"
              />
              <span class="date-separator">至</span>
              <ElDatePicker
                v-model="customDateRange![1]"
                type="date"
                placeholder="结束日期"
                class="date-picker"
              />
            </div>
            <div v-else class="filter-row">
              <button
                class="filter-btn custom-date-btn"
                @click="timeFilter = 'custom'"
              >
                自定义日期范围
              </button>
            </div>

            <!-- 标签筛选 -->
            <div class="filter-row">
              <span class="filter-label">标签</span>
              <div class="tag-filter-list">
                <button
                  v-for="tag in allTags"
                  :key="tag.id"
                  :class="['tag-filter-btn', { active: tagFilter.includes(tag.name) }]"
                  @click="toggleTagFilter(tag.name)"
                >
                  {{ tag.name }}
                </button>
              </div>
            </div>
          </div>

          <!-- 搜索结果 -->
          <div class="search-results">
            <div v-if="showEmptyState" class="empty-state">
              {{ emptyStateText }}
            </div>
            <template v-else>
              <div class="results-title">搜索结果：{{ searchResults.length }} 条</div>
              <div
                v-for="record in searchResults"
                :key="record.id"
                class="result-item"
              >
                <div class="result-header">
                  <span :class="['board-tag', record.board]">
                    {{ record.board === 'work' ? '工作' : '生活' }}
                  </span>
                  <span class="result-time">{{ formatTime(record.created_at) }}</span>
                </div>
                <div class="result-content" v-html="highlightText(record.content_raw)"></div>
                <div v-if="record.tags && record.tags.length > 0" class="result-tags">
                  <span v-for="tag in record.tags" :key="tag" class="result-tag">
                    {{ tag }}
                  </span>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* 遮罩层 */
.search-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.4);
  z-index: 1000;
  display: flex;
  flex-direction: column;
}

/* 弹窗 */
.search-modal {
  background: var(--card-bg, #ffffff);
  color: var(--text-primary, #303133);
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 0 0 16px 16px;
}

/* 搜索头部 */
.search-header {
  display: flex;
  align-items: center;
  padding: var(--spacing-page);
  background: linear-gradient(135deg, #1890ff 0%, #096dd9 100%);
  gap: var(--spacing-medium);
}

.search-input-wrapper {
  flex: 1;
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.2);
  border-radius: var(--radius-card);
  padding: 0 var(--spacing-medium);
  height: 48px;
}

.search-icon {
  margin-right: var(--spacing-small);
  font-size: 18px;
}

.search-input {
  flex: 1;
  border: none;
  background: transparent;
  color: #fff;
  font-size: var(--font-size-card-title);
  outline: none;
  height: 100%;
}

.search-input::placeholder {
  color: rgba(255, 255, 255, 0.7);
}

.cancel-btn {
  padding: 8px 16px;
  border: none;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  border-radius: var(--radius-button);
  font-size: var(--font-size-body);
  cursor: pointer;
  transition: background 0.2s ease;
}

.cancel-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

/* 最近搜索 */
.recent-searches {
  padding: var(--spacing-card-padding);
  border-bottom: 1px solid var(--border-color, #ebeef5);
}

.section-title {
  font-size: var(--font-size-hint);
  color: var(--text-secondary, #909399);
  margin-bottom: var(--spacing-small);
}

.recent-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.recent-tag {
  height: 28px;
  padding: 0 14px;
  background: var(--tag-bg, #f5f5f5);
  border: 1px solid var(--tag-border, #d9d9d9);
  border-radius: var(--radius-tag);
  font-size: var(--font-size-tag);
  font-weight: var(--font-weight-tag);
  color: var(--text-primary, #303133);
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
}

.recent-tag:hover {
  background: var(--tag-active-bg, #1890ff);
  border-color: var(--tag-active-border, #1890ff);
  color: var(--tag-active-text, #fff);
}

/* 筛选区域 */
.filter-section {
  padding: var(--spacing-card-padding);
  border-bottom: 1px solid var(--border-color, #ebeef5);
  max-height: 220px;
  overflow-y: auto;
}

.filter-row {
  display: flex;
  align-items: center;
  margin-bottom: var(--spacing-small);
  flex-wrap: wrap;
  gap: var(--spacing-small);
}

.filter-row:last-child {
  margin-bottom: 0;
}

.filter-label {
  font-size: var(--font-size-hint);
  color: var(--text-hint);
  min-width: 40px;
}

.filter-buttons {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.filter-btn {
  height: 28px;
  padding: 0 14px;
  border: 1px solid var(--tag-border, #d9d9d9);
  background: var(--tag-bg, #f5f5f5);
  border-radius: var(--radius-tag);
  font-size: var(--font-size-tag);
  font-weight: var(--font-weight-tag);
  color: var(--text-secondary, #595959);
  cursor: pointer;
  transition: all 0.2s ease;
}

.filter-btn:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
}

.filter-btn.active {
  background: var(--primary-color);
  border-color: var(--primary-color);
  color: #fff;
}

.filter-btn.work-btn.active {
  background: #1890ff;
  border-color: #1890ff;
}

.filter-btn.life-btn.active {
  background: #ff8c42;
  border-color: #ff8c42;
}

.custom-date-btn {
  font-size: var(--font-size-tag);
  padding: 0 12px;
}

.custom-date {
  gap: var(--spacing-small);
}

.date-picker {
  width: 140px;
}

.date-separator {
  color: var(--text-hint);
  font-size: var(--font-size-hint);
}

/* 标签筛选 */
.tag-filter-list {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  flex: 1;
}

.tag-filter-btn {
  height: 28px;
  padding: 0 14px;
  border: 1px solid var(--tag-border, #d9d9d9);
  background: var(--tag-bg, #f5f5f5);
  border-radius: var(--radius-tag);
  font-size: var(--font-size-tag);
  font-weight: var(--font-weight-tag);
  color: var(--text-secondary, #595959);
  cursor: pointer;
  transition: all 0.2s ease;
}

.tag-filter-btn:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
}

.tag-filter-btn.active {
  background: var(--primary-color);
  border-color: var(--primary-color);
  color: #fff;
}

/* 搜索结果 */
.search-results {
  flex: 1;
  overflow-y: auto;
  padding: var(--spacing-card-padding);
}

.empty-state {
  text-align: center;
  padding: 40px 0;
  color: var(--text-secondary, #909399);
  font-size: var(--font-size-body);
}

.results-title {
  font-size: var(--font-size-hint);
  color: var(--text-hint);
  margin-bottom: var(--spacing-medium);
}

.result-item {
  padding: var(--spacing-card-padding);
  background: var(--card-bg, #fff);
  border-radius: var(--radius-card);
  margin-bottom: var(--spacing-card-gap);
  box-shadow: var(--shadow-card);
}

.result-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-small);
  margin-bottom: 6px;
}

.board-tag {
  padding: 2px 10px;
  border-radius: var(--radius-tag);
  font-size: var(--font-size-hint);
  font-weight: var(--font-weight-tag);
}

.board-tag.work {
  background: #e6f7ff;
  color: #1890ff;
}

.board-tag.life {
  background: #fff7e6;
  color: #ff8c42;
}

[data-theme="dark"] .board-tag.work {
  background: rgba(24, 144, 255, 0.2);
  color: #4a9eff;
}

[data-theme="dark"] .board-tag.life {
  background: rgba(255, 140, 66, 0.2);
  color: #ffaa5c;
}

.result-time {
  font-size: var(--font-size-hint);
  color: var(--text-hint);
}

.result-content {
  font-size: var(--font-size-body);
  color: var(--text-primary, #303133);
  line-height: 1.5;
  margin-bottom: var(--spacing-small);
}

.result-content :deep(mark) {
  background: #fff3bf;
  color: #d48806;
  padding: 0 4px;
  border-radius: 2px;
}

[data-theme="dark"] .result-content :deep(mark) {
  background: rgba(255, 215, 0, 0.3);
  color: #ffd700;
}

.result-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.result-tag {
  padding: 2px 10px;
  background: var(--tag-bg, #f5f5f5);
  border: 1px solid var(--tag-border, #d9d9d9);
  border-radius: var(--radius-tag);
  font-size: var(--font-size-hint);
  color: var(--text-secondary, #595959);
}

/* 动画 */
.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.3s ease;
}

.slide-down-enter-from,
.slide-down-leave-to {
  transform: translateY(-100%);
  opacity: 0;
}
</style>
