<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import type { DeletedItem } from '@/db/schema'
import { 
  getDeletedItems, 
  restoreDeletedItem, 
  permanentDeleteDeletedItem, 
  clearDeletedItems,
  cleanupExpiredDeletedItems
} from '@/db/operations'

// Props
const props = defineProps<{
  board: 'work' | 'life'  // 板块类型
  visible: boolean        // 是否显示
}>()

// Emits
const emit = defineEmits<{
  (e: 'close'): void       // 关闭回收站
  (e: 'restored'): void    // 恢复成功
  (e: 'deleted'): void     // 删除成功
}>()

// 回收站内容
const deletedItems = ref<DeletedItem[]>([])
const loading = ref(false)

// 类型标签颜色映射
const typeColors: Record<string, string> = {
  record: '#007aff',     // 工作记录 - 蓝色
  expense: '#ff9500',    // 记账条目 - 橙色
  habit: '#34c759'       // 习惯 - 绿色
}

// 类型名称映射
const typeNames: Record<string, string> = {
  record: '工作记录',
  expense: '记账条目',
  habit: '习惯'
}

// 加载回收站内容
async function loadDeletedItems() {
  loading.value = true
  try {
    // 先清理过期项目
    cleanupExpiredDeletedItems()
    
    // 加载指定板块的回收站内容
    deletedItems.value = getDeletedItems(props.board)
  } catch (error) {
    console.error('[回收站] 加载失败:', error)
  } finally {
    loading.value = false
  }
}

// 监听 visible 变化，自动加载内容
watch(() => props.visible, (newVal) => {
  if (newVal) {
    loadDeletedItems()
  }
})

// 组件挂载时加载内容
onMounted(() => {
  if (props.visible) {
    loadDeletedItems()
  }
})

