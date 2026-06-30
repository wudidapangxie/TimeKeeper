<script setup lang="ts">
import { onMounted, ref, watch, computed } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useRecordStore } from '@/stores/record'
import { useCharacterStore } from '@/stores/characterStore'
import RecordInput from '@/components/RecordInput.vue'
import RecordList from '@/components/RecordList.vue'
import TagBar from '@/components/TagBar.vue'
import SearchModal from '@/components/SearchModal.vue'
import ExpenseInput from '@/components/ExpenseInput.vue'
import ExpenseList from '@/components/ExpenseList.vue'
import HabitList from '@/components/HabitList.vue'
import DeletedItemsPanel from '@/components/DeletedItemsPanel.vue'
import PixelCharacter from '@/components/PixelCharacter.vue'
import { getExpenses, getMonthExpenseTotal, getMonthIncomeTotal } from '@/db/operations'
import type { Record as RecordType } from '@/db/schema'
import { injectVisualEffectsCSS, showAttributeFloatText, triggerScreenShake } from '@/utils/visualEffects'

const router = useRouter()
const recordStore = useRecordStore()
const characterStore = useCharacterStore()
const { filteredRecords } = storeToRefs(recordStore)
const { awakenCssClasses, modificationCssClasses } = storeToRefs(characterStore)

// 像素小人引用
const pixelCharacterRef = ref<InstanceType<typeof PixelCharacter> | null>(null)

// 当前模式：record / expense / habit
const currentMode = ref<'record' | 'expense' | 'habit'>('record')

// 当天已打卡习惯类型
const todayHabitTypes = ref<string[]>([])

// 当前选中的标签（多选）
const selectedTags = ref<string[]>([])

// 编辑状态
const editingRecordId = ref<number | null>(null)
const editingContent = ref<string>('')

// 搜索弹窗
const showSearch = ref(false)

// 回收站弹窗
const showRecycleBin = ref(false)

// 记账数据
const expenseRecords = ref<RecordType[]>([])
const monthExpenseTotal = ref(0)
const monthIncomeTotal = ref(0)

// 收入/支出金额显示状态
const showIncomeAmount = ref(false)
const showExpenseAmount = ref(false)
const showBalanceAmount = ref(false)

// 展开状态
const expenseExpanded = ref(false)
const incomeExpanded = ref(false)

// 最大显示记录数
const MAX_RECORDS_PER_CATEGORY = 2

// 收入支出差
const balanceTotal = computed(() => {
  return monthIncomeTotal.value - monthExpenseTotal.value
})

// 支出分类数据（按分类聚合）
const expenseCategoryRecords = computed(() => {
  const records = expenseRecords.value.filter(r => r.expense_type === 'expense')
  const grouped: Record<string, RecordType[]> = {}
  
  records.forEach(record => {
    const category = record.category || '其他'
    if (!grouped[category]) {
      grouped[category] = []
    }
    grouped[category].push(record)
  })
  
  const sorted: Record<string, RecordType[]> = {}
  Object.keys(grouped).sort().forEach(key => {
    sorted[key] = grouped[key].sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
  })
  
  return sorted
})

// 收入分类数据（按分类聚合）
const incomeCategoryRecords = computed(() => {
  const records = expenseRecords.value.filter(r => r.expense_type === 'income')
  const grouped: Record<string, RecordType[]> = {}
  
  records.forEach(record => {
    const category = record.category || '其他'
    if (!grouped[category]) {
      grouped[category] = []
    }
    grouped[category].push(record)
  })
  
  const sorted: Record<string, RecordType[]> = {}
  Object.keys(grouped).sort().forEach(key => {
    sorted[key] = grouped[key].sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
  })
  
  return sorted
})

// 分类展开状态
const expandedExpenseCategories = ref<Record<string, boolean>>({})
const expandedIncomeCategories = ref<Record<string, boolean>>({})

// 切换支出分类展开状态
function toggleExpenseCategory(category: string) {
  expandedExpenseCategories.value[category] = !expandedExpenseCategories.value[category]
}

// 切换收入分类展开状态
function toggleIncomeCategory(category: string) {
  expandedIncomeCategories.value[category] = !expandedIncomeCategories.value[category]
}

