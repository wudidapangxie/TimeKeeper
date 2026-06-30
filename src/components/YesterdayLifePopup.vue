<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { getTodayString, getYesterdayString, getWeekday } from '@/utils/date'
import { getRecordsByDate, getExpensesByDate, getHabits, getHabitLogsByDate } from '@/db/operations'

// 弹窗显示状态
const showPopup = ref(false)

// 小卡片显示状态
const showCard = ref(false)

// 弹窗是否正在关闭
const isClosing = ref(false)

// 自动关闭定时器
let closeTimer: ReturnType<typeof setTimeout> | null = null

// 昨日记录数据
const yesterdayRecords = ref<any[]>([])
const yesterdayExpenses = ref<any[]>([])
const yesterdayIncome = ref<any[]>([])
const habitCompletion = ref<{ total: number; completed: number }>({ total: 0, completed: 0 })

// 格式化日期
const formattedDate = computed(() => {
  const yesterday = getYesterdayString()
  const weekday = getWeekday(yesterday)
  return `${yesterday.slice(5).replace('-', '月')}日（${weekday}）`
})

// 统计数据
const stats = computed(() => {
  const totalExpense = yesterdayExpenses.value.reduce((sum, e) => sum + e.amount, 0)
  const totalIncome = yesterdayIncome.value.reduce((sum, e) => sum + e.amount, 0)
  const completionRate = habitCompletion.value.total > 0 
    ? Math.round((habitCompletion.value.completed / habitCompletion.value.total) * 100) 
    : 0
  
  return {
    recordCount: yesterdayRecords.value.length,
    totalExpense,
    totalIncome,
    completionRate
  }
})

// 加载昨日数据
async function loadYesterdayData() {
  const yesterday = getYesterdayString()
  
  // 获取生活记录
  yesterdayRecords.value = getRecordsByDate('life', yesterday)
  
  // 获取支出记录
  const allExpenses = getExpensesByDate(yesterday)
  yesterdayExpenses.value = allExpenses.filter(e => e.expense_type === 'expense')
  yesterdayIncome.value = allExpenses.filter(e => e.expense_type === 'income')
  
  // 获取习惯完成情况
  const habits = getHabits()
  const habitLogs = getHabitLogsByDate(yesterday)
  
  habitCompletion.value = {
    total: habits.length,
    completed: habitLogs.filter(l => l.completed).length
  }
}

// 检查是否需要显示弹窗
function checkShowPopup() {
  const lastShowDate = localStorage.getItem('yesterdayPopupLastShowDate')
  const today = getTodayString()
  
  // 如果上次显示日期不是今天，则显示弹窗
  if (lastShowDate !== today) {
    showPopup.value = true
    localStorage.setItem('yesterdayPopupLastShowDate', today)
    
    // 10秒后自动关闭
    closeTimer = setTimeout(() => {
      closePopup()
    }, 10000)
  }
}

// 关闭弹窗
function closePopup() {
  if (isClosing.value) return
  
  isClosing.value = true
  
  // 等待动画完成后隐藏弹窗并显示小卡片
  setTimeout(() => {
    showPopup.value = false
    showCard.value = true
    isClosing.value = false
    
    if (closeTimer) {
      clearTimeout(closeTimer)
      closeTimer = null
    }
  }, 300)
}

// 关闭小卡片
function closeCard() {
  showCard.value = false
}

// 重新打开弹窗
function reopenPopup() {
  showCard.value = false
  showPopup.value = true
  
  // 重新设置自动关闭定时器
  closeTimer = setTimeout(() => {
    closePopup()
  }, 10000)
}

// 点击遮罩层关闭
function handleOverlayClick(event: MouseEvent) {
  if ((event.target as HTMLElement).classList.contains('popup-overlay')) {
    closePopup()
  }
}

onMounted(() => {
  loadYesterdayData()
  checkShowPopup()
})
</script>

