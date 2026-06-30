<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getRecordsByDate, getTodayDateString, getRecordsByBoard } from '@/db/operations'
import type { Record as RecordType } from '@/db/schema'
import SearchModal from '@/components/SearchModal.vue'
import PixelCharacter from '@/components/PixelCharacter.vue'

const router = useRouter()

// 搜索弹窗
const showSearch = ref(false)

// 今日数据
const todayWorkRecords = ref(0)
const todayLifeRecords = ref(0)

// 本周完成数（简化计算：本周一至今的记录数）
const weekWorkRecords = ref(0)
const weekLifeRecords = ref(0)

// 最近7天的记录（按日期分组）
const weekRecordsByDate = ref<{ date: string; workRecords: RecordType[]; lifeRecords: RecordType[] }[]>([])

// 日期卡片展开状态
const expandedDates = ref<Record<string, boolean>>({})

// 返回首页
function goBack() {
  router.push('/')
}

// 获取本周开始日期
function getWeekStartDate(): string {
  const now = new Date()
  const day = now.getDay()
  const diff = now.getDate() - day + (day === 0 ? -6 : 1) // 周一到周日
  const monday = new Date(now.setDate(diff))
  return monday.toISOString().split('T')[0]
}

// 获取最近7天的日期列表
function getLast7Days(): string[] {
  const days: string[] = []
  const today = new Date()
  for (let i = 0; i < 7; i++) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    days.push(date.toISOString().split('T')[0])
  }
  return days
}

