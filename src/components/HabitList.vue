<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
import { useCharacterStore } from '@/stores/characterStore'
import { 
  getTodayHabitsAsync,
  isHabitCheckedToday, 
  getHabitStreak,
  checkHabit,
  uncheckHabit,
  deleteHabit,
  insertHabit,
  updateHabit,
  getHabitLogsByDate,
  getTodayDateString,
  getHabits
} from '@/db/operations'
import type { Habit } from '@/db/schema'
import { injectVisualEffectsCSS, showAttributeFloatText, triggerScreenShake } from '@/utils/visualEffects'

// 从 settingsStore 获取响应式设置
const settingsStore = useSettingsStore()
const { showCompletedHabits: showCompletedHabitsSetting } = storeToRefs(settingsStore)

// 角色状态管理
const characterStore = useCharacterStore()

// 像素小人引用（由父组件传递）
const pixelCharacterRef = defineModel<InstanceType<typeof import('@/components/PixelCharacter.vue').default> | null>('pixelCharacterRef', { default: null })

// 习惯列表
const habits = ref<Habit[]>([])

// 添加习惯弹窗
const showAddModal = ref(false)
// 编辑习惯弹窗
const showEditModal = ref(false)

// 已完成习惯栏展开/折叠状态
const showCompletedHabits = ref(false)

// 计算属性：分离未完成和已完成的习惯
const activeHabits = computed(() => {
  return habits.value.filter(habit => habit.status === 'active')
})

const completedHabits = computed(() => {
  return habits.value.filter(habit => habit.status === 'completed')
})

// 周期选项类型
type PeriodOption = {
  id: string
  label: string
  value: 'daily' | 'workday_skip' | 'workday_no_skip' | 'weekend' | 'weekly' | 'monthly' | 'once' | 'holiday'
  description?: string
}

// 周期选项列表
const periodOptions: PeriodOption[] = [
  { id: 'daily', label: '每天', value: 'daily' },
  { 
    id: 'workday_skip', 
    label: '工作日（自动跳过节假日）', 
    value: 'workday_skip',
    description: '国家法定节假日不提醒'
  },
  { 
    id: 'workday_no_skip', 
    label: '工作日（节假日也提醒）', 
    value: 'workday_no_skip',
    description: '包括国家法定节假日'
  },
  { id: 'weekend', label: '周末', value: 'weekend' },
  { id: 'weekly', label: '每周', value: 'weekly' },
  { id: 'monthly', label: '每月', value: 'monthly' },
  { id: 'once', label: '一次性', value: 'once' },
  { id: 'holiday', label: '节假日', value: 'holiday' }
]

// 新习惯表单
const newHabit = ref({
  name: '',
  period_type: 'workday_skip' as 'daily' | 'workday_skip' | 'workday_no_skip' | 'weekend' | 'weekly' | 'monthly' | 'once' | 'holiday',
  period_days: '',
  reminder_time: '',
  holiday_skip: 1
})

// 编辑习惯表单
const editHabit = ref({
  id: 0,
  name: '',
  period_type: 'workday_skip' as 'daily' | 'workday_skip' | 'workday_no_skip' | 'weekend' | 'weekly' | 'monthly' | 'once' | 'holiday',
  period_days: '',
  reminder_time: '',
  holiday_skip: 1
})

// 周几选择（1-7，周一到周日）
const selectedWeekDays = ref<number[]>([])

// 月几号选择
const selectedMonthDays = ref<number[]>([])

// 周几映射
const weekDayNames = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']

// 习惯类型关键词
const KNOWLEDGE_KEYWORDS = ['阅读', '学习', '看书', '写作', '读书', '笔记', '课程', '复习']
const SPORTS_KEYWORDS = ['健身', '运动', '跑步', '锻炼', '游泳', '骑行', '瑜伽', '力量', '喝水', '冥想', '早睡', '早起', '睡眠', '休息', '拉伸', '散步']

// 判定习惯类型
function getHabitType(habitName: string): 'knowledge' | 'sports' | 'health' {
  for (const keyword of KNOWLEDGE_KEYWORDS) {
    if (habitName.includes(keyword)) return 'knowledge'
  }
  for (const keyword of SPORTS_KEYWORDS) {
    if (habitName.includes(keyword)) return 'sports'
  }
  return 'health'
}

// 获取当天已打卡的习惯类型
function getTodayCheckedHabitTypes(): string[] {
  const today = getTodayDateString()
  const logs = getHabitLogsByDate(today)
  const allHabits = getHabits()
  const types = new Set<string>()
  
  logs.forEach(log => {
    const habit = allHabits.find(h => h.id === log.habit_id)
    if (habit) {
      types.add(getHabitType(habit.name))
    }
  })
  
  return Array.from(types)
}

