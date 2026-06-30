<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getRecordsByBoard } from '@/db/operations'
import type { Record as RecordType } from '@/db/schema'

const router = useRouter()

// 上周的记录（按日期分组）
const lastWeekRecordsByDate = ref<{ date: string; workRecords: RecordType[]; lifeRecords: RecordType[] }[]>([])

// 日期卡片展开状态
const expandedDates = ref<Record<string, boolean>>({})

// 返回总览
function goBack() {
  router.push('/overview')
}

// 获取上周的日期范围（上周周一到上周周日）
function getLastWeekDates(): string[] {
  const today = new Date()
  const currentDayOfWeek = today.getDay() // 0=周日, 1=周一, ..., 6=周六
  
  // 计算本周周一
  const mondayOfCurrentWeek = new Date(today)
  const diffToMonday = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek
  mondayOfCurrentWeek.setDate(today.getDate() + diffToMonday)
  
  // 上周周一 = 本周周一 - 7天
  const mondayOfLastWeek = new Date(mondayOfCurrentWeek)
  mondayOfLastWeek.setDate(mondayOfCurrentWeek.getDate() - 7)
  
  // 生成上周周一到上周周日的日期列表
  const dates: string[] = []
  for (let i = 0; i < 7; i++) {
    const date = new Date(mondayOfLastWeek)
    date.setDate(mondayOfLastWeek.getDate() + i)
    dates.push(date.toISOString().split('T')[0])
  }
  
  return dates
}

// 格式化日期显示
function formatDateDisplay(dateStr: string): string {
  const date = new Date(dateStr)
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const weekday = weekdays[date.getDay()]
  return `${date.getMonth() + 1}月${date.getDate()}日（${weekday}）`
}

// 切换日期卡片展开状态
function toggleDateExpand(date: string) {
  expandedDates.value[date] = !expandedDates.value[date]
}

// 获取当天的记录总数
function getDayTotalCount(day: { workRecords: RecordType[]; lifeRecords: RecordType[] }): number {
  return day.workRecords.length + day.lifeRecords.length
}

// 获取上周的周范围显示
const lastWeekRangeDisplay = computed(() => {
  const dates = getLastWeekDates()
  const startDate = new Date(dates[0])
  const endDate = new Date(dates[6])
  return `${startDate.getMonth() + 1}月${startDate.getDate()}日 - ${endDate.getMonth() + 1}月${endDate.getDate()}日`
})

// 加载上周记录
onMounted(() => {
  const lastWeekDates = getLastWeekDates()
  const allWorkRecords = getRecordsByBoard('work').filter(r => r.status === 'active')
  const allLifeRecords = getRecordsByBoard('life').filter(r => r.status === 'active' && !r.expense_type)
  
  lastWeekRecordsByDate.value = lastWeekDates.map(date => {
    const dayWorkRecords = allWorkRecords.filter(r => r.created_at.startsWith(date))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    const dayLifeRecords = allLifeRecords.filter(r => r.created_at.startsWith(date))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    
    return {
      date,
      workRecords: dayWorkRecords,
      lifeRecords: dayLifeRecords
    }
  })
})
</script>

