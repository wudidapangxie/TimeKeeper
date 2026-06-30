<script setup lang="ts">
import { ref, computed } from 'vue'
import type { Record as RecordType } from '@/db/schema'
import RecordItem from './RecordItem.vue'
import YesterdaySummary from './YesterdaySummary.vue'
import { getTodayString, getYesterdayString } from '@/utils/date'

const props = defineProps<{
  records: RecordType[]
  editingId?: number | null
  editingContent?: string
  board: 'work' | 'life'
}>()

const emit = defineEmits<{
  update: [id: number, content: string, tags: string[]]
  delete: [id: number]
  tagSelect: [id: number, tags: string[]]
  toggleCompleted: [id: number]
  'update:editingId': [id: number | null]
  'update:editingContent': [content: string]
}>()

// 视图模式：'time' | 'category'
const viewMode = ref<'time' | 'category'>('time')

// 分类展开状态
const expandedCategories = ref<Record<string, boolean>>({})

// 是否显示历史记录
const showHistory = ref(false)

// 昨天记录展开状态
const yesterdayExpanded = ref(false)

// 最大显示记录数
const MAX_RECORDS = 2

// 今天的记录
const todayRecords = computed(() => {
  const today = getTodayString()
  return props.records.filter(r => {
    const recordDate = new Date(r.created_at).toISOString().split('T')[0]
    return recordDate === today
  }).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
})

// 昨天的记录
const yesterdayRecords = computed(() => {
  const yesterday = getYesterdayString()
  return props.records.filter(r => {
    const recordDate = new Date(r.created_at).toISOString().split('T')[0]
    return recordDate === yesterday
  }).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
})