// 更新当天已打卡习惯类型（通知父组件）
function updateTodayHabitTypes() {
  const types = getTodayCheckedHabitTypes()
  emit('update:todayHabitTypes', types)
}

// 加载习惯列表
async function loadHabits() {
  habits.value = await getTodayHabitsAsync()
  updateTodayHabitTypes()
}

onMounted(() => {
  loadHabits()
  injectVisualEffectsCSS()
})

// 检查习惯今日是否已打卡
function isChecked(habitId: number): boolean {
  return isHabitCheckedToday(habitId)
}

// 获取连续打卡天数
function getStreak(habitId: number): number {
  return getHabitStreak(habitId)
}

// 格式化周期显示
function formatPeriod(habit: Habit): string {
  // 如果是工作日类型，根据holiday_skip值显示不同的描述
  if (habit.period_type === 'workday') {
    return habit.holiday_skip === 1 ? '工作日（自动跳过节假日）' : '工作日（节假日也提醒）'
  }
  
  switch (habit.period_type) {
    case 'daily':
      return '每天'
    case 'weekly':
      if (!habit.period_days) return '每周'
      const days = habit.period_days.split(',').map(d => parseInt(d))
      const dayNames = days.map(d => weekDayNames[d - 1])
      return `每${dayNames.join('、')}`
    case 'monthly':
      if (!habit.period_days) return '每月'
      return `每月${habit.period_days}号`
    case 'once':
      return '一次性'
    case 'weekend':
      return '周末'
    case 'holiday':
      return '节假日'
    default:
      return ''
  }
}

// 定义 emit
const emit = defineEmits(['update:todayHabitTypes'])

// 打卡
function handleCheck(habitId: number) {
  const isAlreadyChecked = isHabitCheckedToday(habitId)
  
  if (isAlreadyChecked) {
    uncheckHabit(habitId)
    loadHabits()
    return
  }
  
  checkHabit(habitId)
  loadHabits()
  
  window.dispatchEvent(new CustomEvent('pixel-character-celebrate', { 
    detail: { type: 'habit' } 
  }))
  
  triggerScreenShake('light')
  
  const pixelEl = document.querySelector('.pixel-character')
  if (pixelEl) {
    const rect = pixelEl.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top - 50
    
    showAttributeFloatText([
      { name: '健康', value: 5, color: '#4CAF50' },
      { name: '知识', value: 2, color: '#4A90D9' },
      { name: '运动', value: 4, color: '#FF4D4F' }
    ], 2, centerX, centerY)
  }
  
  const habit = habits.value.find(h => h.id === habitId)
  if (habit) {
    triggerHabitReward(habit)
  }
}

// 取消打卡
function handleUncheck(habitId: number) {
  uncheckHabit(habitId)
  loadHabits()
}

// 触发习惯打卡奖励逻辑
function triggerHabitReward(habit: Habit) {
  const type = getHabitType(habit.name)
  const pixelCharacter = pixelCharacterRef.value
  
  // 金币奖励 +5
  characterStore.updateCoins(5)
  pixelCharacter?.addCoinAnimation()
  pixelCharacter?.addFloatText('+5 金币', '#ffd700')
  
  switch (type) {
    case 'knowledge':
      // 阅读/学习：知识经验 +15
      characterStore.addExp('knowledge', 15)
      pixelCharacter?.addFloatText('知识 +15', '#007aff')
      pixelCharacter?.addGlowEffect('knowledge')
      pixelCharacter?.addFloatIcon('📚')
      break
    case 'sports':
      // 健身/运动：运动经验 +15
      characterStore.addExp('sports', 15)
      pixelCharacter?.addFloatText('运动 +15', '#ff3b30')
      pixelCharacter?.addGlowEffect('sports')
      pixelCharacter?.addFloatIcon('🏋️')
      pixelCharacter?.addSportsAnimation()
      break
    case 'health':
    default:
      // 健康类：健康经验 +10
      characterStore.addExp('health', 10)
      pixelCharacter?.addFloatText('健康 +10', '#34c759')
      pixelCharacter?.addGlowEffect('health')
      pixelCharacter?.addFloatIcon('💧')
      break
  }
}

// 删除习惯
function handleDelete(habitId: number) {
  if (confirm('确定删除这个习惯吗？')) {
    deleteHabit(habitId)
    loadHabits()
  }
}

