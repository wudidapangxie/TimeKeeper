<script setup lang="ts">
import { ref, computed } from 'vue'
import { insertExpense, getTagsByBoard } from '@/db/operations'
import { EXPENSE_SYSTEM_TAGS } from '@/db/schema'

const emit = defineEmits<{
  saved: []
}>()

// 是否显示模态框
const showModal = ref(false)

// 金额
const amount = ref<string>('')
// 收入/支出类型
const expenseType = ref<'expense' | 'income'>('expense')
// 币种
const currency = ref<string>('CNY')
// 用途/描述
const description = ref<string>('')
// 分类标签
const selectedTag = ref<string>('餐饮')
// 自定义标签
const customTags = ref<string[]>([])
// 显示自定义标签输入
const showCustomInput = ref(false)
const customTagInput = ref<string>('')

// 语音输入状态
const isRecording = ref(false)

// 币种选项
const currencies = ['CNY', 'USD', 'EUR', 'JPY']

// 币种符号
const currencySymbols: Record<string, string> = {
  CNY: '¥',
  USD: '$',
  EUR: '€',
  JPY: '¥'
}

// 获取生活板块标签
const availableTags = computed(() => {
  const dbTags = getTagsByBoard('life').map((t: { name: string }) => t.name)
  // 合并系统预设标签和数据库标签
  const allTags: string[] = [...EXPENSE_SYSTEM_TAGS]
  dbTags.forEach((tag: string) => {
    if (!allTags.includes(tag)) {
      allTags.push(tag)
    }
  })
  return allTags
})

// 打开模态框
function openModal() {
  showModal.value = true
}

// 关闭模态框
function closeModal() {
  showModal.value = false
  resetForm()
}

// 添加自定义标签
function addCustomTag() {
  if (customTagInput.value.trim() && !customTags.value.includes(customTagInput.value.trim())) {
    customTags.value.push(customTagInput.value.trim())
    selectedTag.value = customTagInput.value.trim()
  }
  customTagInput.value = ''
  showCustomInput.value = false
}

// 保存记账
function saveExpense() {
  const amountNum = parseFloat(amount.value)
  if (!amount.value || amountNum <= 0) {
    alert('请输入有效金额')
    return
  }

  const tag = selectedTag.value || customTags.value[0] || '其他'
  
  insertExpense({
    amount: amountNum,
    currency: currency.value,
    expense_type: expenseType.value,
    content_raw: description.value || tag,
    tags: [tag],
    category: tag
  })

  // 重置表单
  resetForm()
  closeModal()
  
  emit('saved')
}

// 重置表单
function resetForm() {
  amount.value = ''
  description.value = ''
  selectedTag.value = '餐饮'
  customTags.value = []
  expenseType.value = 'expense'
  showCustomInput.value = false
  customTagInput.value = ''
}

// 格式化金额显示
function formatDisplayAmount(): string {
  const num = parseFloat(amount.value)
  if (!amount.value || isNaN(num)) return ''
  return `${expenseType.value === 'expense' ? '-' : '+'}${currencySymbols[currency.value]}${num.toFixed(2)}`
}

// 语音输入切换
function toggleVoiceInput() {
  isRecording.value = !isRecording.value
  // TODO: 实现实际的语音识别功能
  if (isRecording.value) {
    console.log('开始语音输入...')
  } else {
    console.log('停止语音输入')
  }
}

// 图片导入
function handleImageImport() {
  // TODO: 实现实际的图片识别功能
  console.log('打开图片导入...')
  // 创建一个隐藏的文件输入框
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.capture = 'environment'
  input.onchange = (e) => {
    const file = (e.target as HTMLInputElement).files?.[0]
    if (file) {
      console.log('选择了图片:', file.name)
      // 这里可以添加图片识别逻辑
    }
  }
  input.click()
}
</script>