// 历史记录（非今天的记录）
const historyRecords = computed(() => {
  const today = getTodayString()
  return props.records.filter(r => {
    const recordDate = new Date(r.created_at).toISOString().split('T')[0]
    return recordDate !== today
  }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
})

// 当前显示的记录
const displayRecords = computed(() => {
  if (showHistory.value) {
    return props.records.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }
  return todayRecords.value
})

// 切换分类展开状态
function toggleCategory(category: string) {
  expandedCategories.value[category] = !expandedCategories.value[category]
}

// 获取分类显示的记录
function getDisplayRecords(records: RecordType[], category: string): RecordType[] {
  if (expandedCategories.value[category]) {
    return records
  }
  return records.slice(0, MAX_RECORDS)
}

// 获取分类剩余记录数
function getRemainingCount(records: RecordType[]): number {
  return Math.max(0, records.length - MAX_RECORDS)
}

// 判断分类是否需要折叠
function needCollapse(records: RecordType[]): boolean {
  return records.length > MAX_RECORDS
}

// 当前正在编辑的记录 ID（使用 v-model）
const editingId = computed({
  get: () => props.editingId ?? null,
  set: (val) => emit('update:editingId', val)
})

// 按类型分组的记录
const groupedRecords = computed(() => {
  const targetRecords = showHistory.value ? props.records : todayRecords.value
  const groups: { [key: string]: RecordType[] } = {}
  
  targetRecords.forEach(record => {
    const category = record.category || '其他'
    if (!groups[category]) {
      groups[category] = []
    }
    groups[category].push(record)
  })
  
  // 按分类名称排序
  const sortedKeys = Object.keys(groups).sort()
  return sortedKeys.map(key => ({
    category: key,
    records: groups[key].sort((a: RecordType, b: RecordType) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )
  }))
})



function handleEdit(id: number) {
  const record = props.records.find(r => r.id === id)
  if (record) {
    editingId.value = id
    emit('update:editingContent', record.content_raw)
  }
}

function handleSave(id: number, content: string, tags: string[]) {
  emit('update', id, content, tags)
  editingId.value = null
  emit('update:editingContent', '')
}

function handleCancel() {
  editingId.value = null
  emit('update:editingContent', '')
}

function handleTagClick(id: number, tags: string[]) {
  emit('tagSelect', id, tags)
}

// 切换显示历史记录
function toggleHistory() {
  showHistory.value = !showHistory.value
}

// 切换昨天记录展开状态
function toggleYesterday() {
  yesterdayExpanded.value = !yesterdayExpanded.value
}
</script>

<template>
  <div class="record-list">
    <!-- 视图切换按钮 -->
    <div class="view-toggle">
      <button 
        class="toggle-btn"
        :class="{ active: viewMode === 'time' }"
        @click="viewMode = 'time'"
      >
        时间记录归纳
      </button>
      <button 
        class="toggle-btn"
        :class="{ active: viewMode === 'category' }"
        @click="viewMode = 'category'"
      >
        类型记录归纳
      </button>
    </div>

    <!-- 昨日总结 -->
    <YesterdaySummary :board="board" />

    <!-- 昨日记录列表（可展开） -->
    <div v-if="yesterdayRecords.length > 0" class="yesterday-records">
      <div class="yesterday-header" @click="toggleYesterday">
        <span class="yesterday-title">昨日记录（{{ yesterdayRecords.length }}条）</span>
        <span class="yesterday-arrow">{{ yesterdayExpanded ? '▼' : '▶' }}</span>
      </div>
      <Transition name="expand">
        <div v-if="yesterdayExpanded" class="yesterday-content">
          <RecordItem
            v-for="record in yesterdayRecords"
            :key="record.id"
            :record="record"
            :is-editing="editingId === record.id"
            @edit="handleEdit"
            @save="handleSave"
            @cancel="handleCancel"
            @delete="emit('delete', record.id!)"
            @tag-click="handleTagClick"
            @toggle-completed="emit('toggleCompleted', record.id!)"
          />
        </div>
      </Transition>
    </div>

    <!-- 空状态（今天没有记录） -->
    <div v-if="todayRecords.length === 0 && !showHistory" class="empty-state">
      <p>今天暂无记录</p>
      <button v-if="historyRecords.length > 0" class="history-btn" @click="toggleHistory">
        {{ showHistory ? '收起历史' : '查看历史' }}
      </button>
    </div>

    <!-- 历史记录提示 -->
    <div v-if="showHistory" class="history-indicator">
      <span>📜 显示所有记录</span>
      <button class="close-history-btn" @click="toggleHistory">收起</button>
    </div>
    
    <!-- 时间记录归纳 -->
    <TransitionGroup v-if="viewMode === 'time' && (todayRecords.length > 0 || showHistory)" name="record" tag="div" class="records-container">
      <RecordItem
        v-for="record in displayRecords"
        :key="record.id"
        :record="record"
        :is-editing="editingId === record.id"
        @edit="handleEdit"
        @save="handleSave"
        @cancel="handleCancel"
        @delete="emit('delete', record.id!)"
        @tag-click="handleTagClick"
        @toggle-completed="emit('toggleCompleted', record.id!)"
      />
    </TransitionGroup>

    <!-- 类型记录归纳 -->
    <div v-else-if="viewMode === 'category' && (todayRecords.length > 0 || showHistory)" class="category-view">
      <div 
        v-for="group in groupedRecords" 
        :key="group.category"
        class="category-group"
      >
        <div 
          class="category-header"
          @click="needCollapse(group.records) && toggleCategory(group.category)"
        >
          <span class="category-title">{{ group.category }}</span>
          <span class="category-count">共{{ group.records.length }}条</span>
          <span 
            v-if="needCollapse(group.records)" 
            class="category-arrow"
            :class="{ expanded: expandedCategories[group.category] }"
            @click.stop="toggleCategory(group.category)"
          >
            ▼
          </span>
        </div>
        <div class="category-records">
          <RecordItem
            v-for="record in getDisplayRecords(group.records, group.category)"
            :key="record.id"
            :record="record"
            :is-editing="editingId === record.id"
            @edit="handleEdit"
            @save="handleSave"
            @cancel="handleCancel"
            @delete="emit('delete', record.id!)"
            @tag-click="handleTagClick"
            @toggle-completed="emit('toggleCompleted', record.id!)"
          />
          <div 
            v-if="getRemainingCount(group.records) > 0 && !expandedCategories[group.category]" 
            class="category-more"
            @click.stop="toggleCategory(group.category)"
          >
            展开查看剩余 {{ getRemainingCount(group.records) }} 条 ▼
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.record-list {
  padding-bottom: var(--spacing-medium);
}

/* 视图切换按钮 */
.view-toggle {
  display: flex;
  gap: var(--spacing-small);
  margin-bottom: var(--spacing-large);
}

.toggle-btn {
  flex: 1;
  height: 32px;
  padding: 0 var(--spacing-medium);
  border: none;
  border-radius: var(--radius-button);
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--font-size-body);
  cursor: pointer;
  transition: all 0.2s ease;
}

