<script setup lang="ts">
import { deleteExpense } from '@/db/operations'
import type { Record as RecordType } from '@/db/schema'

defineProps<{
  records: RecordType[]
}>()

const emit = defineEmits<{
  delete: []
}>()

// 币种符号
const currencySymbols: Record<string, string> = {
  CNY: '¥',
  USD: '$',
  EUR: '€',
  JPY: '¥'
}

// 格式化金额
function formatAmount(record: RecordType): string {
  const symbol = currencySymbols[record.currency || 'CNY']
  const sign = record.expense_type === 'income' ? '+' : '-'
  const amount = record.amount || 0
  return `${sign}${symbol}${amount.toFixed(2)}`
}

// 格式化时间
function formatTime(dateStr: string): string {
  const date = new Date(dateStr)
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hour = date.getHours().toString().padStart(2, '0')
  const minute = date.getMinutes().toString().padStart(2, '0')
  return `${month}/${day} ${hour}:${minute}`
}

// 删除记账
function handleDelete(id: number) {
  if (confirm('确定删除这条记账记录吗？')) {
    deleteExpense(id)
    emit('delete')
  }
}
</script>

<template>
  <div class="expense-list">
    <!-- 空状态 -->
    <div v-if="records.length === 0" class="empty-state">
      暂无记账记录
    </div>

    <!-- 记账列表 -->
    <div v-for="record in records" :key="record.id" class="expense-item">
      <!-- 金额 -->
      <div class="amount-col" :class="record.expense_type">
        {{ formatAmount(record) }}
      </div>

      <!-- 内容 -->
      <div class="content-col">
        <div class="content-text">{{ record.content_raw }}</div>
        <div class="time-text">{{ formatTime(record.created_at) }}</div>
      </div>

      <!-- 标签 -->
      <div class="tags-col">
        <span v-for="tag in record.tags" :key="tag" class="tag">
          {{ tag }}
        </span>
      </div>

      <!-- 删除按钮 -->
      <button class="delete-btn" @click="handleDelete(record.id!)">
        🗑️
      </button>
    </div>
  </div>
</template>

<style scoped>
.expense-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 40px 20px;
  color: var(--text-secondary);
  font-size: 14px;
}

/* 记账项 */
.expense-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: var(--card-bg);
  border-radius: 8px;
  border: 1px solid var(--border-color);
}

/* 金额列 */
.amount-col {
  font-size: 18px;
  font-weight: 600;
  min-width: 80px;
}

.amount-col.expense {
  color: #ff4d4f;
}

.amount-col.income {
  color: #52c41a;
}

[data-theme="dark"] .amount-col.expense {
  color: #ff6b6b;
}

[data-theme="dark"] .amount-col.income {
  color: #73d13d;
}

/* 内容列 */
.content-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.content-text {
  font-size: 14px;
  color: var(--text-color);
}

.time-text {
  font-size: 12px;
  color: var(--text-secondary);
}

/* 标签列 */
.tags-col {
  display: flex;
  gap: 4px;
}

.tag {
  padding: 4px 8px;
  background: rgba(255, 140, 66, 0.1);
  color: #ff8c42;
  font-size: 12px;
  border-radius: 12px;
}

[data-theme="dark"] .tag {
  background: rgba(255, 170, 92, 0.1);
  color: #ffaa5c;
}

/* 删除按钮 */
.delete-btn {
  padding: 8px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 16px;
  cursor: pointer;
  opacity: 0.6;
  transition: opacity 0.2s;
}

.delete-btn:hover {
  opacity: 1;
}
</style>