// 切换周几选择
function toggleWeekDay(day: number) {
  const index = selectedWeekDays.value.indexOf(day)
  if (index > -1) {
    selectedWeekDays.value.splice(index, 1)
  } else {
    selectedWeekDays.value.push(day)
  }
}

// 切换月几号选择
function toggleMonthDay(day: number) {
  const index = selectedMonthDays.value.indexOf(day)
  if (index > -1) {
    selectedMonthDays.value.splice(index, 1)
  } else {
    selectedMonthDays.value.push(day)
  }
}

// 保存新习惯
function saveHabit() {
  if (!newHabit.value.name.trim()) {
    alert('请输入习惯名称')
    return
  }

  // 验证周期类型
  if (!isValidPeriodType(newHabit.value.period_type)) {
    alert('无效的周期类型')
    return
  }

  // 根据周期类型设置 period_days
  let periodDays = ''
  if (newHabit.value.period_type === 'weekly') {
    if (selectedWeekDays.value.length === 0) {
      alert('请选择周几')
      return
    }
    periodDays = selectedWeekDays.value.sort().join(',')
  } else if (newHabit.value.period_type === 'monthly') {
    if (selectedMonthDays.value.length === 0) {
      alert('请选择日期')
      return
    }
    periodDays = selectedMonthDays.value.sort().join(',')
  }

  const { databasePeriodType, holidaySkip } = mapPeriodOptionToDatabase(newHabit.value.period_type)
  
  console.log('保存习惯:', {
    name: newHabit.value.name.trim(),
    period_type: databasePeriodType,
    period_days: periodDays,
    reminder_time: newHabit.value.reminder_time || undefined,
    holiday_skip: holidaySkip
  })
  
  try {
    const result = insertHabit({
      name: newHabit.value.name.trim(),
      period_type: databasePeriodType,
      period_days: periodDays,
      reminder_time: newHabit.value.reminder_time || undefined,
      holiday_skip: holidaySkip
    })
    
    if (result) {
      console.log('习惯保存成功，ID:', result)
      // 重置表单
      newHabit.value = {
        name: '',
        period_type: 'workday_skip',
        period_days: '',
        reminder_time: '',
        holiday_skip: 1
      }
      selectedWeekDays.value = []
      selectedMonthDays.value = []
      showAddModal.value = false
      loadHabits()
    } else {
      console.error('习惯保存失败: insertHabit 返回 null')
      alert('习惯保存失败，请重试')
    }
  } catch (error) {
    console.error('习惯保存出错:', error)
    alert('习惯保存失败: ' + (error as Error).message)
  }

  // 重置表单
  newHabit.value = {
    name: '',
    period_type: 'daily',
    period_days: '',
    reminder_time: '',
    holiday_skip: 0
  }
  selectedWeekDays.value = []
  selectedMonthDays.value = []
  showAddModal.value = false

  loadHabits()
}

// 打开编辑习惯弹窗
function openEditHabit(habit: Habit) {
  // 重置选择
  selectedWeekDays.value = []
  selectedMonthDays.value = []
  
  // 映射数据库值到UI选项
  editHabit.value.period_type = mapDatabaseToPeriodOption(habit.period_type, habit.holiday_skip || 0)
  editHabit.value.id = habit.id!
  editHabit.value.name = habit.name
  editHabit.value.period_days = habit.period_days || ''
  editHabit.value.reminder_time = habit.reminder_time || ''
  editHabit.value.holiday_skip = (habit.holiday_skip || 0) as number
  
  // 如果是每周或每月类型，设置默认选择
  if (habit.period_type === 'weekly' && habit.period_days) {
    selectedWeekDays.value = habit.period_days.split(',').map(d => parseInt(d))
  } else if (habit.period_type === 'monthly' && habit.period_days) {
    selectedMonthDays.value = habit.period_days.split(',').map(d => parseInt(d))
  }
  
  showEditModal.value = true
}

