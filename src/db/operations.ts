/**
 * 数据库 CRUD 操作
 */
import { getDatabase, saveDatabase } from './index'
import type { Record, Tag, Summary, Habit, DeletedItem, CharacterItem } from './schema'
import { isHoliday, isWorkday } from '@/services/holiday'

export function parseEventTime(text: string): string | null {
  const timeMatch1 = text.match(/(\d{1,2}):(\d{2})/)
  if (timeMatch1) {
    const hours = timeMatch1[1].padStart(2, '0')
    const minutes = timeMatch1[2]
    return `${hours}:${minutes}`
  }
  const timeMatch2 = text.match(/(\d{1,2})点(\d{1,2})分?/)
  if (timeMatch2) {
    const hours = timeMatch2[1].padStart(2, '0')
    const minutes = timeMatch2[2].padStart(2, '0')
    return `${hours}:${minutes}`
  }
  const timeMatch3 = text.match(/(\d{1,2})点(?!\d)/)
  if (timeMatch3) {
    const hours = timeMatch3[1].padStart(2, '0')
    return `${hours}:00`
  }
  return null
}

export function insertRecord(record: Omit<Record, 'id' | 'event_time' | 'status' | 'created_at' | 'updated_at' | 'completed'>): number | null {
  const db = getDatabase()
  if (!db) return null
  const now = new Date().toISOString()
  const eventTime = parseEventTime(record.content_raw)
  const stmt = db.prepare(`INSERT INTO records (board, content_raw, category, tags, event_time, status, completed, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  stmt.run([record.board, record.content_raw, record.category || '其他', JSON.stringify(record.tags || []), eventTime, 'active', 0, now, now])
  const result = db.exec('SELECT last_insert_rowid() as id')
  const id = result[0]?.values[0]?.[0] as number | null
  saveDatabase()
  return id
}

export function getRecordsByDate(board?: 'work' | 'life', date?: string): Record[] {
  const db = getDatabase()
  if (!db) return []
  let query = "SELECT * FROM records WHERE status = 'active'"
  const params: string[] = []
  if (board) { query += ' AND board = ?'; params.push(board) }
  if (date) { query += " AND date(created_at) = ?"; params.push(date) }
  query += ' ORDER BY created_at ASC'
  const result = db.exec(query, params)
  if (!result[0]) return []
  const columns = result[0].columns as string[]
  return result[0].values.map((row: unknown[]) => {
    const record: any = {}
    columns.forEach((col: string, i: number) => { record[col] = row[i] })
    record.tags = JSON.parse(record.tags ? String(record.tags) : '[]')
    return record as Record
  })
}

export function getRecordsByBoard(board: 'work' | 'life'): Record[] {
  const db = getDatabase()
  if (!db) return []
  const query = "SELECT * FROM records WHERE board = ? AND status = 'active' ORDER BY created_at DESC"
  const result = db.exec(query, [board])
  if (!result[0]) return []
  const columns = result[0].columns as string[]
  return result[0].values.map((row: unknown[]) => {
    const record: any = {}
    columns.forEach((col: string, i: number) => { record[col] = row[i] })
    record.tags = JSON.parse(record.tags ? String(record.tags) : '[]')
    return record as Record
  })
}

export function getRecordById(id: number): Record | null {
  const db = getDatabase()
  if (!db) return null
  const result = db.exec("SELECT * FROM records WHERE id = ? AND status = 'active'", [id])
  if (!result[0] || !result[0].values[0]) return null
  const columns = result[0].columns as string[]
  const row = result[0].values[0] as unknown[]
  const record: any = {}
  columns.forEach((col: string, i: number) => { record[col] = row[i] })
  record.tags = JSON.parse(record.tags ? String(record.tags) : '[]')
  return record as Record
}

export function updateRecord(id: number, updates: Partial<Omit<Record, 'id' | 'created_at'>>): boolean {
  const db = getDatabase()
  if (!db) return false
  const fields: string[] = []
  const values: any[] = []
  if (updates.board !== undefined) { fields.push('board = ?'); values.push(updates.board) }
  if (updates.content_raw !== undefined) {
    fields.push('content_raw = ?'); values.push(updates.content_raw)
    fields.push('event_time = ?'); values.push(parseEventTime(updates.content_raw))
  }
  if (updates.category !== undefined) { fields.push('category = ?'); values.push(updates.category) }
  if (updates.tags !== undefined) { fields.push('tags = ?'); values.push(JSON.stringify(updates.tags)) }
  if (updates.event_time !== undefined) { fields.push('event_time = ?'); values.push(updates.event_time) }
  if (updates.status !== undefined) { fields.push('status = ?'); values.push(updates.status) }
  if (updates.completed !== undefined) { fields.push('completed = ?'); values.push(updates.completed) }
  if (fields.length === 0) return false
  fields.push('updated_at = ?')
  values.push(new Date().toISOString())
  values.push(id)
  db.run(`UPDATE records SET ${fields.join(', ')} WHERE id = ?`, values)
  saveDatabase()
  return true
}

/**
 * 切换记录完成状态
 */
export function toggleRecordCompleted(id: number): boolean {
  const db = getDatabase()
  if (!db) return false
  
  // 获取当前状态
  const record = getRecordById(id)
  if (!record) return false
  
  // 切换状态
  const newCompleted = record.completed === 1 ? 0 : 1
  return updateRecord(id, { completed: newCompleted })
}

export function deleteRecord(id: number): boolean {
  const db = getDatabase()
  if (!db) return false
  
  // 先获取记录内容
  const record = getRecordById(id)
  if (!record) return false
  
  // 将记录保存到回收站
  const now = new Date().toISOString()
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30天后过期
  
  // 确定类型：如果是记账条目，type 为 'expense'，否则为 'record'
  const type = record.expense_type ? 'expense' : 'record'
  
  db.run(
    'INSERT INTO deleted_items (board, type, original_id, content, deleted_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
    [record.board, type, id, JSON.stringify(record), now, expiresAt]
  )
  
  // 将原记录标记为已删除
  db.run("UPDATE records SET status = 'deleted', updated_at = ? WHERE id = ?", [now, id])
  saveDatabase()
  return true
}

export function permanentDeleteRecord(id: number): boolean {
  const db = getDatabase()
  if (!db) return false
  db.run('DELETE FROM records WHERE id = ?', [id])
  return true
}

export function getTodayDateString(): string {
  return new Date().toISOString().split('T')[0]
}

export function getTagsByBoard(board: 'work' | 'life'): Tag[] {
  const db = getDatabase()
  if (!db) return []
  const result = db.exec('SELECT * FROM tags WHERE board = ? ORDER BY type ASC, name ASC', [board])
  if (!result[0]) return []
  const columns = result[0].columns as string[]
  return result[0].values.map((row: unknown[]) => {
    const tag: any = {}
    columns.forEach((col: string, i: number) => { tag[col] = row[i] })
    return tag as Tag
  })
}

export function addCustomTag(name: string, board: 'work' | 'life'): boolean {
  const db = getDatabase()
  if (!db) return false
  try {
    db.run('INSERT INTO tags (name, board, type, created_at) VALUES (?, ?, ?, ?)', [name, board, 'custom', new Date().toISOString()])
    saveDatabase()
    return true
  } catch (e) {
    console.error('[addCustomTag] 添加标签失败:', e)
    return false
  }
}

export function deleteCustomTag(id: number): boolean {
  const db = getDatabase()
  if (!db) return false
  try {
    db.run('DELETE FROM tags WHERE id = ? AND type = ?', [id, 'custom'])
    saveDatabase()
    return true
  } catch (e) {
    console.error('[deleteCustomTag] 删除标签失败:', e)
    return false
  }
}

export function tagExists(name: string, board: 'work' | 'life'): boolean {
  const db = getDatabase()
  if (!db) return false
  const result = db.exec('SELECT COUNT(*) as count FROM tags WHERE name = ? AND board = ?', [name, board])
  const count = result[0]?.values[0]?.[0] as number
  return count > 0
}

export function getSummaryByDate(board: 'work' | 'life', date: string): Summary | null {
  const db = getDatabase()
  if (!db) return null
  const result = db.exec('SELECT * FROM summaries WHERE board = ? AND date = ?', [board, date])
  if (!result[0] || !result[0].values[0]) return null
  const columns = result[0].columns as string[]
  const row = result[0].values[0] as unknown[]
  const summary: any = {}
  columns.forEach((col: string, i: number) => { summary[col] = row[i] })
  summary.tags = JSON.parse(summary.tags ? String(summary.tags) : '[]')
  return summary as Summary
}

export function upsertSummary(summary: Omit<Summary, 'id' | 'created_at'>): boolean {
  const db = getDatabase()
  if (!db) return false
  try {
    const existing = getSummaryByDate(summary.board, summary.date)
    if (existing) {
      db.run('UPDATE summaries SET content = ?, record_count = ?, tags = ?, created_at = ? WHERE id = ?',
        [summary.content, summary.record_count, JSON.stringify(summary.tags), new Date().toISOString(), existing.id])
    } else {
      db.run('INSERT INTO summaries (board, date, content, record_count, tags, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [summary.board, summary.date, summary.content, summary.record_count, JSON.stringify(summary.tags), new Date().toISOString()])
    }
    saveDatabase()
    return true
  } catch (e) {
    console.error('[upsertSummary] 保存总结失败:', e)
    return false
  }
}

export function getYesterdayDateString(): string {
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  return yesterday.toISOString().split('T')[0]
}

/**
 * 获取昨日已完成的记录
 */
export function getCompletedRecordsByDate(board: 'work' | 'life', date: string): Record[] {
  const db = getDatabase()
  if (!db) return []
  // 生活板块排除记账条目（expense_type IS NOT NULL）
  const query = board === 'life'
    ? "SELECT * FROM records WHERE status = 'active' AND board = ? AND date(created_at) = ? AND completed = 1 AND expense_type IS NULL ORDER BY created_at ASC"
    : "SELECT * FROM records WHERE status = 'active' AND board = ? AND date(created_at) = ? AND completed = 1 ORDER BY created_at ASC"
  const result = db.exec(query, [board, date])
  if (!result[0]) return []
  const columns = result[0].columns as string[]
  return result[0].values.map((row: unknown[]) => {
    const record: any = {}
    columns.forEach((col: string, i: number) => { record[col] = row[i] })
    record.tags = JSON.parse(record.tags ? String(record.tags) : '[]')
    return record as Record
  })
}

/**
 * 获取指定日期的所有非记账记录
 */
export function getNonExpenseRecordsByDate(board: 'work' | 'life', date: string): Record[] {
  const db = getDatabase()
  if (!db) return []
  // 生活板块排除记账条目
  const query = board === 'life'
    ? "SELECT * FROM records WHERE status = 'active' AND board = ? AND date(created_at) = ? AND expense_type IS NULL ORDER BY created_at ASC"
    : "SELECT * FROM records WHERE status = 'active' AND board = ? AND date(created_at) = ? ORDER BY created_at ASC"
  const result = db.exec(query, [board, date])
  if (!result[0]) return []
  const columns = result[0].columns as string[]
  return result[0].values.map((row: unknown[]) => {
    const record: any = {}
    columns.forEach((col: string, i: number) => { record[col] = row[i] })
    record.tags = JSON.parse(record.tags ? String(record.tags) : '[]')
    return record as Record
  })
}

export function generateYesterdaySummary(board: 'work' | 'life'): Summary | null {
  const yesterday = getYesterdayDateString()
  // 只获取已完成的记录
  const completedRecords = getCompletedRecordsByDate(board, yesterday)
  // 获取所有非记账记录（用于统计总数）
  const allRecords = getNonExpenseRecordsByDate(board, yesterday)
  
  if (completedRecords.length === 0 && allRecords.length === 0) return null
  
  const boardName = board === 'work' ? '工作' : '生活'
  
  // 按分类统计已完成的记录
  const categoryCount: { [key: string]: number } = {}
  completedRecords.forEach(record => {
    const category = record.category || '其他'
    categoryCount[category] = (categoryCount[category] || 0) + 1
  })
  
  // 生成分类统计文本
  const categoryText = Object.entries(categoryCount)
    .map(([cat, count]) => `${cat} ${count} 条`)
    .join('、')
  
  // 获取关键任务列表（最多3条）
  const keyTasks = completedRecords
    .slice(0, 3)
    .map(r => r.content_raw.slice(0, 30) + (r.content_raw.length > 30 ? '...' : ''))
  
  // 生成总结内容
  let content = `昨日完成了 ${completedRecords.length} 条${boardName}记录`
  if (Object.keys(categoryCount).length > 0) {
    content += `，分类分布：${categoryText}`
  }
  if (keyTasks.length > 0) {
    content += `\n关键任务：${keyTasks.join('、')}`
  }
  if (allRecords.length > completedRecords.length) {
    content += `\n（另有 ${allRecords.length - completedRecords.length} 条未完成）`
  }
  
  // 收集所有标签
  const allTags = new Set<string>()
  completedRecords.forEach(record => { record.tags.forEach(tag => allTags.add(tag)) })
  const tagsArray = Array.from(allTags)
  
  const summary: Summary = {
    board, 
    date: yesterday, 
    content,
    record_count: completedRecords.length, 
    tags: tagsArray, 
    created_at: new Date().toISOString()
  }
  upsertSummary(summary)
  return summary
}

export function getSetting(key: string, defaultValue: string = ''): string {
  const db = getDatabase()
  if (!db) return defaultValue
  const result = db.exec('SELECT value FROM settings WHERE key = ?', [key])
  if (!result[0] || !result[0].values[0]) return defaultValue
  return String(result[0].values[0][0])
}

export function getSettingBoolean(key: string, defaultValue: boolean = false): boolean {
  const value = getSetting(key)
  if (value === '') return defaultValue
  return value === 'true'
}

export function setSetting(key: string, value: string): boolean {
  const db = getDatabase()
  if (!db) return false
  try {
    const now = new Date().toISOString()
    const result = db.exec('SELECT id FROM settings WHERE key = ?', [key])
    if (result[0] && result[0].values[0]) {
      db.run('UPDATE settings SET value = ?, updated_at = ? WHERE key = ?', [value, now, key])
    } else {
      db.run('INSERT INTO settings (key, value, created_at, updated_at) VALUES (?, ?, ?, ?)', [key, value, now, now])
    }
    saveDatabase()
    return true
  } catch (e) {
    console.error('[setSetting] 保存设置失败:', e)
    return false
  }
}

export function setSettingBoolean(key: string, value: boolean): boolean {
  return setSetting(key, String(value))
}

export function insertExpense(expense: {
  amount: number; currency: string; expense_type: 'income' | 'expense'; content_raw: string; tags: string[]; category?: string
}): number | null {
  const db = getDatabase()
  if (!db) return null
  const now = new Date().toISOString()
  const stmt = db.prepare(`INSERT INTO records (board, content_raw, category, tags, amount, currency, expense_type, status, completed, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  stmt.run(['life', expense.content_raw, expense.category || expense.tags[0] || '其他',
    JSON.stringify(expense.tags), expense.amount, expense.currency || 'CNY', expense.expense_type,
    'active', 1, now, now])
  const result = db.exec('SELECT last_insert_rowid() as id')
  const id = result[0]?.values[0]?.[0] as number | null
  saveDatabase()
  return id
}

export function getExpenses(limit?: number, offset?: number): Record[] {
  const db = getDatabase()
  if (!db) return []
  let query = "SELECT * FROM records WHERE board = 'life' AND expense_type IS NOT NULL AND status = 'active' ORDER BY created_at DESC"
  const params: any[] = []
  if (limit) {
    query += ' LIMIT ?'; params.push(limit)
    if (offset) { query += ' OFFSET ?'; params.push(offset) }
  }
  const result = db.exec(query, params)
  if (!result[0]) return []
  const columns = result[0].columns as string[]
  return result[0].values.map((row: unknown[]) => {
    const record: any = {}
    columns.forEach((col: string, i: number) => { record[col] = row[i] })
    record.tags = JSON.parse(record.tags ? String(record.tags) : '[]')
    return record as Record
  })
}

export function getMonthExpenseTotal(): number {
  const db = getDatabase()
  if (!db) return 0
  const now = new Date()
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
  const today = now.toISOString().split('T')[0]
  const result = db.exec(`SELECT SUM(amount) as total FROM records WHERE board = 'life' AND expense_type = 'expense' AND status = 'active' AND date(created_at) >= ? AND date(created_at) <= ?`, [monthStart, today])
  if (!result[0] || !result[0].values[0]) return 0
  const total = result[0].values[0][0]
  return total ? Number(total) : 0
}

export function getMonthIncomeTotal(): number {
  const db = getDatabase()
  if (!db) return 0
  const now = new Date()
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
  const today = now.toISOString().split('T')[0]
  const result = db.exec(`SELECT SUM(amount) as total FROM records WHERE board = 'life' AND expense_type = 'income' AND status = 'active' AND date(created_at) >= ? AND date(created_at) <= ?`, [monthStart, today])
  if (!result[0] || !result[0].values[0]) return 0
  const total = result[0].values[0][0]
  return total ? Number(total) : 0
}

export function updateExpense(id: number, updates: Partial<{
  amount: number; currency: string; expense_type: 'income' | 'expense'; content_raw: string; tags: string[]; category: string
}>): boolean {
  const db = getDatabase()
  if (!db) return false
  const fields: string[] = []
  const values: any[] = []
  Object.keys(updates).forEach(key => {
    if ((updates as any)[key] !== undefined) {
      fields.push(`${key} = ?`)
      values.push((updates as any)[key])
    }
  })
  if (fields.length === 0) return false
  fields.push('updated_at = ?')
  values.push(new Date().toISOString())
  values.push(id)
  db.run(`UPDATE records SET ${fields.join(', ')} WHERE id = ?`, values)
  saveDatabase()
  return true
}

export function deleteExpense(id: number): boolean {
  return deleteRecord(id)
}

export function getActiveHabits(): Habit[] {
  const db = getDatabase()
  if (!db) return []
  const result = db.exec("SELECT * FROM habits WHERE status = 'active' ORDER BY created_at ASC")
  if (!result[0]) return []
  const columns = result[0].columns as string[]
  return result[0].values.map((row: unknown[]) => {
    const habit: any = {}
    columns.forEach((col: string, i: number) => { habit[col] = row[i] })
    return habit as Habit
  })
}

export function insertHabit(habit: {
  name: string; period_type: 'daily' | 'weekly' | 'monthly' | 'once' | 'workday' | 'weekend' | 'holiday';
  period_days?: string; reminder_time?: string; holiday_skip?: number
}): number | null {
  const db = getDatabase()
  if (!db) return null
  const now = new Date().toISOString()
  db.run('INSERT INTO habits (name, period_type, period_days, reminder_time, holiday_skip, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [habit.name, habit.period_type, habit.period_days || null, habit.reminder_time || null, habit.holiday_skip || 0, 'active', now, now])
  const result = db.exec('SELECT last_insert_rowid() as id')
  const id = result[0]?.values[0]?.[0] as number | null
  saveDatabase()
  return id
}

export function updateHabit(id: number, updates: Partial<{
  name: string; period_type: 'daily' | 'weekly' | 'monthly' | 'once' | 'workday' | 'weekend' | 'holiday';
  period_days: string; reminder_time: string; holiday_skip: number; status: 'active' | 'completed' | 'deleted'
}>): boolean {
  const db = getDatabase()
  if (!db) return false
  const fields: string[] = []
  const values: any[] = []
  Object.keys(updates).forEach(key => {
    if ((updates as any)[key] !== undefined) {
      fields.push(`${key} = ?`)
      values.push((updates as any)[key])
    }
  })
  if (fields.length === 0) return false
  fields.push('updated_at = ?')
  values.push(new Date().toISOString())
  values.push(id)
  db.run(`UPDATE habits SET ${fields.join(', ')} WHERE id = ?`, values)
  saveDatabase()
  return true
}

export function deleteHabit(id: number): boolean {
  const db = getDatabase()
  if (!db) return false
  
  // 先获取习惯内容
  const habit = getHabitById(id)
  if (!habit) return false
  
  // 将习惯保存到回收站
  const now = new Date().toISOString()
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30天后过期
  
  // 确定板块：根据习惯的关联判断（这里简化处理，假设习惯可以属于工作或生活板块）
  // 由于习惯表没有 board 字段，我们需要从其他方式判断，这里暂时使用 'work' 作为默认值
  // 实际使用时，可以通过习惯的名称或其他属性来判断
  const board = 'work' // 默认工作板块，后续可以根据实际情况调整
  
  db.run(
    'INSERT INTO deleted_items (board, type, original_id, content, deleted_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
    [board, 'habit', id, JSON.stringify(habit), now, expiresAt]
  )
  
  // 将原习惯标记为已删除
  db.run("UPDATE habits SET status = 'deleted', updated_at = ? WHERE id = ?", [now, id])
  saveDatabase()
  return true
}

// 获取单个习惯（用于删除前获取内容）
function getHabitById(id: number): Habit | null {
  const db = getDatabase()
  if (!db) return null
  const result = db.exec('SELECT * FROM habits WHERE id = ?', [id])
  if (!result[0] || !result[0].values[0]) return null
  const columns = result[0].columns as string[]
  const row = result[0].values[0] as unknown[]
  const habit: any = {}
  columns.forEach((col: string, i: number) => { habit[col] = row[i] })
  return habit as Habit
}

export function checkHabit(habitId: number, date?: string): boolean {
  const db = getDatabase()
  if (!db) return false
  const logDate = date || new Date().toISOString().split('T')[0]
  const now = new Date().toISOString()
  const existing = db.exec('SELECT id FROM habit_logs WHERE habit_id = ? AND log_date = ?', [habitId, logDate])
  if (existing[0] && existing[0].values.length > 0) return true
  db.run('INSERT INTO habit_logs (habit_id, log_date, completed, created_at) VALUES (?, ?, ?, ?)', [habitId, logDate, 1, now])
  
  // 一次性习惯完成后，将状态标记为 completed
  const habitResult = db.exec('SELECT period_type FROM habits WHERE id = ?', [habitId])
  if (habitResult[0] && habitResult[0].values[0]) {
    const periodType = habitResult[0].values[0][0]
    if (periodType === 'once') {
      db.run("UPDATE habits SET status = 'completed', updated_at = ? WHERE id = ?", [now, habitId])
    }
  }
  
  saveDatabase()
  return true
}

export function uncheckHabit(habitId: number, date?: string): boolean {
  const db = getDatabase()
  if (!db) return false
  const logDate = date || new Date().toISOString().split('T')[0]
  db.run('DELETE FROM habit_logs WHERE habit_id = ? AND log_date = ?', [habitId, logDate])
  saveDatabase()
  return true
}

export function isHabitCheckedToday(habitId: number): boolean {
  const db = getDatabase()
  if (!db) return false
  const today = new Date().toISOString().split('T')[0]
  const result = db.exec('SELECT id FROM habit_logs WHERE habit_id = ? AND log_date = ?', [habitId, today])
  return result[0] && result[0].values.length > 0
}

export function getHabitStreak(habitId: number): number {
  const db = getDatabase()
  if (!db) return 0
  const result = db.exec('SELECT log_date FROM habit_logs WHERE habit_id = ? AND completed = 1 ORDER BY log_date DESC LIMIT 365', [habitId])
  if (!result[0] || result[0].values.length === 0) return 0
  const columns = result[0].columns as string[]
  const today = new Date()
  let streak = 0
  for (let i = 0; i < 365; i++) {
    const dateStr = new Date(today.getTime() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const found = result[0].values.some((row: unknown[]) => {
      const obj: any = {}
      columns.forEach((columnName: string, idx: number) => { obj[columnName] = row[idx] })
      return dateStr === Object.values(obj)[0]
    })
    if (found) { streak++ } else if (i > 0) { break }
  }
  return streak
}

export async function checkIfShouldSkipHoliday(habit: Habit): Promise<boolean> {
  if (!habit.holiday_skip) return false
  const today = new Date().toISOString().split('T')[0]
  try {
    const workday = await isWorkday(today)
    if (workday) return false
    const holiday = await isHoliday(today)
    return holiday
  } catch (error) {
    console.error('[节假日判断] 失败:', error)
    return false
  }
}

export async function getTodayHabitsAsync(): Promise<Habit[]> {
  const db = getDatabase()
  if (!db) return []
  // 获取所有习惯（包括已完成的），由前端决定如何显示
  const result = db.exec("SELECT * FROM habits ORDER BY status ASC, created_at ASC")
  if (!result[0]) return []
  const columns = result[0].columns as string[]
  const allHabits = result[0].values.map((row: unknown[]) => {
    const habit: any = {}
    columns.forEach((col: string, i: number) => { habit[col] = row[i] })
    return habit as Habit
  })
  
  // 分离未完成和已完成的习惯
  const activeHabits = allHabits.filter(habit => habit.status === 'active')
  const completedHabits = allHabits.filter(habit => habit.status === 'completed')
  
  // 返回所有未完成习惯 + 已完成习惯（不再根据周期类型过滤）
  // 所有周期类型的习惯都应该显示在列表中
  return [...activeHabits, ...completedHabits]
}

export function getTodayHabits(): Habit[] {
  // 为了保持向后兼容，返回同步版本，但不包含节假日判断
  // 建议使用 getTodayHabitsAsync() 来获取包含节假日判断的习惯列表
  return getTodayHabitsSync()
}

/**
 * 获取所有习惯
 */
export function getHabits(): Habit[] {
  const db = getDatabase()
  if (!db) return []
  const result = db.exec("SELECT * FROM habits ORDER BY created_at ASC")
  if (!result[0]) return []
  const columns = result[0].columns as string[]
  return result[0].values.map((row: unknown[]) => {
    const habit: any = {}
    columns.forEach((col: string, i: number) => { habit[col] = row[i] })
    return habit as Habit
  })
}

/**
 * 根据日期获取支出记录
 */
export function getExpensesByDate(date: string): Record[] {
  const db = getDatabase()
  if (!db) return []
  const query = "SELECT * FROM records WHERE board = 'life' AND expense_type IS NOT NULL AND status = 'active' AND date(created_at) = ? ORDER BY created_at ASC"
  const result = db.exec(query, [date])
  if (!result[0]) return []
  const columns = result[0].columns as string[]
  return result[0].values.map((row: unknown[]) => {
    const record: any = {}
    columns.forEach((col: string, i: number) => { record[col] = row[i] })
    record.tags = JSON.parse(record.tags ? String(record.tags) : '[]')
    return record as Record
  })
}

/**
 * 根据日期获取习惯打卡记录
 */
export function getHabitLogsByDate(date: string): any[] {
  const db = getDatabase()
  if (!db) return []
  const query = "SELECT * FROM habit_logs WHERE log_date = ? AND completed = 1"
  const result = db.exec(query, [date])
  if (!result[0]) return []
  const columns = result[0].columns as string[]
  return result[0].values.map((row: unknown[]) => {
    const log: any = {}
    columns.forEach((col: string, i: number) => { log[col] = row[i] })
    return log
  })
}

export function getTodayHabitsSync(): Habit[] {
  const db = getDatabase()
  if (!db) return []
  const today = new Date()
  const dayOfWeek = today.getDay()
  const dayOfMonth = today.getDate()
  const jsDayOfWeek = dayOfWeek === 0 ? 7 : dayOfWeek
  // 获取所有习惯（包括已完成的），由前端决定如何显示
  const result = db.exec("SELECT * FROM habits ORDER BY status ASC, created_at ASC")
  if (!result[0]) return []
  const columns = result[0].columns as string[]
  const allHabits = result[0].values.map((row: unknown[]) => {
    const habit: any = {}
    columns.forEach((col: string, i: number) => { habit[col] = row[i] })
    return habit as Habit
  })
  
  // 分离未完成和已完成的习惯
  const activeHabits = allHabits.filter(habit => habit.status === 'active')
  const completedHabits = allHabits.filter(habit => habit.status === 'completed')
  
  // 对未完成的习惯进行今天的过滤
  const todayActiveHabits = activeHabits.filter(habit => {
    switch (habit.period_type) {
      case 'daily': return true
      case 'weekly':
        if (!habit.period_days) return true
        return habit.period_days.split(',').map(d => parseInt(d)).includes(jsDayOfWeek)
      case 'monthly':
        if (!habit.period_days) return true
        return habit.period_days.split(',').map(d => parseInt(d)).includes(dayOfMonth)
      case 'once': return true
      case 'workday': return jsDayOfWeek >= 1 && jsDayOfWeek <= 5
      case 'weekend': return jsDayOfWeek === 6 || jsDayOfWeek === 7
      case 'holiday': 
        // 节假日习惯应该每天都显示
        return true
      default: return true
    }
  })
  
  // 返回未完成习惯 + 已完成习惯
  return [...todayActiveHabits, ...completedHabits]
}

// ===== 回收站相关操作 =====

/**
 * 获取指定板块的回收站内容
 * @param board 板块类型 ('work' | 'life')
 * @returns 已删除项目列表
 */
export function getDeletedItems(board?: 'work' | 'life'): DeletedItem[] {
  const db = getDatabase()
  if (!db) return []
  
  let query = 'SELECT * FROM deleted_items ORDER BY deleted_at DESC'
  const params: string[] = []
  
  if (board) {
    query = 'SELECT * FROM deleted_items WHERE board = ? ORDER BY deleted_at DESC'
    params.push(board)
  }
  
  const result = db.exec(query, params)
  if (!result[0]) return []
  
  const columns = result[0].columns as string[]
  return result[0].values.map((row: unknown[]) => {
    const item: any = {}
    columns.forEach((col: string, i: number) => { item[col] = row[i] })
    return item as DeletedItem
  })
}

/**
 * 恢复已删除项目
 * @param id 已删除项目的 ID
 * @returns 是否恢复成功
 */
export function restoreDeletedItem(id: number): boolean {
  const db = getDatabase()
  if (!db) return false
  
  // 获取已删除项目的内容
  const result = db.exec('SELECT * FROM deleted_items WHERE id = ?', [id])
  if (!result[0] || !result[0].values[0]) return false
  
  const columns = result[0].columns as string[]
  const row = result[0].values[0] as unknown[]
  const deletedItem: any = {}
  columns.forEach((col: string, i: number) => { deletedItem[col] = row[i] })
  
  const type = deletedItem.type
  const originalId = deletedItem.original_id
  
  // 根据类型恢复到对应的表
  if (type === 'record' || type === 'expense') {
    // 恢复记录
    db.run(
      "UPDATE records SET status = 'active', updated_at = ? WHERE id = ?",
      [new Date().toISOString(), originalId]
    )
  } else if (type === 'habit') {
    // 恢复习惯
    db.run(
      "UPDATE habits SET status = 'active', updated_at = ? WHERE id = ?",
      [new Date().toISOString(), originalId]
    )
  }
  
  // 从回收站中移除
  db.run('DELETE FROM deleted_items WHERE id = ?', [id])
  saveDatabase()
  return true
}

/**
 * 彻底删除已删除项目
 * @param id 已删除项目的 ID
 * @returns 是否删除成功
 */
export function permanentDeleteDeletedItem(id: number): boolean {
  const db = getDatabase()
  if (!db) return false
  
  // 获取已删除项目的内容
  const result = db.exec('SELECT * FROM deleted_items WHERE id = ?', [id])
  if (!result[0] || !result[0].values[0]) return false
  
  const columns = result[0].columns as string[]
  const row = result[0].values[0] as unknown[]
  const deletedItem: any = {}
  columns.forEach((col: string, i: number) => { deletedItem[col] = row[i] })
  
  const type = deletedItem.type
  const originalId = deletedItem.original_id
  
  // 根据类型彻底删除原表中的记录
  if (type === 'record' || type === 'expense') {
    db.run('DELETE FROM records WHERE id = ?', [originalId])
  } else if (type === 'habit') {
    db.run('DELETE FROM habits WHERE id = ?', [originalId])
    // 同时删除相关的打卡记录
    db.run('DELETE FROM habit_logs WHERE habit_id = ?', [originalId])
  }
  
  // 从回收站中移除
  db.run('DELETE FROM deleted_items WHERE id = ?', [id])
  saveDatabase()
  return true
}

/**
 * 清空指定板块的回收站
 * @param board 板块类型 ('work' | 'life')
 * @returns 是否清空成功
 */
export function clearDeletedItems(board?: 'work' | 'life'): boolean {
  const db = getDatabase()
  if (!db) return false
  
  // 获取要清空的项目
  let query = 'SELECT id, type, original_id FROM deleted_items'
  const params: string[] = []
  
  if (board) {
    query = 'SELECT id, type, original_id FROM deleted_items WHERE board = ?'
    params.push(board)
  }
  
  const result = db.exec(query, params)
  if (!result[0]) return true // 没有内容也算成功
  
  // 彻底删除所有项目
  result[0].values.forEach((row: unknown[]) => {
    const id = row[0] as number
    permanentDeleteDeletedItem(id)
  })
  
  saveDatabase()
  return true
}

/**
 * 清理过期的已删除项目（30天后自动删除）
 * @returns 清理的项目数量
 */
export function cleanupExpiredDeletedItems(): number {
  const db = getDatabase()
  if (!db) return 0
  
  const now = new Date().toISOString()
  
  // 获取所有过期的项目
  const result = db.exec(
    'SELECT id FROM deleted_items WHERE expires_at < ?',
    [now]
  )
  
  if (!result[0]) return 0
  
  const count = result[0].values.length
  
  // 彻底删除所有过期项目
  result[0].values.forEach((row: unknown[]) => {
    const id = row[0] as number
    permanentDeleteDeletedItem(id)
  })
  
  saveDatabase()
  console.log(`[回收站] 已清理 ${count} 条过期项目`)
  return count
}

/**
 * 获取回收站项目数量
 * @param board 板块类型 ('work' | 'life')
 * @returns 项目数量
 */
export function getDeletedItemsCount(board?: 'work' | 'life'): number {
  const db = getDatabase()
  if (!db) return 0
  
  let query = 'SELECT COUNT(*) as count FROM deleted_items'
  const params: string[] = []
  
  if (board) {
    query = 'SELECT COUNT(*) as count FROM deleted_items WHERE board = ?'
    params.push(board)
  }
  
  const result = db.exec(query, params)
  if (!result[0] || !result[0].values[0]) return 0
  
  return result[0].values[0][0] as number
}

// ===== 角色道具相关操作 =====

// 道具定义
export interface ShopItem {
  id: string
  name: string
  price: number
  effect: {
    knowledge?: number
    sports?: number
    wealth?: number
    health?: number
  }
  cssClass: string  // CSS 类名
  emoji: string     // 道具图标
  description: string  // 描述
}

// 商店商品列表
export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'glasses',
    name: '眼镜',
    price: 100,
    effect: { knowledge: 1 },
    cssClass: 'item-glasses',
    emoji: '👓',
    description: '黑框眼镜，知识+1'
  },
  {
    id: 'sneakers',
    name: '运动鞋',
    price: 150,
    effect: { sports: 1 },
    cssClass: 'item-sneakers',
    emoji: '👟',
    description: '运动鞋，运动+1'
  },
  {
    id: 'wallet_small',
    name: '小钱包',
    price: 200,
    effect: { wealth: 1 },
    cssClass: 'item-wallet-small',
    emoji: '👛',
    description: '精致小钱包，财富+1'
  },
  {
    id: 'apple',
    name: '苹果',
    price: 50,
    effect: { health: 1 },
    cssClass: 'item-apple',
    emoji: '🍎',
    description: '健康苹果，健康+1'
  },
  {
    id: 'hat',
    name: '棒球帽',
    price: 300,
    effect: { knowledge: 1, sports: 1, wealth: 1, health: 1 },
    cssClass: 'item-hat',
    emoji: '🧢',
    description: '时尚棒球帽，全属性+1'
  },
  {
    id: 'cape',
    name: '披风',
    price: 500,
    effect: { knowledge: 2, sports: 2, wealth: 2, health: 2 },
    cssClass: 'item-cape',
    emoji: '🧥',
    description: '神秘披风，全属性+2'
  },
  {
    id: 'crown',
    name: '皇冠',
    price: 1000,
    effect: { knowledge: 5, sports: 5, wealth: 5, health: 5 },
    cssClass: 'item-crown',
    emoji: '👑',
    description: '王者皇冠，全属性+5'
  }
]

/**
 * 获取所有已购买的道具
 */
export function getOwnedItems(): CharacterItem[] {
  const db = getDatabase()
  if (!db) return []
  
  const result = db.exec('SELECT * FROM character_items')
  if (!result[0]) return []
  
  const columns = result[0].columns as string[]
  return result[0].values.map((row: unknown[]) => {
    const item: any = {}
    columns.forEach((col: string, i: number) => { item[col] = row[i] })
    return item as CharacterItem
  })
}

/**
 * 检查道具是否已购买
 */
export function isItemOwned(itemId: string): boolean {
  const db = getDatabase()
  if (!db) return false
  
  const result = db.exec('SELECT COUNT(*) as count FROM character_items WHERE item_id = ?', [itemId])
  if (!result[0] || !result[0].values[0]) return false
  
  return (result[0].values[0][0] as number) > 0
}

/**
 * 购买道具
 */
export function purchaseItem(itemId: string): { success: boolean; message: string } {
  const db = getDatabase()
  if (!db) return { success: false, message: '数据库未初始化' }
  
  // 查找商品
  const shopItem = SHOP_ITEMS.find(item => item.id === itemId)
  if (!shopItem) {
    return { success: false, message: '商品不存在' }
  }
  
  // 检查是否已购买
  if (isItemOwned(itemId)) {
    return { success: false, message: '该道具已拥有' }
  }
  
  // 获取角色金币
  const charResult = db.exec('SELECT coins FROM character LIMIT 1')
  if (!charResult[0] || !charResult[0].values[0]) {
    return { success: false, message: '角色数据不存在' }
  }
  const currentCoins = charResult[0].values[0][0] as number
  
  // 检查金币是否足够
  if (currentCoins < shopItem.price) {
    return { success: false, message: `金币不足，需要 ${shopItem.price} 金币，当前 ${currentCoins} 金币` }
  }
  
  // 扣除金币
  const now = new Date().toISOString()
  db.run('UPDATE character SET coins = ?, updated_at = ? WHERE id = (SELECT id FROM character LIMIT 1)', 
    [currentCoins - shopItem.price, now])
  
  // 添加道具到背包
  db.run(
    `INSERT INTO character_items (item_id, item_name, item_type, equipped, effect_knowledge, effect_sports, effect_wealth, effect_health, purchased_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      shopItem.id,
      shopItem.name,
      getItemType(shopItem.id),
      1,  // 购买后自动装备
      shopItem.effect.knowledge || 0,
      shopItem.effect.sports || 0,
      shopItem.effect.wealth || 0,
      shopItem.effect.health || 0,
      now
    ]
  )
  
  saveDatabase()
  return { success: true, message: '购买成功！' }
}

/**
 * 根据道具 ID 获取道具类型
 */
function getItemType(itemId: string): string {
  switch (itemId) {
    case 'glasses':
    case 'hat':
    case 'crown':
      return 'head'
    case 'cape':
      return 'back'
    case 'sneakers':
      return 'feet'
    case 'wallet_small':
      return 'waist'
    case 'apple':
      return 'hand'
    default:
      return 'accessory'
  }
}

// ===== 异化改造相关操作 =====

export interface DecorativeModification {
  id: string
  name: string
  description: string
  price: number
  cssClass: string
}

export interface AttributeModification {
  id: string
  name: string
  description: string
  basePrice: number
  attribute: 'knowledge' | 'sports' | 'wealth' | 'health'
  maxStacks: number
}

// 装饰改造列表
export const DECORATIVE_MODIFICATIONS: DecorativeModification[] = [
  { id: 'shadow_aura', name: '暗影光晕', description: '异化生物周围加一圈主题色光晕', price: 100, cssClass: 'mod-shadow-aura' },
  { id: 'particle_trail', name: '粒子尾迹', description: '浮动时拖出粒子轨迹', price: 150, cssClass: 'mod-particle-trail' },
  { id: 'lightning_crack', name: '闪电裂纹', description: '核心表面出现闪电状裂纹动画', price: 200, cssClass: 'mod-lightning-crack' },
  { id: 'soul_chain', name: '灵魂锁链', description: '触须之间加链状连接线', price: 250, cssClass: 'mod-soul-chain' },
  { id: 'void_eye', name: '虚空之眼', description: '面具裂缝中额外长出第2只眼', price: 300, cssClass: 'mod-void-eye' },
  { id: 'fog_wreath', name: '雾气缠绕', description: '底部雾气变厚上升包裹下半身', price: 200, cssClass: 'mod-fog-wreath' },
  { id: 'stardust_ring', name: '星尘环绕', description: '碎片环变为星尘粒子效果', price: 350, cssClass: 'mod-stardust-ring' },
  { id: 'dark_matter_coat', name: '暗物质外衣', description: '整体加一层半透明暗物质纹理', price: 500, cssClass: 'mod-dark-matter-coat' }
]

// 属性改造列表
export const ATTRIBUTE_MODIFICATIONS: AttributeModification[] = [
  { id: 'knowledge_boost', name: '知识增幅', description: '知识经验获取加5%', basePrice: 300, attribute: 'knowledge', maxStacks: 10 },
  { id: 'sports_boost', name: '运动增幅', description: '运动经验获取加5%', basePrice: 300, attribute: 'sports', maxStacks: 10 },
  { id: 'wealth_boost', name: '财富增幅', description: '财富经验获取加5%', basePrice: 300, attribute: 'wealth', maxStacks: 10 },
  { id: 'health_boost', name: '健康增幅', description: '健康经验获取加5%', basePrice: 300, attribute: 'health', maxStacks: 10 }
]

/**
 * 获取角色改造记录
 */
export function getCharacterModifications(characterId: number): { type: 'decorative' | 'attribute'; name: string; stacks?: number }[] {
  const db = getDatabase()
  if (!db) return []
  
  const result = db.exec(
    'SELECT modification_type, modification_name, effect_value FROM character_modifications WHERE character_id = ?',
    [characterId]
  )
  
  if (!result[0]) return []
  
  return result[0].values.map((row: unknown[]) => {
    const type = row[0] as 'decorative' | 'attribute'
    const name = row[1] as string
    const effectValue = row[2] as string
    const stacks = type === 'attribute' ? parseInt(effectValue || '1', 10) : undefined
    return { type, name, stacks }
  })
}

/**
 * 检查装饰改造是否已购买
 */
export function isDecorativeModificationOwned(characterId: number, modId: string): boolean {
  const db = getDatabase()
  if (!db) return false
  
  const result = db.exec(
    'SELECT COUNT(*) as count FROM character_modifications WHERE character_id = ? AND modification_type = ? AND modification_name = ?',
    [characterId, 'decorative', modId]
  )
  
  if (!result[0] || !result[0].values[0]) return false
  return (result[0].values[0][0] as number) > 0
}

/**
 * 获取属性改造叠加次数
 */
export function getAttributeModificationStacks(characterId: number, modId: string): number {
  const db = getDatabase()
  if (!db) return 0
  
  const result = db.exec(
    'SELECT effect_value FROM character_modifications WHERE character_id = ? AND modification_type = ? AND modification_name = ?',
    [characterId, 'attribute', modId]
  )
  
  if (!result[0] || !result[0].values[0] || !result[0].values[0][0]) return 0
  return parseInt(result[0].values[0][0] as string, 10) || 0
}

/**
 * 获取属性改造当前价格
 */
export function getAttributeModificationPrice(modId: string, currentStacks: number): number {
  const mod = ATTRIBUTE_MODIFICATIONS.find(m => m.id === modId)
  if (!mod) return 0
  return mod.basePrice + currentStacks * 50
}

/**
 * 购买改造
 */
export function purchaseModification(
  characterId: number,
  modType: 'decorative' | 'attribute',
  modId: string,
  price: number
): { success: boolean; message: string } {
  const db = getDatabase()
  if (!db) return { success: false, message: '数据库未初始化' }
  
  // 获取角色金币
  const charResult = db.exec('SELECT coins FROM character WHERE id = ?', [characterId])
  if (!charResult[0] || !charResult[0].values[0]) {
    return { success: false, message: '角色数据不存在' }
  }
  const currentCoins = charResult[0].values[0][0] as number
  
  // 检查金币是否足够
  if (currentCoins < price) {
    return { success: false, message: '金币不足' }
  }
  
  const now = new Date().toISOString()
  
  if (modType === 'decorative') {
    // 检查是否已购买
    if (isDecorativeModificationOwned(characterId, modId)) {
      return { success: false, message: '该改造已拥有' }
    }
    
    // 扣除金币并添加改造记录
    db.run('UPDATE character SET coins = ?, updated_at = ? WHERE id = ?', [currentCoins - price, now, characterId])
    db.run(
      'INSERT INTO character_modifications (character_id, modification_type, modification_name, effect_value, created_at) VALUES (?, ?, ?, ?, ?)',
      [characterId, 'decorative', modId, '', now]
    )
  } else {
    // 属性改造 - 更新叠加次数
    const currentStacks = getAttributeModificationStacks(characterId, modId)
    const mod = ATTRIBUTE_MODIFICATIONS.find(m => m.id === modId)
    if (!mod) return { success: false, message: '改造不存在' }
    
    if (currentStacks >= mod.maxStacks) {
      return { success: false, message: '已达最大叠加次数' }
    }
    
    // 扣除金币并更新/添加改造记录
    db.run('UPDATE character SET coins = ?, updated_at = ? WHERE id = ?', [currentCoins - price, now, characterId])
    
    if (currentStacks > 0) {
      db.run(
        'UPDATE character_modifications SET effect_value = ? WHERE character_id = ? AND modification_type = ? AND modification_name = ?',
        [String(currentStacks + 1), characterId, 'attribute', modId]
      )
    } else {
      db.run(
        'INSERT INTO character_modifications (character_id, modification_type, modification_name, effect_value, created_at) VALUES (?, ?, ?, ?, ?)',
        [characterId, 'attribute', modId, '1', now]
      )
    }
  }
  
  saveDatabase()
  return { success: true, message: '改造成功' }
}

/**
 * 获取角色已拥有的所有装饰改造CSS类名
 */
export function getOwnedDecorativeModClasses(characterId: number): string[] {
  const mods = getCharacterModifications(characterId)
  const decorativeMods = mods.filter(m => m.type === 'decorative')
  return decorativeMods.map(m => {
    const mod = DECORATIVE_MODIFICATIONS.find(dm => dm.id === m.name)
    return mod?.cssClass || ''
  }).filter(Boolean)
}

/**
 * 计算属性增幅百分比
 */
export function getAttributeBoostMultiplier(characterId: number, attribute: 'knowledge' | 'sports' | 'wealth' | 'health'): number {
  const modId = `${attribute}_boost`
  const stacks = getAttributeModificationStacks(characterId, modId)
  return 1 + stacks * 0.05  // 每叠加一次增加5%
}
