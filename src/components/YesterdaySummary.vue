<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
import type { Summary, Record } from '@/db/schema'
import { getSummaryByDate, generateYesterdaySummary, getYesterdayDateString, getCompletedRecordsByDate } from '@/db/operations'

const props = defineProps<{
  board: 'work' | 'life'
}>()

const settingsStore = useSettingsStore()
const { showYesterdaySummary } = storeToRefs(settingsStore)

// 是否展开
const isExpanded = ref(false)

// 总结数据
const summary = ref<Summary | null>(null)

// 是否有数据
const hasData = ref(false)

// 昨日已完成的记录列表
const yesterdayRecords = ref<Record[]>([])

// 加载总结
onMounted(() => {
  loadSummary()
})

function loadSummary() {
  const yesterday = getYesterdayDateString()
  
  // 获取昨日已完成的记录列表
  yesterdayRecords.value = getCompletedRecordsByDate(props.board, yesterday)
  
  // 先尝试从数据库获取
  let savedSummary = getSummaryByDate(props.board, yesterday)
  
  // 如果没有保存的总结，生成一个新的
  if (!savedSummary) {
    savedSummary = generateYesterdaySummary(props.board)
  }
  
  summary.value = savedSummary
  hasData.value = savedSummary !== null
}

// 切换展开/收起
function toggleExpand() {
  isExpanded.value = !isExpanded.value
}

// 标题（区分工作/生活）
const summaryTitle = computed(() => {
  return props.board === 'work' ? '昨日工作总结' : '昨日生活记录'
})

// 摘要文案
const summaryBrief = computed(() => {
  const count = yesterdayRecords.value.length
  const boardName = props.board === 'work' ? '工作' : '活动'
  return `昨天完成了 ${count} 项${boardName}，状态良好`
})

// 图标
const expandIcon = computed(() => isExpanded.value ? '▼' : '▶')
</script>

<template>
  <Transition name="slide">
    <div v-if="showYesterdaySummary" class="summary-card">
      <!-- 标题行 -->
      <div class="summary-header" @click="toggleExpand">
        <div class="header-content">
          <span class="summary-title">{{ summaryTitle }}</span>
          <span v-if="hasData" class="summary-brief">{{ summaryBrief }}</span>
        </div>
        <button v-if="hasData" class="expand-btn" @click.stop="toggleExpand">
          {{ expandIcon }}
        </button>
      </div>
      
      <!-- 内容区域 -->
      <Transition name="expand">
        <div v-if="isExpanded" class="summary-content">
          <!-- 记录列表 -->
          <div v-if="yesterdayRecords.length > 0" class="record-list">
            <div 
              v-for="record in yesterdayRecords" 
              :key="record.id" 
              class="record-item"
            >
              <span class="record-time">{{ record.created_at.slice(11, 16) }}</span>
              <span class="record-content">{{ record.content_raw }}</span>
            </div>
          </div>
          <p v-else class="summary-empty">昨日没有已完成的记录，今天继续加油~</p>
        </div>
      </Transition>
    </div>
  </Transition>
</template>

<style scoped>
.summary-card {
  background: var(--primary-color);
  border-radius: var(--radius-card);
  margin-bottom: var(--spacing-large);
  overflow: hidden;
}

.summary-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-card-padding);
  cursor: pointer;
  transition: background 0.2s ease;
}

.summary-header:hover {
  background: rgba(255, 255, 255, 0.1);
}

.header-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.summary-title {
  font-size: var(--font-size-card-title);
  font-weight: var(--font-weight-card-title);
  color: #ffffff;
}

.summary-brief {
  font-size: var(--font-size-body);
  color: rgba(255, 255, 255, 0.8);
}

.expand-btn {
  width: 24px;
  height: 24px;
  border: none;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  color: #ffffff;
  font-size: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s ease;
}

.expand-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

.summary-content {
  padding: 0 var(--spacing-card-padding) var(--spacing-card-padding);
}

/* 记录列表 */
.record-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.record-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: var(--radius-button);
}

.record-time {
  font-size: var(--font-size-tag);
  color: rgba(255, 255, 255, 0.6);
  min-width: 50px;
}

.record-content {
  font-size: var(--font-size-body);
  color: rgba(255, 255, 255, 0.9);
  flex: 1;
}

.summary-empty {
  font-size: var(--font-size-body);
  color: rgba(255, 255, 255, 0.7);
  line-height: 1.6;
  margin: 0;
  text-align: center;
  padding: var(--spacing-small) 0;
}

/* 动画 */
.slide-enter-active,
.slide-leave-active {
  transition: all 0.3s ease;
}

.slide-enter-from,
.slide-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.expand-enter-active,
.expand-leave-active {
  transition: all 0.2s ease;
  overflow: hidden;
}

.expand-enter-from,
.expand-leave-to {
  opacity: 0;
  max-height: 0;
}

.expand-enter-to,
.expand-leave-from {
  max-height: 400px;
}
</style>