// 格式化删除时间
function formatDeletedTime(deletedAt: string): string {
  const date = new Date(deletedAt)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}`
}

// 获取内容摘要
function getContentSummary(item: DeletedItem): string {
  try {
    const content = JSON.parse(item.content)
    
    if (item.type === 'record') {
      // 工作记录：显示内容
      return content.content_raw || '无内容'
    } else if (item.type === 'expense') {
      // 记账条目：显示金额和分类
      const amount = content.amount || 0
      const typeText = content.expense_type === 'income' ? '收入' : '支出'
      const category = content.category || content.tags?.[0] || '其他'
      return `${typeText} ¥${amount.toFixed(2)} - ${category}`
    } else if (item.type === 'habit') {
      // 习惯：显示名称和周期
      const name = content.name || '无名称'
      const periodNames: Record<string, string> = {
        daily: '每日',
        weekly: '每周',
        monthly: '每月',
        once: '一次性',
        workday: '工作日',
        weekend: '周末',
        holiday: '节假日'
      }
      const period = periodNames[content.period_type] || content.period_type
      return `${name} (${period})`
    }
    
    return '未知内容'
  } catch (error) {
    return '内容解析失败'
  }
}

// 恢复项目
async function handleRestore(id: number) {
  if (!confirm('确定要恢复此项目吗？')) return
  
  try {
    const success = restoreDeletedItem(id)
    if (success) {
      // 从列表中移除
      deletedItems.value = deletedItems.value.filter(item => item.id !== id)
      emit('restored')
      alert('恢复成功！')
    } else {
      alert('恢复失败！')
    }
  } catch (error) {
    console.error('[回收站] 恢复失败:', error)
    alert('恢复失败！')
  }
}

// 彻底删除项目
async function handlePermanentDelete(id: number) {
  if (!confirm('确定要永久删除此项目吗？此操作不可恢复。')) return
  
  try {
    const success = permanentDeleteDeletedItem(id)
    if (success) {
      // 从列表中移除
      deletedItems.value = deletedItems.value.filter(item => item.id !== id)
      emit('deleted')
      alert('已彻底删除！')
    } else {
      alert('删除失败！')
    }
  } catch (error) {
    console.error('[回收站] 删除失败:', error)
    alert('删除失败！')
  }
}

// 清空回收站
async function handleClearAll() {
  if (deletedItems.value.length === 0) {
    alert('回收站为空！')
    return
  }
  
  if (!confirm('确定要清空所有回收站内容吗？此操作不可恢复。')) return
  
  try {
    const success = clearDeletedItems(props.board)
    if (success) {
      deletedItems.value = []
      emit('deleted')
      alert('回收站已清空！')
    } else {
      alert('清空失败！')
    }
  } catch (error) {
    console.error('[回收站] 清空失败:', error)
    alert('清空失败！')
  }
}

// 关闭回收站
function handleClose() {
  emit('close')
}

// 是否为空
const isEmpty = computed(() => deletedItems.value.length === 0)
</script>

<template>
  <!-- 回收站模态框 -->
  <Transition name="slide">
    <div v-if="visible" class="deleted-items-panel">
      <!-- 顶部导航栏 -->
      <div class="panel-header">
        <h2 class="panel-title">回收站</h2>
        <button class="close-btn" @click="handleClose" title="关闭">
          ✕
        </button>
      </div>
      
      <!-- 内容区域 -->
      <div class="panel-content">
        <!-- 加载状态 -->
        <div v-if="loading" class="loading-state">
          <div class="loading-spinner"></div>
          <p>加载中...</p>
        </div>
        
        <!-- 空状态 -->
        <div v-else-if="isEmpty" class="empty-state">
          <div class="empty-icon">🗑️</div>
          <p class="empty-text">回收站为空</p>
        </div>
        
        <!-- 内容列表 -->
        <div v-else class="items-list">
          <div 
            v-for="item in deletedItems" 
            :key="item.id" 
            class="deleted-item-card"
          >
            <!-- 类型标签 -->
            <span 
              class="type-tag" 
              :style="{ backgroundColor: typeColors[item.type] || '#999' }"
            >
              {{ typeNames[item.type] || item.type }}
            </span>
            
            <!-- 删除时间 -->
            <span class="deleted-time">
              {{ formatDeletedTime(item.deleted_at) }}
            </span>
            
            <!-- 内容摘要 -->
            <div class="content-summary">
              {{ getContentSummary(item) }}
            </div>
            
            <!-- 操作按钮 -->
            <div class="action-buttons">
              <button 
                class="restore-btn" 
                @click="handleRestore(item.id!)"
                title="恢复"
              >
                恢复
              </button>
              <button 
                class="delete-btn" 
                @click="handlePermanentDelete(item.id!)"
                title="彻底删除"
              >
                彻底删除
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 底部操作栏 -->
      <div class="panel-footer">
        <button 
          class="clear-btn" 
          @click="handleClearAll"
          :disabled="isEmpty"
        >
          清空回收站
        </button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.deleted-items-panel {
  position: fixed;
  top: 0;
  right: 0;
  width: 70%;
  min-width: 400px;
  max-width: 800px;
  height: 100vh;
  background: var(--bg-color);
  border-left: 1px solid var(--border-color);
  z-index: 1000;
  display: flex;
  flex-direction: column;
  box-shadow: -4px 0 16px rgba(0, 0, 0, 0.2);
}

/* 顶部导航栏 */
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background: var(--card-bg);
  border-bottom: 1px solid var(--border-color);
}

.panel-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
}

.close-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: var(--radius-button);
  background: var(--border-color);
  color: var(--text-primary);
  font-size: 18px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  background: var(--primary-color);
  color: #ffffff;
}

/* 内容区域 */
.panel-content {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

/* 加载状态 */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: var(--text-secondary);
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid var(--border-color);
  border-top-color: var(--primary-color);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
}

.empty-icon {
  font-size: 64px;
  color: var(--text-hint);
  opacity: 0.5;
}

.empty-text {
  font-size: 16px;
  color: var(--text-secondary);
  margin-top: 16px;
}

/* 内容列表 */
.items-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.deleted-item-card {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-tag);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.type-tag {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 8px;
  font-size: 12px;
  color: #ffffff;
  font-weight: 500;
}

.deleted-time {
  font-size: 12px;
  color: var(--text-hint);
}

.content-summary {
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.5;
  /* 最多显示两行，超出部分用省略号 */
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
}

.action-buttons {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.restore-btn {
  padding: 8px 16px;
  border: none;
  border-radius: var(--radius-button);
  background: var(--primary-color);
  color: #ffffff;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.restore-btn:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

.delete-btn {
  padding: 8px 16px;
  border: none;
  border-radius: var(--radius-button);
  background: #ff3b30;
  color: #ffffff;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.delete-btn:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

/* 底部操作栏 */
.panel-footer {
  padding: 16px 20px;
  background: var(--card-bg);
  border-top: 1px solid var(--border-color);
  display: flex;
  justify-content: center;
}

.clear-btn {
  padding: 12px 24px;
  border: none;
  border-radius: var(--radius-button);
  background: #ff3b30;
  color: #ffffff;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.clear-btn:hover:not(:disabled) {
  opacity: 0.9;
  transform: translateY(-1px);
}

.clear-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 滑入滑出动画 */
.slide-enter-active {
  animation: slideIn 0.3s ease-out;
}

.slide-leave-active {
  animation: slideOut 0.3s ease-in;
}

@keyframes slideIn {
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

@keyframes slideOut {
  from {
    transform: translateX(0);
    opacity: 1;
  }
  to {
    transform: translateX(100%);
    opacity: 0;
  }
}

/* 移动端适配 */
@media (max-width: 480px) {
  .deleted-items-panel {
    width: 100%;
    min-width: 100%;
    max-width: 100%;
  }
}
</style>