.toggle-btn.active {
  background: var(--primary-color);
  color: #ffffff;
}

.toggle-btn:hover:not(.active) {
  background: var(--bg-color);
  color: var(--text-primary);
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 40px var(--spacing-large);
  color: var(--text-secondary);
  font-size: var(--font-size-body);
}

.empty-state p {
  margin-bottom: var(--spacing-medium);
}

.history-btn {
  padding: 8px 16px;
  border: none;
  border-radius: var(--radius-button);
  background: var(--primary-color);
  color: #ffffff;
  font-size: var(--font-size-body);
  cursor: pointer;
  transition: all 0.2s ease;
}

.history-btn:hover {
  opacity: 0.9;
}

/* 历史记录提示 */
.history-indicator {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-small) var(--spacing-medium);
  background: var(--bg-color);
  border-radius: var(--radius-button);
  margin-bottom: var(--spacing-medium);
  font-size: var(--font-size-hint);
  color: var(--text-secondary);
}

.close-history-btn {
  padding: 4px 8px;
  border: none;
  border-radius: var(--radius-button);
  background: transparent;
  color: var(--primary-color);
  font-size: var(--font-size-hint);
  cursor: pointer;
}

.close-history-btn:hover {
  background: var(--card-bg);
}

/* 昨日记录 */
.yesterday-records {
  background: var(--card-bg);
  border-radius: var(--radius-card);
  margin-bottom: var(--spacing-large);
  overflow: hidden;
}

.yesterday-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-card-padding);
  cursor: pointer;
}

.yesterday-title {
  font-size: var(--font-size-card-title);
  font-weight: var(--font-weight-card-title);
  color: var(--primary-color);
}

.yesterday-arrow {
  font-size: 14px;
  color: var(--text-secondary);
  transition: transform 0.2s ease;
}

.yesterday-content {
  padding: 0 var(--spacing-card-padding) var(--spacing-card-padding);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-small);
}

/* 记录容器 */
.records-container {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-card-gap);
}

/* 类型记录归纳 */
.category-view {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-large);
}

.category-group {
  background: var(--card-bg);
  border-radius: var(--radius-card);
  padding: var(--spacing-card-padding);
  box-shadow: var(--shadow-card);
}

.category-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: var(--spacing-small);
  border-bottom: 1px solid var(--border-color);
  margin-bottom: var(--spacing-small);
}

.category-title {
  font-size: var(--font-size-card-title);
  font-weight: var(--font-weight-card-title);
  color: var(--primary-color);
}

.category-count {
  font-size: var(--font-size-hint);
  color: var(--text-hint);
}

.category-arrow {
  font-size: 12px;
  color: var(--text-secondary);
  transition: transform 0.2s ease;
  cursor: pointer;
  padding: 4px 8px;
}

.category-arrow:hover {
  color: var(--primary-color);
}

.category-arrow.expanded {
  transform: rotate(180deg);
}

.category-records {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-small);
}

.category-more {
  text-align: center;
  padding: 8px;
  font-size: var(--font-size-hint);
  color: var(--primary-color);
  cursor: pointer;
  border-radius: var(--radius-button);
}

.category-more:hover {
  background: var(--bg-color);
}

/* 列表动画 */
.record-enter-active {
  transition: all 0.3s ease-out;
}

.record-leave-active {
  transition: all 0.3s ease-in;
  position: absolute;
  width: 100%;
}

.record-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.record-leave-to {
  opacity: 0;
  transform: translateX(30px);
}

.record-move {
  transition: transform 0.3s ease;
}

/* 展开动画 */
.expand-enter-active,
.expand-leave-active {
  transition: all 0.3s ease;
  overflow: hidden;
}

.expand-enter-from,
.expand-leave-to {
  opacity: 0;
  max-height: 0;
}

.expand-enter-to,
.expand-leave-from {
  max-height: 1000px;
}
</style>