<template>
  <div class="expense-input">
    <!-- 默认简洁视图：金额输入框 + 快捷按钮 -->
    <div class="quick-input">
      <!-- 金额输入框 -->
      <button class="amount-quick-btn" @click="openModal">
        <span class="amount-symbol" :class="expenseType">
          {{ expenseType === 'expense' ? '-' : '+' }}{{ currencySymbols[currency] }}
        </span>
        <span class="amount-placeholder">输入金额</span>
      </button>

      <!-- 快捷按钮 -->
      <div class="quick-actions">
        <!-- 语音输入按钮 -->
        <button 
          class="quick-btn voice-btn"
          :class="{ recording: isRecording }"
          @click="toggleVoiceInput"
          title="语音输入"
        >
          🎤
        </button>
        
        <!-- 图片导入按钮 -->
        <button 
          class="quick-btn image-btn"
          @click="handleImageImport"
          title="图片导入"
        >
          📷
        </button>
      </div>
    </div>

    <!-- 记账模态框 -->
    <Teleport to="body">
      <div 
        v-if="showModal" 
        class="expense-modal-overlay"
        @click.self="closeModal"
      >
        <div class="expense-modal-content">
          <!-- 模态框头部 -->
          <div class="modal-header">
            <h3>新增记账</h3>
            <button class="close-btn" @click="closeModal">✕</button>
          </div>

          <!-- 模态框主体 -->
          <div class="modal-body">
            <!-- 金额显示 -->
            <div class="amount-display" :class="expenseType">
              {{ formatDisplayAmount() || '¥0.00' }}
            </div>

            <!-- 收入/支出切换 -->
            <div class="type-switch">
              <button 
                :class="['type-btn', 'expense', { active: expenseType === 'expense' }]"
                @click="expenseType = 'expense'"
              >
                支出
              </button>
              <button 
                :class="['type-btn', 'income', { active: expenseType === 'income' }]"
                @click="expenseType = 'income'"
              >
                收入
              </button>
            </div>

            <!-- 金额和币种输入 -->
            <div class="amount-input-row">
              <input 
                type="number" 
                v-model="amount"
                class="amount-input"
                placeholder="金额"
                step="0.01"
                min="0"
                autofocus
              />
              <select v-model="currency" class="currency-select">
                <option v-for="c in currencies" :key="c" :value="c">{{ c }}</option>
              </select>
            </div>

            <!-- 用途/描述 -->
            <input 
              type="text" 
              v-model="description"
              class="desc-input"
              placeholder="用途/描述（可选）"
            />

            <!-- 分类标签 -->
            <div class="tags-row">
              <div class="tags-label">分类：</div>
              <div class="tags-list">
                <button 
                  v-for="tag in availableTags" 
                  :key="tag"
                  :class="['tag-btn', { active: selectedTag === tag }]"
                  @click="selectedTag = tag"
                >
                  {{ tag }}
                </button>
                <!-- 自定义标签 -->
                <button 
                  v-for="tag in customTags" 
                  :key="tag"
                  :class="['tag-btn custom', { active: selectedTag === tag }]"
                  @click="selectedTag = tag"
                >
                  {{ tag }}
                </button>
                <!-- 添加自定义按钮 -->
                <button 
                  class="tag-btn add-btn"
                  @click="showCustomInput = true"
                >
                  +
                </button>
              </div>
            </div>

            <!-- 自定义标签输入 -->
            <div v-if="showCustomInput" class="custom-tag-input">
              <input 
                type="text" 
                v-model="customTagInput"
                placeholder="输入自定义标签"
                @keyup.enter="addCustomTag"
              />
              <button class="confirm-btn" @click="addCustomTag">确定</button>
              <button class="cancel-btn" @click="showCustomInput = false; customTagInput = ''">取消</button>
            </div>
          </div>

          <!-- 模态框底部 -->
          <div class="modal-footer">
            <button class="cancel-btn" @click="closeModal">取消</button>
            <button class="save-btn" @click="saveExpense">保存</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.expense-input {
  padding: var(--spacing-card-padding);
  background: var(--card-bg);
}

/* 简洁输入区域 */
.quick-input {
  display: flex;
  align-items: center;
  gap: var(--spacing-small);
}

.amount-quick-btn {
  flex: 1;
  height: 48px;
  padding: 0 var(--spacing-medium);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-input);
  background: var(--bg-color);
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: var(--spacing-small);
}

.amount-quick-btn:hover {
  border-color: var(--primary-color);
}

.amount-symbol {
  font-size: 18px;
  font-weight: 600;
}

.amount-symbol.expense {
  color: var(--expense-color, #ff4d4f);
}

.amount-symbol.income {
  color: var(--income-color, #52c41a);
}

.amount-placeholder {
  font-size: var(--font-size-body);
  color: var(--text-hint);
}

.quick-actions {
  display: flex;
  gap: var(--spacing-small);
}

.quick-btn {
  width: 48px;
  height: 48px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-input);
  background: var(--bg-color);
  font-size: 20px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.quick-btn:hover {
  border-color: var(--primary-color);
  background: var(--primary-color);
}

.quick-btn.recording {
  background: var(--expense-color, #ff4d4f);
  border-color: var(--expense-color, #ff4d4f);
  animation: pulse 1s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}
</style>

<!-- 模态框样式（非 scoped） -->
<style>
/* 模态框遮罩 */
.expense-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 9999;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

/* 模态框内容 */
.expense-modal-content {
  background: var(--card-bg);
  border-radius: var(--radius-card) var(--radius-card) 0 0;
  width: 100%;
  max-width: 500px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow-card);
  animation: slideUp 0.3s ease;
}

@keyframes slideUp {
  from {
    transform: translateY(100%);
  }
  to {
    transform: translateY(0);
  }
}

/* 模态框头部 */
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-card-padding);
  border-bottom: 1px solid var(--border-color);
  flex-shrink: 0;
}

.modal-header h3 {
  margin: 0;
  font-size: var(--font-size-card-title);
  color: var(--text-primary);
}

.modal-header .close-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 20px;
  cursor: pointer;
  border-radius: var(--radius-button);
  transition: background 0.2s ease;
}

.modal-header .close-btn:hover {
  background: var(--bg-color);
}

/* 模态框主体 */
.modal-body {
  flex: 1;
  padding: var(--spacing-card-padding);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-medium);
}