<template>
  <div class="week-view">
    <!-- 顶部导航栏 -->
    <header class="view-header">
      <button class="back-btn" @click="goBack">
        ← 返回
      </button>
      <h1 class="view-title">📅 上周记录</h1>
      <div class="header-placeholder"></div>
    </header>

    <!-- 主内容区 -->
    <main class="week-content">
      <p class="week-range">上周 {{ lastWeekRangeDisplay }}</p>

      <!-- 统计摘要 -->
      <div class="week-summary">
        <div class="summary-item work-summary">
          <span class="summary-icon">📋</span>
          <span class="summary-text">工作记录：{{ lastWeekRecordsByDate.reduce((sum, d) => sum + d.workRecords.length, 0) }} 条</span>
        </div>
        <div class="summary-item life-summary">
          <span class="summary-icon">🏠</span>
          <span class="summary-text">生活记录：{{ lastWeekRecordsByDate.reduce((sum, d) => sum + d.lifeRecords.length, 0) }} 条</span>
        </div>
      </div>

      <!-- 日期分组卡片 -->
      <div class="week-records-section">
        <div 
          v-for="day in lastWeekRecordsByDate" 
          :key="day.date" 
          class="day-card"
        >
          <!-- 日期标题 -->
          <div class="day-header" @click="toggleDateExpand(day.date)">
            <div class="day-title-row">
              <span class="day-title">{{ formatDateDisplay(day.date) }}</span>
              <span class="day-count">
                共 {{ getDayTotalCount(day) }} 条 | 工作 {{ day.workRecords.length }} 条 | 生活 {{ day.lifeRecords.length }} 条
              </span>
            </div>
            <span class="expand-icon">{{ expandedDates[day.date] ? '▼' : '▶' }}</span>
          </div>
          
          <!-- 记录列表（可折叠） -->
          <Transition name="expand">
            <div v-if="expandedDates[day.date]" class="day-content">
              <!-- 空状态 -->
              <div v-if="getDayTotalCount(day) === 0" class="empty-day">
                当日暂无记录
              </div>
              
              <!-- 工作记录 -->
              <div v-if="day.workRecords.length > 0" class="record-group">
                <div class="group-label work-label">工作记录</div>
                <div 
                  v-for="record in day.workRecords" 
                  :key="record.id" 
                  class="record-item work-item"
                >
                  <span class="record-time">{{ record.created_at.slice(11, 16) }}</span>
                  <span class="record-content">{{ record.content_raw }}</span>
                  <span 
                    class="record-status"
                    :class="{ completed: record.completed === 1 }"
                  >
                    {{ record.completed === 1 ? '已完成' : '未完成' }}
                  </span>
                  <span v-if="record.tags && record.tags.length > 0" class="record-tag">{{ record.tags[0] }}</span>
                </div>
              </div>
              
              <!-- 生活记录 -->
              <div v-if="day.lifeRecords.length > 0" class="record-group">
                <div class="group-label life-label">生活记录</div>
                <div 
                  v-for="record in day.lifeRecords" 
                  :key="record.id" 
                  class="record-item life-item"
                >
                  <span class="record-time">{{ record.created_at.slice(11, 16) }}</span>
                  <span class="record-content">{{ record.content_raw }}</span>
                  <span 
                    class="record-status"
                    :class="{ completed: record.completed === 1 }"
                  >
                    {{ record.completed === 1 ? '已完成' : '未完成' }}
                  </span>
                  <span v-if="record.tags && record.tags.length > 0" class="record-tag">{{ record.tags[0] }}</span>
                </div>
              </div>
            </div>
          </Transition>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.week-view {
  min-height: 100vh;
  background: var(--bg-color);
}

/* 顶部导航栏 */
.view-header {
  display: flex;
  align-items: center;
  padding: var(--spacing-page);
  background: var(--card-bg);
  border-bottom: 1px solid var(--border-color);
  position: sticky;
  top: 0;
  z-index: 100;
}

.back-btn {
  padding: 8px 16px;
  border: none;
  background: transparent;
  color: var(--text-primary);
  border-radius: var(--radius-button);
  font-size: var(--font-size-body);
  cursor: pointer;
  transition: background 0.2s ease;
}

.back-btn:hover {
  background: var(--bg-color);
}

.view-title {
  flex: 1;
  text-align: center;
  font-size: var(--font-size-card-title);
  font-weight: var(--font-weight-card-title);
  color: var(--text-primary);
  margin: 0;
}

.header-placeholder {
  width: 36px;
}

/* 主内容区 */
.week-content {
  padding: var(--spacing-page);
  max-width: 500px;
  margin: 0 auto;
}

.week-range {
  text-align: center;
  font-size: var(--font-size-body);
  color: var(--text-secondary);
  margin: 0 0 var(--spacing-card-gap);
}