// 格式化日期显示
function formatDateDisplay(dateStr: string): string {
  const date = new Date(dateStr)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const diffDays = Math.floor((today.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
  
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const weekday = weekdays[date.getDay()]
  
  if (diffDays === 0) {
    return `今天（${weekday}）`
  } else if (diffDays === 1) {
    return `昨天（${weekday}）`
  } else {
    return `${date.getMonth() + 1}月${date.getDate()}日（${weekday}）`
  }
}

// 切换日期卡片展开状态
function toggleDateExpand(date: string) {
  expandedDates.value[date] = !expandedDates.value[date]
}

// 获取当天的记录总数
function getDayTotalCount(day: { workRecords: RecordType[]; lifeRecords: RecordType[] }): number {
  return day.workRecords.length + day.lifeRecords.length
}

// 计算记录数
onMounted(() => {
  const today = getTodayDateString()
  const weekStart = getWeekStartDate()
  
  // 获取今日记录
  const workRecords = getRecordsByDate('work')
  const lifeRecords = getRecordsByDate('life')
  
  // 排除记账条目
  const nonExpenseLifeRecords = lifeRecords.filter(r => !r.expense_type)
  
  todayWorkRecords.value = workRecords.filter(r => r.created_at.startsWith(today)).length
  todayLifeRecords.value = nonExpenseLifeRecords.filter(r => r.created_at.startsWith(today)).length
  
  // 获取本周记录
  weekWorkRecords.value = workRecords.filter(r => {
    const date = r.created_at.split('T')[0]
    return date >= weekStart && date <= today
  }).length
  
  weekLifeRecords.value = nonExpenseLifeRecords.filter(r => {
    const date = r.created_at.split('T')[0]
    return date >= weekStart && date <= today
  }).length
  
  // 获取最近7天的记录（按日期分组）
  const last7Days = getLast7Days()
  const allWorkRecords = getRecordsByBoard('work').filter(r => r.status === 'active')
  const allLifeRecords = getRecordsByBoard('life').filter(r => r.status === 'active' && !r.expense_type)
  
  weekRecordsByDate.value = last7Days.map(date => {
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

// 格式化今日日期
const todayDisplay = computed(() => {
  const now = new Date()
  return `${now.getMonth() + 1}月${now.getDate()}日`
})
</script>

<template>
  <div class="overview-view">
    <!-- 顶部导航栏 -->
    <header class="view-header">
      <button class="back-btn" @click="goBack">
        ← 返回
      </button>
      <h1 class="view-title">📊 总览</h1>
      <button class="search-btn" @click="showSearch = true">
        🔍
      </button>
    </header>

    <!-- 主内容区 -->
    <main class="overview-content">
      <p class="overview-date">今日 {{ todayDisplay }}</p>

      <!-- 工作板块摘要 -->
      <Transition name="list-item">
        <div class="summary-card work-card" @click="router.push('/work')">
          <div class="card-header">
            <span class="card-icon">📋</span>
            <span class="card-title">工作</span>
          </div>
          <div class="card-stats">
            <div class="stat-item">
              <span class="stat-value">{{ todayWorkRecords }}</span>
              <span class="stat-label">今日记录</span>
            </div>
            <div class="stat-divider"></div>
            <div class="stat-item">
              <span class="stat-value">{{ weekWorkRecords }}</span>
              <span class="stat-label">本周记录</span>
            </div>
          </div>
        </div>
      </Transition>

      <!-- 生活板块摘要 -->
      <Transition name="list-item">
        <div class="summary-card life-card" @click="router.push('/life')">
          <div class="card-header">
            <span class="card-icon">🏠</span>
            <span class="card-title">生活</span>
          </div>
          <div class="card-stats">
            <div class="stat-item">
              <span class="stat-value">{{ todayLifeRecords }}</span>
              <span class="stat-label">今日记录</span>
            </div>
            <div class="stat-divider"></div>
            <div class="stat-item">
              <span class="stat-value">{{ weekLifeRecords }}</span>
              <span class="stat-label">本周记录</span>
            </div>
          </div>
        </div>
      </Transition>

      <!-- 最近一周记录 -->
      <div class="week-records-section">
        <h2 class="section-title">最近一周记录</h2>
        
        <!-- 日期分组卡片 -->
        <div 
          v-for="day in weekRecordsByDate" 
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
                今日暂无记录
              </div>
              
              <!-- 工作记录 -->
              <div v-if="day.workRecords.length > 0" class="record-group">
                <div class="group-label work-label">工作记录</div>
                <div 
                  v-for="record in day.workRecords" 
                  :key="record.id" 
                  class="record-item work-item"
                  @click="router.push('/week')"
                >
                  <span class="record-time">{{ record.created_at.slice(11, 16) }}</span>
                  <span class="record-content">{{ record.content_raw.slice(0, 50) }}{{ record.content_raw.length > 50 ? '...' : '' }}</span>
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
                  @click="router.push('/week')"
                >
                  <span class="record-time">{{ record.created_at.slice(11, 16) }}</span>
                  <span class="record-content">{{ record.content_raw.slice(0, 50) }}{{ record.content_raw.length > 50 ? '...' : '' }}</span>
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

      <!-- 提示 -->
      <p class="overview-hint">点击卡片可进入对应板块</p>
    </main>

    <!-- 搜索弹窗 -->
    <SearchModal :visible="showSearch" @close="showSearch = false" />
    
    <!-- 异化生物 -->
    <PixelCharacter module="overview" />
  </div>
</template>

<style scoped>
.overview-view {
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

.search-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: transparent;
  border-radius: var(--radius-button);
  font-size: var(--font-size-card-title);
  cursor: pointer;
  transition: background 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.search-btn:hover {
  background: var(--bg-color);
}

/* 主内容区 */
.overview-content {
  padding: var(--spacing-page);
  max-width: 500px;
  margin: 0 auto;
}

.overview-date {
  text-align: center;
  font-size: var(--font-size-body);
  color: var(--text-secondary);
  margin: 0 0 var(--spacing-card-gap);
}

/* 摘要卡片 */
.summary-card {
  background: var(--card-bg);
  border-radius: var(--radius-card);
  padding: var(--spacing-card-padding);
  margin-bottom: var(--spacing-card-gap);
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: var(--shadow-card);
}

.summary-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.summary-card:active {
  transform: scale(0.98);
}

.card-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-medium);
  margin-bottom: var(--spacing-medium);
}

.card-icon {
  font-size: 28px;
}

.card-title {
  font-size: var(--font-size-card-title);
  font-weight: var(--font-weight-card-title);
  color: var(--text-primary);
}

.card-stats {
  display: flex;
  align-items: center;
  justify-content: space-around;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
}

.stat-value {
  font-size: 42px;
  font-weight: 700;
  color: var(--primary-color);
  line-height: 1.2;
}

.stat-label {
  font-size: var(--font-size-hint);
  color: var(--text-hint);
  margin-top: 4px;
}

.stat-divider {
  width: 1px;
  height: 50px;
  background: var(--border-color);
}

/* 工作卡片主题色 */
.work-card {
  border-left: 4px solid var(--work-primary-color, #007aff);
}

.work-card .stat-value {
  color: var(--work-primary-color, #007aff);
}

/* 生活卡片主题色 */
.life-card {
  border-left: 4px solid var(--life-primary-color, #ff9500);
}

.life-card .stat-value {
  color: var(--life-primary-color, #ff9500);
}

/* 夜间模式下工作卡片颜色 */
[data-theme="dark"] .work-card {
  border-left-color: #6366f1;
}

[data-theme="dark"] .work-card .stat-value {
  color: #6366f1;
}

/* 夜间模式下生活卡片颜色 */
[data-theme="dark"] .life-card {
  border-left-color: #a08260;
}

[data-theme="dark"] .life-card .stat-value {
  color: #a08260;
}

/* 最近一周记录区域 */
.week-records-section {
  margin-top: var(--spacing-card-gap);
}

.section-title {
  font-size: var(--font-size-card-title);
  font-weight: var(--font-weight-card-title);
  color: var(--text-primary);
  margin: 0 0 var(--spacing-card-gap);
  text-align: center;
}

/* 日期卡片 */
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
  cursor: pointer;
  transition: all 0.2s ease;
}

.record-item:last-child {
  margin-bottom: 0;
}

.work-item {
  background: rgba(0, 122, 255, 0.05);
  border-left: 3px solid #007aff;
}

.work-item:hover {
  background: rgba(0, 122, 255, 0.1);
}

.life-item {
  background: rgba(255, 149, 0, 0.05);
  border-left: 3px solid #ff9500;
}

.life-item:hover {
  background: rgba(255, 149, 0, 0.1);
}

[data-theme="dark"] .work-item {
  background: rgba(99, 102, 241, 0.05);
  border-left-color: #6366f1;
}

[data-theme="dark"] .work-item:hover {
  background: rgba(99, 102, 241, 0.1);
}

[data-theme="dark"] .life-item {
  background: rgba(160, 130, 96, 0.05);
  border-left-color: #a08260;
}

[data-theme="dark"] .life-item:hover {
  background: rgba(160, 130, 96, 0.1);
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

.overview-hint {
  text-align: center;
  font-size: var(--font-size-hint);
  color: var(--text-hint);
  margin: var(--spacing-card-gap) 0 0;
}

/* 列表项动画 */
.list-item-enter-active {
  transition: all 0.3s ease;
}

.list-item-leave-active {
  transition: all 0.2s ease;
}

.list-item-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.list-item-leave-to {
  opacity: 0;
  transform: translateY(-10px);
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