// 保存编辑习惯
function saveEditHabit() {
  if (!editHabit.value.name.trim()) {
    alert('请输入习惯名称')
    return
  }

  // 验证周期类型
  if (!isValidPeriodType(editHabit.value.period_type)) {
    alert('无效的周期类型')
    return
  }

  // 根据周期类型设置 period_days
  let periodDays = ''
  if (editHabit.value.period_type === 'weekly') {
    if (selectedWeekDays.value.length === 0) {
      alert('请选择周几')
      return
    }
    periodDays = selectedWeekDays.value.sort().join(',')
  } else if (editHabit.value.period_type === 'monthly') {
    if (selectedMonthDays.value.length === 0) {
      alert('请选择日期')
      return
    }
    periodDays = selectedMonthDays.value.sort().join(',')
  }

  const { databasePeriodType, holidaySkip } = mapPeriodOptionToDatabase(editHabit.value.period_type)
  
  console.log('更新习惯:', {
    id: editHabit.value.id,
    name: editHabit.value.name.trim(),
    period_type: databasePeriodType,
    period_days: periodDays,
    reminder_time: editHabit.value.reminder_time || undefined,
    holiday_skip: holidaySkip
  })
  
  try {
    const success = updateHabit(editHabit.value.id, {
      name: editHabit.value.name.trim(),
      period_type: databasePeriodType,
      period_days: periodDays,
      reminder_time: editHabit.value.reminder_time || undefined,
      holiday_skip: holidaySkip
    })
    
    if (success) {
      console.log('习惯更新成功')
      // 重置表单
      editHabit.value = {
        id: 0,
        name: '',
        period_type: 'daily',
        period_days: '',
        reminder_time: '',
        holiday_skip: 0
      }
      selectedWeekDays.value = []
      selectedMonthDays.value = []
      showEditModal.value = false
      loadHabits()
    } else {
      console.error('习惯更新失败: updateHabit 返回 false')
      alert('习惯更新失败，请重试')
    }
  } catch (error) {
    console.error('习惯更新出错:', error)
    alert('习惯更新失败: ' + (error as Error).message)
  }
}

// 选择周期选项（新建）
function selectPeriodOption(option: PeriodOption): void {
  newHabit.value.period_type = option.value
  newHabit.value.holiday_skip = getHolidaySkipDefaultValue(option.value)
}

// 选择周期选项（编辑）
function selectEditPeriodOption(option: PeriodOption): void {
  editHabit.value.period_type = option.value
  editHabit.value.holiday_skip = getHolidaySkipDefaultValue(option.value)
}

// 关闭编辑弹窗
function closeEditModal() {
  showEditModal.value = false
  editHabit.value = {
    id: 0,
    name: '',
    period_type: 'daily',
    period_days: '',
    reminder_time: '',
    holiday_skip: 0
  }
  selectedWeekDays.value = []
  selectedMonthDays.value = []
}

// 判断是否应该显示节假日跳过标签
function shouldShowHolidaySkipTag(habit: Habit): boolean {
  return habit.period_type === 'workday' && habit.holiday_skip === 1
}



// 关闭弹窗
function closeModal() {
  showAddModal.value = false
  newHabit.value = {
    name: '',
    period_type: 'daily',
    period_days: '',
    reminder_time: '',
    holiday_skip: getHolidaySkipDefaultValue('daily')
  }
  selectedWeekDays.value = []
  selectedMonthDays.value = []
}

// 获取节假日跳过的默认值
function getHolidaySkipDefaultValue(periodType: string): number {
  switch (periodType) {
    case 'workday_skip':
      return 1  // 工作日（自动跳过节假日）
    case 'workday_no_skip':
      return 0  // 工作日（节假日也提醒）
    default:
      return 0
  }
}

// 将UI周期选项映射为数据库周期类型和holiday_skip值
function mapPeriodOptionToDatabase(periodType: string): {
  databasePeriodType: 'daily' | 'workday' | 'weekend' | 'weekly' | 'monthly' | 'once' | 'holiday'
  holidaySkip: number
} {
  switch (periodType) {
    case 'workday_skip':
      return { databasePeriodType: 'workday', holidaySkip: 1 }
    case 'workday_no_skip':
      return { databasePeriodType: 'workday', holidaySkip: 0 }
    case 'daily':
    case 'weekend':
    case 'weekly':
    case 'monthly':
    case 'once':
    case 'holiday':
      return { 
        databasePeriodType: periodType as 'daily' | 'weekend' | 'weekly' | 'monthly' | 'once' | 'holiday',
        holidaySkip: 0
      }
    default:
      return { databasePeriodType: 'daily', holidaySkip: 0 }
  }
}

// 验证周期类型是否有效
function isValidPeriodType(periodType: string): boolean {
  const validTypes = ['daily', 'workday_skip', 'workday_no_skip', 'weekend', 'weekly', 'monthly', 'once', 'holiday']
  return validTypes.includes(periodType)
}

// 从数据库值映射回UI周期选项
function mapDatabaseToPeriodOption(databasePeriodType: string, holidaySkip: number): 'daily' | 'workday_skip' | 'workday_no_skip' | 'weekend' | 'weekly' | 'monthly' | 'once' | 'holiday' {
  if (databasePeriodType === 'workday') {
    return holidaySkip === 1 ? 'workday_skip' : 'workday_no_skip'
  }
  return databasePeriodType as 'daily' | 'weekend' | 'weekly' | 'monthly' | 'once' | 'holiday'
}
</script>