// 获取支出分类显示的记录
function getExpenseDisplayRecords(category: string): RecordType[] {
  const records = expenseCategoryRecords.value[category] || []
  if (expandedExpenseCategories.value[category]) {
    return records
  }
  return records.slice(0, MAX_RECORDS_PER_CATEGORY)
}

// 获取收入分类显示的记录
function getIncomeDisplayRecords(category: string): RecordType[] {
  const records = incomeCategoryRecords.value[category] || []
  if (expandedIncomeCategories.value[category]) {
    return records
  }
  return records.slice(0, MAX_RECORDS_PER_CATEGORY)
}

// 获取支出分类剩余记录数
function getExpenseRemainingCount(category: string): number {
  const records = expenseCategoryRecords.value[category] || []
  return Math.max(0, records.length - MAX_RECORDS_PER_CATEGORY)
}

// 获取收入分类剩余记录数
function getIncomeRemainingCount(category: string): number {
  const records = incomeCategoryRecords.value[category] || []
  return Math.max(0, records.length - MAX_RECORDS_PER_CATEGORY)
}

// 判断支出分类是否需要折叠
function needExpenseCollapse(category: string): boolean {
  const records = expenseCategoryRecords.value[category] || []
  return records.length > MAX_RECORDS_PER_CATEGORY
}

// 判断收入分类是否需要折叠
function needIncomeCollapse(category: string): boolean {
  const records = incomeCategoryRecords.value[category] || []
  return records.length > MAX_RECORDS_PER_CATEGORY
}

// 计算分类总金额
function getCategoryTotal(records: RecordType[]): number {
  return records.reduce((sum, record) => sum + (record.amount || 0), 0)
}

// 收支总结文案
const balanceSummary = computed(() => {
  const expenseStr = showExpenseAmount.value ? `¥${monthExpenseTotal.value.toFixed(2)}` : '***'
  const incomeStr = showIncomeAmount.value ? `¥${monthIncomeTotal.value.toFixed(2)}` : '***'
  
  let balanceStr = ''
  if (showBalanceAmount.value) {
    const balance = balanceTotal.value
    const sign = balance >= 0 ? '+' : ''
    balanceStr = `¥${sign}${balance.toFixed(2)}`
  } else {
    balanceStr = '***'
  }
  
  return `本月支出 ${expenseStr} 元，收入 ${incomeStr} 元，差额 ${balanceStr} 元`
})

// 加载记账数据
function loadExpenseData() {
  expenseRecords.value = getExpenses()
  monthExpenseTotal.value = getMonthExpenseTotal()
  monthIncomeTotal.value = getMonthIncomeTotal()
}

// 监听模式切换
watch(currentMode, (newMode) => {
  if (newMode === 'expense') {
    loadExpenseData()
  }
})

onMounted(() => {
  console.log('[LifeView] 组件挂载, 设置板块为 life')
  recordStore.setCurrentBoard('life')
  recordStore.loadRecords()
  injectVisualEffectsCSS()
})

// 返回首页
function goBack() {
  router.push('/')
}

// 处理发送记录
function handleSubmit(content: string, tags: string[]) {
  console.log('[LifeView] 发送记录:', content, tags)
  const id = recordStore.addRecord(content, tags)
  selectedTags.value = []
  
  if (id) {
    console.log('[LifeView] 记录添加成功, 触发属性增长')
    triggerLifeReward(tags)
  }
}

