/**
 * Pinia 状态管理 - 记录相关
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Record } from '@/db/schema'
import { insertRecord, getRecordsByDate, updateRecord, deleteRecord, getTodayDateString, toggleRecordCompleted } from '@/db/operations'

export const useRecordStore = defineStore('record', () => {
  // 状态
  const records = ref<Record[]>([])
  const currentBoard = ref<'work' | 'life'>('work')
  const currentDate = ref<string>(getTodayDateString())
  const isLoading = ref(false)

  // 计算属性 - 普通记录（不包含记账记录）
  const filteredRecords = computed(() => {
    console.log('[filteredRecords] 计算过滤记录, 当前板块:', currentBoard.value, '总记录数:', records.value.length)
    // 过滤掉有 expense_type 的记录，确保记账记录不会出现在记录列表中
    const filtered = records.value.filter(r => r.board === currentBoard.value && r.status === 'active' && !r.expense_type)
    console.log('[filteredRecords] 过滤结果:', filtered.length, '条')
    return filtered
  })

  // 动作
  function loadRecords() {
    console.log('[loadRecords] 开始加载记录')
    isLoading.value = true
    try {
      const allRecords = getRecordsByDate()
      records.value = allRecords
      console.log('[loadRecords] 加载完成, 记录数:', records.value.length)
    } catch (e) {
      console.error('[loadRecords] 加载失败:', e)
    } finally {
      isLoading.value = false
    }
  }

  function addRecord(content: string, tags: string[] = []) {
    console.log('[addRecord] 添加记录:', { content, tags, board: currentBoard.value })
    
    // category 取 tags 数组的第一个值，若无则为 '其他'
    const category = tags.length > 0 ? tags[0] : '其他'
    
    const insertData = {
      board: currentBoard.value,
      content_raw: content.trim(),
      category,
      tags
    }

    const id = insertRecord(insertData)
    if (id) {
      console.log('[addRecord] 插入成功, ID:', id, '重新加载记录')
      // 重新加载记录
      loadRecords()
      return id
    }
    console.error('[addRecord] 插入失败')
    return null
  }

  function updateRecordById(id: number, updates: Partial<Omit<Record, 'id' | 'created_at'>>) {
    const success = updateRecord(id, updates)
    if (success) {
      loadRecords()
    }
    return success
  }

  function deleteRecordById(id: number) {
    const success = deleteRecord(id)
    if (success) {
      loadRecords()
    }
    return success
  }

  function setCurrentBoard(board: 'work' | 'life') {
    console.log('[setCurrentBoard] 设置板块:', board)
    currentBoard.value = board
  }

  function setCurrentDate(date: string) {
    currentDate.value = date
    loadRecords()
  }

  function toggleRecordCompletedById(id: number) {
    const success = toggleRecordCompleted(id)
    if (success) {
      loadRecords()
    }
    return success
  }

  return {
    // 状态
    records,
    currentBoard,
    currentDate,
    isLoading,
    // 计算属性
    filteredRecords,
    // 动作
    loadRecords,
    addRecord,
    updateRecord: updateRecordById,
    deleteRecord: deleteRecordById,
    setCurrentBoard,
    setCurrentDate,
    toggleRecordCompleted: toggleRecordCompletedById
  }
})