<template>
  <div class="habit-list">
    <!-- 添加习惯按钮 -->
    <button class="add-btn" @click="showAddModal = true">
      + 添加习惯
    </button>

    <!-- 空状态 - 仅当没有任何习惯时显示 -->
    <div v-if="habits.length === 0" class="empty-state">
      暂无习惯，点击上方按钮添加
    </div>

    <!-- 未完成习惯列表 -->
    <div v-if="activeHabits.length > 0" class="section-title">
      待完成习惯 ({{ activeHabits.length }})
    </div>
    
    <div v-for="habit in activeHabits" :key="habit.id" :class="['habit-item', { 'checked': isChecked(habit.id!) }]">
      <!-- 习惯信息 -->
      <div class="habit-info">
        <div class="habit-name">{{ habit.name }}</div>
        <div class="habit-meta">
          <span class="period">{{ formatPeriod(habit) }}</span>
          <span v-if="habit.reminder_time" class="reminder">提醒 {{ habit.reminder_time }}</span>
          <span v-if="shouldShowHolidaySkipTag(habit)" class="holiday-tag">节假日不提醒</span>
          <!-- 显示今日打卡状态 -->
          <span v-if="isChecked(habit.id!)" class="checked-status">✓ 今日已打卡</span>
        </div>
      </div>

      <!-- 连续打卡天数 -->
      <div class="streak-col">
        <span v-if="getStreak(habit.id!) > 0" class="streak">
          已连续 {{ getStreak(habit.id!) }} 天
        </span>
      </div>

      <!-- 打卡按钮 -->
      <div class="check-col">
        <button 
          v-if="!isChecked(habit.id!)"
          class="check-btn"
          @click="handleCheck(habit.id!)"
        >
          +
        </button>
        <button 
          v-else
          class="checked-btn"
          @click="handleUncheck(habit.id!)"
        >
          ✓
        </button>
      </div>

      <!-- 编辑按钮 -->
      <button class="edit-btn" @click="openEditHabit(habit)">
        ✏️
      </button>

      <!-- 删除按钮 -->
      <button class="delete-btn" @click="handleDelete(habit.id!)">
        🗑️
      </button>
    </div>

    <!-- 已完成习惯栏 -->
    <div v-if="showCompletedHabitsSetting && completedHabits.length > 0" class="completed-section">
      <div class="completed-header" @click="showCompletedHabits = !showCompletedHabits">
        <span class="completed-title">
          已完成习惯 ({{ completedHabits.length }})
        </span>
        <span class="expand-icon">{{ showCompletedHabits ? '▼' : '▶' }}</span>
      </div>
      
      <div v-if="showCompletedHabits" class="completed-list">
        <div v-for="habit in completedHabits" :key="habit.id" class="habit-item completed">
          <!-- 习惯信息 -->
          <div class="habit-info">
            <div class="habit-name completed-name">{{ habit.name }}</div>
            <div class="habit-meta">
              <span class="period">{{ formatPeriod(habit) }}</span>
              <span class="completed-badge">✓ 已完成</span>
            </div>
          </div>

          <!-- 连续打卡天数 -->
          <div class="streak-col">
            <span v-if="getStreak(habit.id!) > 0" class="streak">
              总打卡 {{ getStreak(habit.id!) }} 次
            </span>
          </div>

          <!-- 删除按钮 -->
          <button class="delete-btn" @click="handleDelete(habit.id!)">
            🗑️
          </button>
        </div>
      </div>
    </div>

    <!-- 添加习惯弹窗 -->
    <div v-if="showAddModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>添加习惯</h3>
          <button class="close-btn" @click="closeModal">✕</button>
        </div>

        <div class="modal-body">
            <!-- 名称 -->
            <div class="form-group">
              <label>习惯名称</label>
              <input 
                type="text" 
                v-model="newHabit.name"
                placeholder="如：晨跑、喝水"
              />
            </div>

            <!-- 周期类型 -->
            <div class="form-group">
              <label>周期</label>
              <div class="period-options-grid">
                <div 
                  v-for="option in periodOptions" 
                  :key="option.id"
                  :class="['period-option', { active: newHabit.period_type === option.value }]"
                  @click="selectPeriodOption(option)"
                >
                  <div class="period-option-label">{{ option.label }}</div>
                  <div v-if="option.description" class="period-option-desc">{{ option.description }}</div>
                </div>
              </div>
            </div>

            <!-- 周几选择 -->
            <div v-if="newHabit.period_type === 'weekly'" class="form-group">
              <label>选择周几</label>
              <div class="week-days">
                <button 
                  v-for="(name, i) in weekDayNames" 
                  :key="i"
                  :class="['day-btn', { active: selectedWeekDays.includes(i + 1) }]"
                  @click="toggleWeekDay(i + 1)"
                >
                  {{ name }}
                </button>
              </div>
            </div>

            <!-- 月几号选择 -->
            <div v-if="newHabit.period_type === 'monthly'" class="form-group">
              <label>选择日期</label>
              <div class="month-days">
                <button 
                  v-for="i in 31" 
                  :key="i"
                  :class="['day-btn', { active: selectedMonthDays.includes(i) }]"
                  @click="toggleMonthDay(i)"
                >
                  {{ i }}
                </button>
              </div>
            </div>

            <!-- 提醒时间 -->
            <div class="form-group">
              <label>提醒时间（可选）</label>
              <input 
                type="time" 
                v-model="newHabit.reminder_time"
              />
            </div>
        </div>

        <div class="modal-footer">
          <button class="cancel-btn" @click="closeModal">取消</button>
          <button class="save-btn" @click="saveHabit">保存</button>
        </div>
      </div>
    </div>
  </div>

  <!-- 编辑习惯弹窗 -->
  <div v-if="showEditModal" class="modal-overlay" @click.self="closeEditModal">
    <div class="modal-content">
      <div class="modal-header">
        <h3>编辑习惯</h3>
        <button class="close-btn" @click="closeEditModal">✕</button>
      </div>

      <div class="modal-body">
        <!-- 名称 -->
        <div class="form-group">
          <label>习惯名称</label>
          <input 
            type="text" 
            v-model="editHabit.name"
            placeholder="如：晨跑、喝水"
          />
        </div>

        <!-- 周期类型 -->
        <div class="form-group">
          <label>周期</label>
          <div class="period-options-grid">
            <div 
              v-for="option in periodOptions" 
              :key="option.id"
              :class="['period-option', { active: editHabit.period_type === option.value }]"
              @click="selectEditPeriodOption(option)"
            >
              <div class="period-option-label">{{ option.label }}</div>
              <div v-if="option.description" class="period-option-desc">{{ option.description }}</div>
            </div>
          </div>
        </div>

        <!-- 周几选择 -->
        <div v-if="editHabit.period_type === 'weekly'" class="form-group">
          <label>选择周几</label>
          <div class="week-days">
            <button 
              v-for="(name, i) in weekDayNames" 
              :key="i"
              :class="['day-btn', { active: selectedWeekDays.includes(i + 1) }]"
              @click="toggleWeekDay(i + 1)"
            >
              {{ name }}
            </button>
          </div>
        </div>

        <!-- 月几号选择 -->
        <div v-if="editHabit.period_type === 'monthly'" class="form-group">
          <label>选择日期</label>
          <div class="month-days">
            <button 
              v-for="i in 31" 
              :key="i"
              :class="['day-btn', { active: selectedMonthDays.includes(i) }]"
              @click="toggleMonthDay(i)"
            >
              {{ i }}
            </button>
          </div>
        </div>

        <!-- 提醒时间 -->
        <div class="form-group">
          <label>提醒时间（可选）</label>
          <input 
            type="time" 
            v-model="editHabit.reminder_time"
          />
        </div>
      </div>

      <div class="modal-footer">
        <button class="cancel-btn" @click="closeEditModal">取消</button>
        <button class="save-btn" @click="saveEditHabit">保存</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.habit-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-card-gap);
}