// 触发生活记录奖励逻辑
function triggerLifeReward(tags: string[]) {
  const tagStr = tags.join('')
  
  // 基础奖励：健康经验 +5，金币 +5
  characterStore.addExp('health', 5)
  characterStore.updateCoins(5)
  pixelCharacterRef.value?.addCoinAnimation()
  pixelCharacterRef.value?.addFloatText('健康 +5', '#34c759')
  pixelCharacterRef.value?.addFloatText('+5 金币', '#ffd700')
  pixelCharacterRef.value?.addGlowEffect('health')
  
  // 标签包含"运动"：运动经验 +10
  if (tagStr.includes('运动')) {
    characterStore.addExp('sports', 10)
    pixelCharacterRef.value?.addFloatText('运动 +10', '#ff3b30')
    pixelCharacterRef.value?.addGlowEffect('sports')
    pixelCharacterRef.value?.addSportsAnimation()
  }
  
  // 标签包含"餐饮"：健康经验 +5（额外）
  if (tagStr.includes('餐饮')) {
    characterStore.addExp('health', 5)
    pixelCharacterRef.value?.addFloatText('健康 +5', '#34c759')
  }
  
  // 标签包含"娱乐"：健康经验 +3（额外）
  if (tagStr.includes('娱乐')) {
    characterStore.addExp('health', 3)
    pixelCharacterRef.value?.addFloatText('健康 +3', '#34c759')
  }
}

// 处理更新记录（通过输入框或编辑模式）
function handleUpdate(id: number, content: string, tags?: string[]) {
  console.log('[LifeView] 更新记录:', id, content, tags)
  const updateData: { content_raw: string, tags?: string[], category?: string } = { content_raw: content }
  if (tags !== undefined) {
    updateData.tags = tags
    updateData.category = tags.length > 0 ? tags[0] : '其他'
  }
  recordStore.updateRecord(id, updateData)
  editingRecordId.value = null
  editingContent.value = ''
}

// 处理删除记录
function handleDelete(id: number) {
  console.log('[LifeView] 删除记录:', id)
  recordStore.deleteRecord(id)
  // 如果删除的是正在编辑的记录，取消编辑状态
  if (editingRecordId.value === id) {
    editingRecordId.value = null
    editingContent.value = ''
  }
}

// 处理标签选择（给已有记录打标签）
function handleTagSelect(id: number, tags: string[]) {
  console.log('[LifeView] 设置记录标签:', id, tags)
  const category = tags.length > 0 ? tags[0] : '其他'
  recordStore.updateRecord(id, { tags, category })
}

// 处理完成状态切换
function handleToggleCompleted(id: number) {
  console.log('[LifeView] 切换完成状态:', id)
  
  const record = recordStore.records.find(r => r.id === id)
  if (!record) return
  
  if (record.completed === 1) {
    recordStore.toggleRecordCompleted(id)
    return
  }
  
  recordStore.toggleRecordCompleted(id)
  
  characterStore.addExp('knowledge', 1)
  characterStore.addExp('sports', 5)
  characterStore.addExp('wealth', 2)
  characterStore.addExp('health', 2)
  
  window.dispatchEvent(new CustomEvent('pixel-character-celebrate', { 
    detail: { type: 'life' } 
  }))
  
  triggerScreenShake('light')
  
  const pixelEl = document.querySelector('.pixel-character')
  if (pixelEl) {
    const rect = pixelEl.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top - 50
    
    showAttributeFloatText([
      { name: '知识', value: 1, color: '#4A90D9' },
      { name: '运动', value: 5, color: '#FF4D4F' },
      { name: '财富', value: 2, color: '#FFD700' },
      { name: '健康', value: 2, color: '#4CAF50' }
    ], 2, centerX, centerY)
  }
}

// 处理记账保存
function handleExpenseSaved() {
  loadExpenseData()
}

// 处理记账删除
function handleExpenseDeleted() {
  loadExpenseData()
}

// 处理恢复记录
function handleRestored() {
  console.log('[LifeView] 记录已恢复，重新加载')
  recordStore.loadRecords()
  loadExpenseData()
}

// 处理删除记录（从回收站彻底删除）
function handleDeleted() {
  console.log('[LifeView] 记录已彻底删除')
  // 不需要重新加载，因为已经从列表中移除
}

// 格式化金额
function formatAmount(amount: number): string {
  return amount.toFixed(2)
}

// 切换金额显示
function toggleAmountDisplay(type: 'income' | 'expense') {
  if (type === 'income') {
    showIncomeAmount.value = !showIncomeAmount.value
  } else {
    showExpenseAmount.value = !showExpenseAmount.value
  }
}

// 获取显示的金额
function getDisplayAmount(amount: number, type: 'income' | 'expense'): string {
  const shouldShow = type === 'income' ? showIncomeAmount.value : showExpenseAmount.value
  return shouldShow ? `¥${formatAmount(amount)}` : '¥***.**'
}