/* 金额显示 */
.amount-display {
  font-size: 36px;
  font-weight: 600;
  text-align: center;
  padding: var(--spacing-medium);
  border-radius: var(--radius-card);
  background: var(--bg-color);
}

.amount-display.expense {
  color: var(--expense-color, #ff4d4f);
}

.amount-display.income {
  color: var(--income-color, #52c41a);
}

/* 收入/支出切换 */
.type-switch {
  display: flex;
  gap: var(--spacing-small);
}

.type-btn {
  flex: 1;
  height: 36px;
  padding: 0 var(--spacing-medium);
  border: none;
  border-radius: var(--radius-button);
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-card-title);
  cursor: pointer;
  transition: all 0.2s ease;
}

.type-btn:not(.active) {
  background: var(--bg-color);
  color: var(--text-secondary);
}

.type-btn.active.expense {
  background: var(--expense-color, #ff4d4f);
  color: #ffffff;
}

.type-btn.active.income {
  background: var(--income-color, #52c41a);
  color: #ffffff;
}

/* 金额和币种输入 */
.amount-input-row {
  display: flex;
  gap: var(--spacing-small);
}

.amount-input {
  flex: 1;
  height: 44px;
  padding: 0 var(--spacing-medium);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-input);
  font-size: var(--font-size-card-title);
  background: var(--input-bg);
  color: var(--text-primary);
  outline: none;
  transition: border-color 0.2s ease;
}

.amount-input:focus {
  border-color: var(--primary-color);
}

.currency-select {
  height: 44px;
  padding: 0 var(--spacing-medium);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-input);
  font-size: var(--font-size-body);
  background: var(--input-bg);
  color: var(--text-primary);
  min-width: 80px;
  outline: none;
}

/* 用途/描述输入 */
.desc-input {
  height: 44px;
  padding: 0 var(--spacing-medium);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-input);
  font-size: var(--font-size-body);
  background: var(--input-bg);
  color: var(--text-primary);
  outline: none;
  transition: border-color 0.2s ease;
}

.desc-input:focus {
  border-color: var(--primary-color);
}

/* 分类标签 */
.tags-row {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-small);
}

.tags-label {
  font-size: var(--font-size-hint);
  color: var(--text-hint);
}

.tags-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag-btn {
  height: 32px;
  padding: 0 16px;
  border: 1px solid var(--border-color);
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--font-size-tag);
  font-weight: var(--font-weight-tag);
  border-radius: var(--radius-tag);
  cursor: pointer;
  transition: all 0.2s ease;
}

.tag-btn:hover {
  background: var(--bg-color);
}

.tag-btn.active {
  background: var(--primary-color);
  border-color: var(--primary-color);
  color: #ffffff;
}

.tag-btn.custom {
  border-color: var(--primary-color);
  background: var(--primary-color);
  color: #ffffff;
}

.tag-btn.add-btn {
  border-color: var(--primary-color);
  background: var(--primary-color);
  color: #ffffff;
  font-weight: bold;
}

.tag-btn.add-btn:hover {
  opacity: 0.85;
}

/* 自定义标签输入 */
.custom-tag-input {
  display: flex;
  gap: var(--spacing-small);
}

.custom-tag-input input {
  flex: 1;
  height: 40px;
  padding: 0 var(--spacing-medium);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-input);
  font-size: var(--font-size-body);
  background: var(--input-bg);
  color: var(--text-primary);
  outline: none;
}

.confirm-btn {
  height: 40px;
  padding: 0 var(--spacing-medium);
  border: none;
  border-radius: var(--radius-input);
  font-size: var(--font-size-body);
  cursor: pointer;
  transition: opacity 0.2s ease;
  background: var(--primary-color);
  color: #ffffff;
}

.confirm-btn:hover {
  opacity: 0.9;
}

.cancel-btn {
  height: 40px;
  padding: 0 var(--spacing-medium);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-input);
  font-size: var(--font-size-body);
  cursor: pointer;
  transition: background 0.2s ease;
  background: transparent;
  color: var(--text-secondary);
}

.cancel-btn:hover {
  background: var(--bg-color);
}

/* 模态框底部 */
.modal-footer {
  display: flex;
  gap: var(--spacing-small);
  padding: var(--spacing-card-padding);
  border-top: 1px solid var(--border-color);
  flex-shrink: 0;
}

.modal-footer .cancel-btn {
  flex: 1;
  height: 44px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-input);
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--font-size-body);
  cursor: pointer;
  transition: all 0.2s ease;
}

.modal-footer .cancel-btn:hover {
  background: var(--bg-color);
}

.modal-footer .save-btn {
  flex: 1;
  height: 44px;
  padding: 0 var(--spacing-medium);
  border: none;
  border-radius: var(--radius-input);
  font-size: var(--font-size-card-title);
  font-weight: var(--font-weight-card-title);
  cursor: pointer;
  transition: opacity 0.2s ease;
  background: var(--primary-color);
  color: #ffffff;
}

.modal-footer .save-btn:hover {
  opacity: 0.9;
}
</style>