/* 添加按钮 */
.add-btn {
  padding: var(--spacing-card-padding);
  border: 2px solid var(--primary-color);
  background: transparent;
  color: var(--primary-color);
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-card-title);
  border-radius: var(--radius-card);
  cursor: pointer;
  transition: all 0.2s ease;
}

.add-btn:hover {
  background: rgba(255, 140, 66, 0.1);
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 40px var(--spacing-large);
  color: var(--text-secondary);
  font-size: var(--font-size-body);
}

/* 章节标题 */
.section-title {
  font-size: var(--font-size-body);
  font-weight: 600;
  color: var(--text-primary);
  padding: var(--spacing-small) 0;
  border-bottom: 1px solid var(--border-color);
  margin-bottom: var(--spacing-medium);
}

/* 习惯卡片 */
.habit-item {
  background: var(--card-bg);
  border-radius: var(--radius-card);
  padding: var(--spacing-card-padding);
  box-shadow: var(--shadow-card);
  display: flex;
  align-items: center;
  gap: var(--spacing-medium);
  transition: all 0.2s ease;
}

/* 已打卡的习惯样式（未完成但今日已打卡） */
.habit-item.checked {
  opacity: 0.85;
  border-left: 3px solid #52c41a;
}

/* 已完成的习惯样式（一次性习惯打卡后） */
.habit-item.completed {
  opacity: 0.7;
  background: linear-gradient(135deg, rgba(240, 240, 240, 0.5), rgba(255, 255, 255, 0.5));
}