/* 统计摘要 */
.week-summary {
  display: flex;
  gap: var(--spacing-card-gap);
  margin-bottom: var(--spacing-card-gap);
}

.summary-item {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: var(--card-bg);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-card);
}

.summary-icon {
  font-size: 20px;
}

.summary-text {
  font-size: 14px;
  color: var(--text-primary);
}

.work-summary {
  border-left: 3px solid #007aff;
}

.life-summary {
  border-left: 3px solid #ff9500;
}

[data-theme="dark"] .work-summary {
  border-left-color: #6366f1;
}

[data-theme="dark"] .life-summary {
  border-left-color: #a08260;
}

/* 日期卡片 */
.week-records-section {
  margin-top: var(--spacing-card-gap);
}

.day-card {
  background: var(--card-bg);
  border-radius: var(--radius-card);
  margin-bottom: var(--spacing-card-gap);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.day-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  cursor: pointer;
  transition: background 0.2s ease;
}

.day-header:hover {
  background: var(--bg-color);
}

.day-title-row {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.day-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.day-count {
  font-size: 12px;
  color: var(--text-secondary);
}

.expand-icon {
  font-size: 12px;
  color: var(--text-secondary);
  transition: transform 0.2s ease;
}

.day-content {
  padding: 0 16px 16px;
}

.empty-day {
  text-align: center;
  padding: 20px;
  color: var(--text-secondary);
  font-size: 14px;
}

/* 记录分组 */
.record-group {
  margin-bottom: 12px;
}

.record-group:last-child {
  margin-bottom: 0;
}

.group-label {
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 8px;
  padding: 4px 8px;
  border-radius: 12px;
  display: inline-block;
}

.work-label {
  background: rgba(0, 122, 255, 0.1);
  color: #007aff;
}

.life-label {
  background: rgba(255, 149, 0, 0.1);
  color: #ff9500;
}

[data-theme="dark"] .work-label {
  background: rgba(99, 102, 241, 0.1);
  color: #6366f1;
}

[data-theme="dark"] .life-label {
  background: rgba(160, 130, 96, 0.1);
  color: #a08260;
}

/* 记录项 */
.record-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  margin-bottom: 8px;
  border-radius: 8px;
  transition: all 0.2s ease;
}

.record-item:last-child {
  margin-bottom: 0;
}

.work-item {
  background: rgba(0, 122, 255, 0.05);
  border-left: 3px solid #007aff;
}

.life-item {
  background: rgba(255, 149, 0, 0.05);
  border-left: 3px solid #ff9500;
}

[data-theme="dark"] .work-item {
  background: rgba(99, 102, 241, 0.05);
  border-left-color: #6366f1;
}

[data-theme="dark"] .life-item {
  background: rgba(160, 130, 96, 0.05);
  border-left-color: #a08260;
}

.record-time {
  font-size: 12px;
  color: var(--text-secondary);
  min-width: 40px;
}

.record-content {
  flex: 1;
  font-size: 14px;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
}

.record-status {
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
  background: #f0f0f0;
  color: #999;
}

.record-status.completed {
  background: #e6f7e6;
  color: #52c41a;
}

[data-theme="dark"] .record-status {
  background: #3a3a3a;
  color: #999;
}

[data-theme="dark"] .record-status.completed {
  background: rgba(82, 196, 26, 0.1);
  color: #73d13d;
}

.record-tag {
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
  background: rgba(255, 140, 66, 0.1);
  color: #ff8c42;
}

[data-theme="dark"] .record-tag {
  background: rgba(255, 170, 92, 0.1);
  color: #ffaa5c;
}

/* 展开/收起动画 */
.expand-enter-active,
.expand-leave-active {
  transition: all 0.3s ease;
  max-height: 1000px;
}

.expand-enter-from,
.expand-leave-to {
  opacity: 0;
  max-height: 0;
}
</style>