// 获取支出记录
const expenseRecordsList = computed(() => {
  return expenseRecords.value
    .filter(r => r.expense_type === 'expense')
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
})

// 格式化收支差显示
function getDisplayBalance(): string {
  const show = showIncomeAmount.value && showExpenseAmount.value
  if (!show) {
    return '¥***.**'
  }
  const balance = balanceTotal.value
  const sign = balance >= 0 ? '+' : ''
  return `${sign}¥${Math.abs(balance).toFixed(2)}`
}
</script>

<template>
  <div class="life-view">
    <!-- 顶部导航栏 -->
    <header class="view-header life-header">
      <button class="back-btn" @click="goBack">
        ← 返回
      </button>
      <h1 class="view-title">🏠 生活</h1>
      <div class="header-actions">
        <button class="recycle-bin-btn" @click="showRecycleBin = true" title="回收站">
          🗑️
        </button>
        <button class="search-btn" @click="showSearch = true">
          🔍
        </button>
      </div>
    </header>

    <!-- 模式切换 Tab -->
    <div class="mode-tabs">
      <button 
        :class="['mode-tab', { active: currentMode === 'record' }]"
        @click="currentMode = 'record'"
      >
        记录
      </button>
      <button 
        :class="['mode-tab', { active: currentMode === 'expense' }]"
        @click="currentMode = 'expense'"
      >
        记账
      </button>
      <button 
        :class="['mode-tab', { active: currentMode === 'habit' }]"
        @click="currentMode = 'habit'"
      >
        习惯
      </button>
    </div>

    <!-- 记账模式：月度统计 -->
    <div v-if="currentMode === 'expense'" class="month-summary">
      <!-- 三列布局容器 -->
      <div class="summary-grid">
        <!-- 第一列：支出 -->
        <div class="summary-column">
          <!-- 表头 -->
          <div class="column-header expense-header">
            <span class="column-title">本月支出</span>
            <button 
              class="eye-btn" 
              @click="toggleAmountDisplay('expense')"
              :title="showExpenseAmount ? '隐藏金额' : '显示金额'"
            >
              {{ showExpenseAmount ? '👁️' : '🙈' }}
            </button>
          </div>
          <!-- 金额 -->
          <div class="column-amount expense-amount">
            {{ getDisplayAmount(monthExpenseTotal, 'expense') }}
          </div>
          <!-- 展开按钮 -->
          <button 
            class="expand-btn"
            @click="expenseExpanded = !expenseExpanded"
          >
            {{ expenseExpanded ? '收起 ▲' : '展开 ▼' }}
          </button>
          <!-- 分类记录列表（可折叠） -->
          <div v-show="expenseExpanded" class="column-content">
            <div 
              v-for="(records, category) in expenseCategoryRecords" 
              :key="category" 
              class="category-group"
            >
              <div 
                class="category-header-row"
                @click="needExpenseCollapse(category) && toggleExpenseCategory(category)"
              >
                <span class="category-name">{{ category }}</span>
                <span class="category-total">
                  {{ showExpenseAmount ? '-¥' + getCategoryTotal(records).toFixed(2) : '-¥***.**' }}
                </span>
                <span 
                  v-if="needExpenseCollapse(category)" 
                  class="category-arrow"
                  :class="{ expanded: expandedExpenseCategories[category] }"
                  @click.stop="toggleExpenseCategory(category)"
                >
                  ▼
                </span>
              </div>
              <div class="category-records">
                <div 
                  v-for="record in getExpenseDisplayRecords(category)" 
                  :key="record.id" 
                  class="record-item"
                >
                  <span class="record-content">{{ record.content_raw }}</span>
                  <span class="record-amount">
                    {{ showExpenseAmount ? '-¥' + (record.amount || 0).toFixed(2) : '-¥***.**' }}
                  </span>
                </div>
                <div 
                  v-if="getExpenseRemainingCount(category) > 0 && !expandedExpenseCategories[category]" 
                  class="category-more"
                  @click.stop="toggleExpenseCategory(category)"
                >
                  展开查看剩余 {{ getExpenseRemainingCount(category) }} 条 ▼
                </div>
              </div>
            </div>
            <div v-if="Object.keys(expenseCategoryRecords).length === 0" class="empty-column">
              暂无支出记录
            </div>
          </div>
        </div>
        
        <!-- 第二列：收入 -->
        <div class="summary-column">
          <!-- 表头 -->
          <div class="column-header income-header">
            <span class="column-title">本月收入</span>
            <button 
              class="eye-btn" 
              @click="toggleAmountDisplay('income')"
              :title="showIncomeAmount ? '隐藏金额' : '显示金额'"
            >
              {{ showIncomeAmount ? '👁️' : '🙈' }}
            </button>
          </div>
          <!-- 金额 -->
          <div class="column-amount income-amount">
            {{ getDisplayAmount(monthIncomeTotal, 'income') }}
          </div>
          <!-- 展开按钮 -->
          <button 
            class="expand-btn"
            @click="incomeExpanded = !incomeExpanded"
          >
            {{ incomeExpanded ? '收起 ▲' : '展开 ▼' }}
          </button>
          <!-- 分类记录列表（可折叠） -->
          <div v-show="incomeExpanded" class="column-content">
            <div 
              v-for="(records, category) in incomeCategoryRecords" 
              :key="category" 
              class="category-group"
            >
              <div 
                class="category-header-row"
                @click="needIncomeCollapse(category) && toggleIncomeCategory(category)"
              >
                <span class="category-name">{{ category }}</span>
                <span class="category-total">
                  {{ showIncomeAmount ? '+¥' + getCategoryTotal(records).toFixed(2) : '+¥***.**' }}
                </span>
                <span 
                  v-if="needIncomeCollapse(category)" 
                  class="category-arrow"
                  :class="{ expanded: expandedIncomeCategories[category] }"
                  @click.stop="toggleIncomeCategory(category)"
                >
                  ▼
                </span>
              </div>
              <div class="category-records">
                <div 
                  v-for="record in getIncomeDisplayRecords(category)" 
                  :key="record.id" 
                  class="record-item"
                >
                  <span class="record-content">{{ record.content_raw }}</span>
                  <span class="record-amount">
                    {{ showIncomeAmount ? '+¥' + (record.amount || 0).toFixed(2) : '+¥***.**' }}
                  </span>
                </div>
                <div 
                  v-if="getIncomeRemainingCount(category) > 0 && !expandedIncomeCategories[category]" 
                  class="category-more"
                  @click.stop="toggleIncomeCategory(category)"
                >
                  展开查看剩余 {{ getIncomeRemainingCount(category) }} 条 ▼
                </div>
              </div>
            </div>
            <div v-if="Object.keys(incomeCategoryRecords).length === 0" class="empty-column">
              暂无收入记录
            </div>
          </div>
        </div>
        
        <!-- 第三列：收支差 -->
        <div class="summary-column">
          <!-- 表头 -->
          <div class="column-header balance-header">
            <span class="column-title">收支差</span>
            <button 
              class="eye-btn" 
              @click="showBalanceAmount = !showBalanceAmount"
              :title="showBalanceAmount ? '隐藏金额' : '显示金额'"
            >
              {{ showBalanceAmount ? '👁️' : '🙈' }}
            </button>
          </div>
          <!-- 金额 -->
          <div 
            class="column-amount balance-amount" 
            :class="{ positive: balanceTotal >= 0, negative: balanceTotal < 0 }"
          >
            {{ showBalanceAmount ? getDisplayBalance() : '¥***.**' }}
          </div>
          <!-- 总结文案 -->
          <div class="column-content balance-summary">
            <p class="summary-text">{{ balanceSummary }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 主内容区 -->
    <main class="view-content">
      <!-- 记录模式 -->
      <RecordList
        v-if="currentMode === 'record'"
        :records="filteredRecords"
        :board="'life'"
        @update="handleUpdate"
        @delete="handleDelete"
        @tag-select="handleTagSelect"
        @toggle-completed="handleToggleCompleted"
        v-model:editing-id="editingRecordId"
        v-model:editing-content="editingContent"
      />

      <!-- 记账模式 -->
      <ExpenseList
        v-if="currentMode === 'expense'"
        :records="expenseRecordsList"
        @delete="handleExpenseDeleted"
      />

      <!-- 习惯模式 -->
      <HabitList 
        v-if="currentMode === 'habit'" 
        :pixel-character-ref="pixelCharacterRef"
        @update:today-habit-types="todayHabitTypes = $event"
      />
    </main>
    
    <!-- 底部固定输入区域 -->
    <div class="input-footer">
      <!-- 记录模式输入 -->
      <template v-if="currentMode === 'record'">
        <TagBar board="life" v-model="selectedTags" />
        <RecordInput 
          :tags="selectedTags"
          @submit="handleSubmit"
        />
      </template>

      <!-- 记账模式输入 -->
      <ExpenseInput 
        v-if="currentMode === 'expense'"
        @saved="handleExpenseSaved"
      />

    </div>

    <!-- 像素小人（记录模式和习惯模式显示，记账模式隐藏） -->
    <PixelCharacter 
      v-if="currentMode === 'record' || currentMode === 'habit'" 
      ref="pixelCharacterRef" 
      :mode="currentMode"
      :habit-types="todayHabitTypes"
      :module="currentMode === 'habit' ? 'habit' : 'life'"
      :modification-css-classes="modificationCssClasses"
      :awaken-css-classes="awakenCssClasses"
    />

    <!-- 搜索弹窗 -->
    <SearchModal :visible="showSearch" @close="showSearch = false" />
    
    <!-- 回收站弹窗 -->
    <DeletedItemsPanel 
      :visible="showRecycleBin"
      :board="'life'"
      @close="showRecycleBin = false"
      @restored="handleRestored"
      @deleted="handleDeleted"
    />
  </div>
</template>

<style scoped>
.life-view {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: var(--bg-color);
}

/* 顶部导航栏 */
.view-header {
  display: flex;
  align-items: center;
  height: 48px;
  padding: 0 var(--spacing-page);
  background: var(--card-bg);
  border-bottom: 1px solid var(--border-color);
  position: sticky;
  top: 0;
  z-index: 100;
}

.life-header {
  background: linear-gradient(135deg, var(--primary-color) 0%, var(--expense-color, #ff4d4f) 100%);
}

.back-btn {
  padding: 6px 12px;
  border: none;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  border-radius: var(--radius-button);
  font-size: var(--font-size-body);
  cursor: pointer;
  transition: background 0.2s ease;
}

.back-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

.view-title {
  flex: 1;
  text-align: center;
  font-size: var(--font-size-card-title);
  font-weight: var(--font-weight-card-title);
  color: #ffffff;
  margin: 0;
}

.search-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: rgba(255, 255, 255, 0.2);
  border-radius: var(--radius-button);
  font-size: 20px;
  cursor: pointer;
  transition: background 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.search-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

/* 顶部操作按钮组 */
.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.recycle-bin-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: rgba(255, 255, 255, 0.2);
  border-radius: var(--radius-button);
  font-size: 20px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.recycle-bin-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

/* 模式切换 Tab - 固定在顶部 */
.mode-tabs {
  display: flex;
  gap: var(--spacing-small);
  padding: var(--spacing-small) var(--spacing-page);
  background: var(--card-bg);
  border-bottom: 1px solid var(--border-color);
  position: sticky;
  top: 48px;
  z-index: 90;
}

.mode-tab {
  flex: 1;
  height: 32px;
  padding: 0 var(--spacing-medium);
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--font-size-body);
  border-radius: var(--radius-button);
  cursor: pointer;
  transition: all 0.2s ease;
}

.mode-tab:hover:not(.active) {
  background: var(--bg-color);
}

.mode-tab.active {
  background: var(--primary-color);
  color: #ffffff;
}

/* 月度统计 - 固定在 Tab 栏下方 */
.month-summary {
  padding: var(--spacing-card-padding);
  background: var(--card-bg);
  border-bottom: 1px solid var(--border-color);
  position: sticky;
  top: calc(48px + 48px);
  z-index: 89;
}

/* 三列布局 */
.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--spacing-small);
}