<template>
  <!-- 弹窗 -->
  <Transition name="popup">
    <div 
      v-if="showPopup" 
      class="popup-overlay"
      @click="handleOverlayClick"
    >
      <div class="popup-content" :class="{ closing: isClosing }">
        <!-- 关闭按钮 -->
        <button class="popup-close" @click="closePopup">×</button>
        
        <!-- 标题 -->
        <h3 class="popup-title">昨日生活记录</h3>
        
        <!-- 日期 -->
        <p class="popup-date">{{ formattedDate }}</p>
        
        <!-- 统计数据 -->
        <div class="popup-stats">
          <div class="stat-item">
            <span class="stat-icon">📝</span>
            <span class="stat-label">记录数</span>
            <span class="stat-value">{{ stats.recordCount }}条</span>
          </div>
          <div class="stat-item">
            <span class="stat-icon">💰</span>
            <span class="stat-label">支出</span>
            <span class="stat-value expense">¥{{ stats.totalExpense.toFixed(2) }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-icon">💵</span>
            <span class="stat-label">收入</span>
            <span class="stat-value income">¥{{ stats.totalIncome.toFixed(2) }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-icon">✅</span>
            <span class="stat-label">习惯完成率</span>
            <span class="stat-value">{{ stats.completionRate }}%</span>
          </div>
        </div>
        
        <!-- 记录列表 -->
        <div v-if="yesterdayRecords.length > 0" class="popup-records">
          <h4 class="records-title">记录详情</h4>
          <div class="records-list">
            <p 
              v-for="record in yesterdayRecords.slice(0, 5)" 
              :key="record.id" 
              class="record-item"
            >
              {{ record.content_raw }}
            </p>
            <p v-if="yesterdayRecords.length > 5" class="record-more">
              还有 {{ yesterdayRecords.length - 5 }} 条记录...
            </p>
          </div>
        </div>
        
        <!-- 空状态 -->
        <div v-else class="popup-empty">
          <p>昨日暂无生活记录</p>
        </div>
        
        <!-- 关闭按钮 -->
        <button class="popup-btn-close" @click="closePopup">知道了</button>
      </div>
    </div>
  </Transition>
  
  <!-- 小卡片 -->
  <Transition name="card">
    <div v-if="showCard" class="mini-card">
      <div class="mini-card-content" @click="reopenPopup">
        <span class="mini-card-icon">📋</span>
        <span class="mini-card-text">昨日生活记录 ({{ stats.recordCount }}条)</span>
      </div>
      <button class="mini-card-close" @click.stop="closeCard">×</button>
    </div>
  </Transition>
</template>

<style scoped>
/* 弹窗遮罩 */
.popup-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

/* 弹窗内容 */
.popup-content {
  background: #ffffff;
  border-radius: 16px;
  padding: 24px;
  max-width: 360px;
  width: 90%;
  position: relative;
  transform: translateY(0);
  transition: transform 0.3s ease, opacity 0.3s ease;
}

.popup-content.closing {
  transform: translateY(-20px);
  opacity: 0;
}

/* 关闭按钮 */
.popup-close {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 50%;
  background: #f0f0f0;
  font-size: 20px;
  color: #666;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.popup-close:hover {
  background: #e0e0e0;
}

/* 标题 */
.popup-title {
  font-size: 20px;
  font-weight: 600;
  color: #333;
  margin: 0 0 8px 0;
}

/* 日期 */
.popup-date {
  font-size: 14px;
  color: #999;
  margin: 0 0 20px 0;
}

/* 统计数据 */
.popup-stats {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  margin-bottom: 20px;
}

.stat-item {
  background: #f8f9fa;
  border-radius: 12px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.stat-icon {
  font-size: 20px;
}

.stat-label {
  font-size: 12px;
  color: #999;
}

.stat-value {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.stat-value.expense {
  color: #e74c3c;
}

.stat-value.income {
  color: #27ae60;
}

/* 记录列表 */
.popup-records {
  margin-bottom: 20px;
}

.records-title {
  font-size: 14px;
  font-weight: 600;
  color: #333;
  margin: 0 0 12px 0;
}

.records-list {
  max-height: 120px;
  overflow-y: auto;
}

.record-item {
  font-size: 13px;
  color: #666;
  margin: 6px 0;
  padding: 4px 0;
  border-bottom: 1px solid #f0f0f0;
}

.record-more {
  font-size: 12px;
  color: #999;
  text-align: center;
  margin: 8px 0 0 0;
}

/* 空状态 */
.popup-empty {
  text-align: center;
  padding: 20px;
  color: #999;
  margin-bottom: 20px;
}

/* 关闭按钮 */
.popup-btn-close {
  width: 100%;
  height: 40px;
  border: none;
  border-radius: 12px;
  background: var(--primary-color);
  color: #ffffff;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
}

.popup-btn-close:hover {
  opacity: 0.9;
}

/* 小卡片 */
.mini-card {
  position: fixed;
  bottom: 24px;
  right: 24px;
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  display: flex;
  align-items: center;
  padding: 8px 8px 8px 12px;
  cursor: pointer;
  z-index: 999;
}

.mini-card-content {
  display: flex;
  align-items: center;
  gap: 8px;
}

.mini-card-icon {
  font-size: 18px;
}

.mini-card-text {
  font-size: 13px;
  color: #333;
  font-weight: 500;
}

.mini-card-close {
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 50%;
  background: #f0f0f0;
  font-size: 16px;
  color: #666;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-left: 8px;
}

.mini-card-close:hover {
  background: #e0e0e0;
}

/* 弹窗动画 */
.popup-enter-active {
  transition: all 0.3s ease;
}

.popup-leave-active {
  transition: all 0.2s ease;
}

.popup-enter-from {
  opacity: 0;
}

.popup-enter-from .popup-content {
  transform: translateY(30px) scale(0.95);
}

.popup-leave-to {
  opacity: 0;
}

/* 小卡片动画 */
.card-enter-active {
  transition: all 0.3s ease;
}

.card-leave-active {
  transition: all 0.2s ease;
}

.card-enter-from {
  opacity: 0;
  transform: translateY(20px) scale(0.9);
}

.card-leave-to {
  opacity: 0;
  transform: translateY(20px) scale(0.9);
}
</style>