[data-theme="dark"] .habit-item.completed {
  background: linear-gradient(135deg, rgba(50, 50, 50, 0.5), rgba(40, 40, 40, 0.5));
}

/* 已完成习惯栏样式 */
.completed-section {
  margin-top: var(--spacing-large);
  border-top: 2px solid var(--border-color);
  padding-top: var(--spacing-medium);
  position: relative;
}

.completed-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-medium);
  cursor: pointer;
  user-select: none;
  border-radius: var(--radius-card);
  transition: background 0.2s ease;
  position: relative;
  z-index: 10;
  /* 确保点击事件能够触发 */
  pointer-events: auto;
}

.completed-header:hover {
  background: rgba(0, 0, 0, 0.05);
}

[data-theme="dark"] .completed-header:hover {
  background: rgba(255, 255, 255, 0.05);
}

.completed-header:active {
  background: rgba(0, 0, 0, 0.1);
}

[data-theme="dark"] .completed-header:active {
  background: rgba(255, 255, 255, 0.1);
}

.completed-title {
  font-size: var(--font-size-body);
  font-weight: 600;
  color: var(--text-secondary);
}

.expand-icon {
  font-size: var(--font-size-hint);
  color: var(--text-hint);
  transition: transform 0.2s ease;
}

.completed-list {
  margin-top: var(--spacing-small);
}

/* 已完成习惯的名称样式 */
.completed-name {
  text-decoration: line-through;
  color: var(--text-secondary);
}

/* 已完成徽章 */
.completed-badge {
  color: #52c41a;
  font-weight: 500;
}

[data-theme="dark"] .completed-badge {
  color: #73d13d;
}

/* 已打卡状态标签 */
.checked-status {
  color: #52c41a !important;
  font-weight: 500;
}

[data-theme="dark"] .checked-status {
  color: #73d13d !important;
}

/* 习惯信息 */
.habit-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.habit-name {
  font-size: var(--font-size-card-title);
  font-weight: var(--font-weight-card-title);
  color: var(--text-primary);
}

.habit-meta {
  display: flex;
  gap: var(--spacing-small);
  font-size: var(--font-size-hint);
  color: var(--text-hint);
}

/* 连续打卡天数 */
.streak-col {
  min-width: 80px;
  text-align: right;
}

.streak {
  font-size: var(--font-size-hint);
  color: #52c41a;
}

[data-theme="dark"] .streak {
  color: #73d13d;
}

/* 打卡按钮 */
.check-col {
  min-width: 88px;
}

.check-btn {
  width: 44px;
  height: 44px;
  border: none;
  background: var(--primary-color);
  color: #fff;
  font-size: var(--font-size-hint);
  font-weight: var(--font-weight-card-title);
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.check-btn:hover {
  transform: scale(1.1);
}

.checked-btn {
  width: 88px;
  height: 32px;
  border: 1px solid var(--border-color);
  background: var(--bg-color);
  color: var(--text-secondary);
  font-size: var(--font-size-hint);
  font-weight: var(--font-weight-card-title);
  border-radius: var(--radius-button);
  cursor: pointer;
  transition: all 0.2s ease;
}

/* 编辑按钮 */
.edit-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  color: var(--primary-color);
  font-size: 16px;
  cursor: pointer;
  opacity: 0.8;
  transition: all 0.2s ease;
  border-radius: var(--radius-button);
  display: flex;
  align-items: center;
  justify-content: center;
}

.edit-btn:hover {
  opacity: 1;
  background: rgba(255, 140, 66, 0.1);
}

/* 删除按钮 */
.delete-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 16px;
  cursor: pointer;
  opacity: 0.6;
  transition: opacity 0.2s ease;
  border-radius: var(--radius-button);
  display: flex;
  align-items: center;
  justify-content: center;
}

.delete-btn:hover {
  opacity: 1;
  background: var(--bg-color);
}

/* 弹窗 */
.modal-overlay {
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
}

.modal-content {
  width: 90%;
  max-width: 400px;
  background: var(--card-bg);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-modal);
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-card-padding);
  border-bottom: 1px solid var(--border-color);
}