.summary-column {
  background: var(--bg-color);
  border-radius: var(--radius-card);
  padding: var(--spacing-small);
}

.column-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}

.column-title {
  font-size: 18px;
  font-weight: bold;
  color: var(--text-primary);
}

.expense-header .column-title {
  color: var(--expense-color, #ff4d4f);
}

.income-header .column-title {
  color: var(--income-color, #52c41a);
}

.balance-header .column-title {
  color: #1890ff;
}

.column-amount {
  font-size: 16px;
  font-weight: 600;
  text-align: center;
  padding: 4px 0;
}

.expand-btn {
  width: 100%;
  height: 28px;
  border: none;
  background: transparent;
  color: var(--primary-color);
  font-size: var(--font-size-hint);
  cursor: pointer;
  border-top: 1px solid var(--border-color);
  transition: background 0.2s ease;
}

.expand-btn:hover {
  background: var(--bg-color-hover);
}

.expense-amount {
  color: var(--expense-color, #ff4d4f);
}

.income-amount {
  color: var(--income-color, #52c41a);
}

.balance-amount {
  color: #1890ff;
}

.balance-amount.positive {
  color: var(--income-color, #52c41a);
}

.balance-amount.negative {
  color: var(--expense-color, #ff4d4f);
}

.eye-btn {
  border: none;
  background: transparent;
  font-size: 14px;
  cursor: pointer;
  opacity: 0.6;
  transition: opacity 0.2s;
}

.eye-btn:hover {
  opacity: 1;
}

/* 列内容区域 */
.column-content {
  margin-top: var(--spacing-small);
}

.category-group {
  margin-bottom: var(--spacing-small);
}

.category-header-row {
  display: flex;
  align-items: center;
  gap: var(--spacing-small);
  padding: 4px 0;
  cursor: pointer;
}

.category-header-row:hover {
  opacity: 0.8;
}

.category-name {
  flex: 1;
  font-size: var(--font-size-body);
  color: var(--text-primary);
}

.category-total {
  font-size: var(--font-size-body);
  font-weight: 600;
}

.category-arrow {
  font-size: 12px;
  color: var(--text-secondary);
  transition: transform 0.2s ease;
  cursor: pointer;
}

.category-arrow:hover {
  color: var(--primary-color);
}

.category-arrow.expanded {
  transform: rotate(180deg);
}

.category-records {
  padding-left: var(--spacing-small);
}

.record-item {
  display: flex;
  justify-content: space-between;
  padding: 4px 0;
  font-size: var(--font-size-body);
}

.record-content {
  flex: 1;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.record-amount {
  font-weight: 600;
  color: var(--expense-color, #ff4d4f);
}

.category-more {
  text-align: center;
  padding: 4px;
  font-size: var(--font-size-hint);
  color: var(--primary-color);
  cursor: pointer;
}

.empty-column {
  text-align: center;
  padding: 20px 0;
  font-size: var(--font-size-hint);
  color: var(--text-hint);
}

/* 收支总结 */
.balance-summary {
  padding: var(--spacing-small);
}

.summary-text {
  font-size: var(--font-size-body);
  color: var(--text-primary);
  line-height: 1.5;
  margin: 0;
}

.income-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--bg-color);
  border-radius: var(--radius-card);
  margin-bottom: 4px;
}

.income-content {
  font-size: var(--font-size-body);
  color: var(--text-primary);
}

.income-amount {
  font-size: var(--font-size-body);
  font-weight: 600;
  color: #52c41a;
}

.income-remaining {
  text-align: center;
  padding: 8px;
  font-size: var(--font-size-hint);
  color: var(--text-hint);
}



/* 深色模式适配 - 使用 CSS 变量后已简化 */
/* CSS 变量会自动根据深色模式切换，不需要额外覆盖 */

/* 主内容区 */
.view-content {
  flex: 1;
  padding: var(--spacing-page);
  padding-bottom: 180px;
}

/* 底部固定输入区域 */
.input-footer {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 100;
  background: var(--card-bg);
  border-top: 1px solid var(--border-color);
  padding-bottom: env(safe-area-inset-bottom);
}
</style>