.modal-header h3 {
  font-size: var(--font-size-card-title);
  font-weight: var(--font-weight-card-title);
  color: var(--text-primary);
  margin: 0;
}

.close-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 20px;
  cursor: pointer;
  border-radius: var(--radius-button);
}

.close-btn:hover {
  background: var(--bg-color);
}

.modal-body {
  padding: var(--spacing-card-padding);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-medium);
  flex: 1;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--border-color) transparent;
}

.modal-body::-webkit-scrollbar {
  width: 6px;
}

.modal-body::-webkit-scrollbar-track {
  background: transparent;
}

.modal-body::-webkit-scrollbar-thumb {
  background-color: var(--border-color);
  border-radius: 3px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-small);
}

.form-group label {
  font-size: var(--font-size-hint);
  color: var(--text-hint);
}

.form-group input {
  height: 40px;
  padding: 0 var(--spacing-medium);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-input);
  font-size: var(--font-size-body);
  background: var(--input-bg);
  color: var(--text-primary);
  outline: none;
}

.form-group input:focus {
  border-color: var(--primary-color);
}

/* 周期选项 */
.period-options {
  display: flex;
  gap: var(--spacing-small);
}

.period-btn {
  flex: 1;
  height: 32px;
  padding: 0 var(--spacing-small);
  border: 1px solid var(--border-color);
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--font-size-body);
  border-radius: var(--radius-button);
  cursor: pointer;
  transition: all 0.2s ease;
}

.period-btn.active {
  border-color: var(--primary-color);
  background: rgba(255, 140, 66, 0.1);
  color: var(--primary-color);
}

/* 周期选项网格 */
.period-options-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--spacing-medium);
}

.period-option {
  padding: var(--spacing-medium);
  border: 1px solid var(--border-color);
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--font-size-body);
  border-radius: var(--radius-button);
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: left;
}

.period-option:hover {
  border-color: var(--primary-color);
  background: rgba(255, 140, 66, 0.05);
}

.period-option.active {
  border-color: var(--primary-color);
  background: rgba(255, 140, 66, 0.1);
  color: var(--primary-color);
}

.period-option-label {
  font-weight: var(--font-weight-card-title);
  margin-bottom: 4px;
}

.period-option-desc {
  font-size: var(--font-size-hint);
  color: var(--text-hint);
}

/* 周几选择 */
.week-days {
  display: flex;
  gap: 6px;
}

.day-btn {
  padding: 8px 12px;
  border: 1px solid var(--border-color);
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--font-size-tag);
  border-radius: var(--radius-button);
  cursor: pointer;
  transition: all 0.2s ease;
}

.day-btn.active {
  border-color: var(--primary-color);
  background: var(--primary-color);
  color: #fff;
}

/* 月几号选择 */
.holiday-tag {
  font-size: var(--font-size-hint);
  color: #1890ff;
  padding: 2px 6px;
  background: #e6f7ff;
  border-radius: var(--radius-tag);
}

[data-theme="dark"] .holiday-tag {
  color: #4a9eff;
  background: rgba(24, 144, 255, 0.2);
}

.holiday-btn {
  background: #fff7e6;
  border-color: #ff8c42;
  color: #ff8c42;
}

[data-theme="dark"] .holiday-btn {
  background: rgba(255, 140, 66, 0.1);
}

.holiday-btn.active {
  background: #ff8c42;
  border-color: #ff8c42;
  color: #fff;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: var(--spacing-small);
  font-size: var(--font-size-hint);
  color: var(--text-secondary);
  cursor: pointer;
}

.checkbox-label input[type="checkbox"] {
  width: 16px;
  height: 16px;
  cursor: pointer;
}

.holiday-skip-hint {
  font-size: var(--font-size-hint);
  color: var(--text-hint);
  margin-top: var(--spacing-small);
  line-height: 1.4;
}

.month-days {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.modal-footer {
  display: flex;
  gap: var(--spacing-medium);
  padding: var(--spacing-card-padding);
  border-top: 1px solid var(--border-color);
  background: var(--card-bg);
}

.cancel-btn {
  flex: 1;
  height: 40px;
  padding: 0 var(--spacing-medium);
  border: 1px solid var(--border-color);
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--font-size-body);
  border-radius: var(--radius-input);
  cursor: pointer;
  transition: background 0.2s ease;
}

.cancel-btn:hover {
  background: var(--bg-color);
}

.save-btn {
  flex: 1;
  height: 40px;
  padding: 0 var(--spacing-medium);
  border: none;
  background: var(--primary-color);
  color: #fff;
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-card-title);
  border-radius: var(--radius-input);
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.save-btn:hover {
  opacity: 0.9;
}
</style>