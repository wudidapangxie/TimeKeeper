/**
 * 日期格式化工具函数
 */

// 星期中文映射
const WEEKDAY_MAP = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

/**
 * 获取格式化的日期时间显示字符串
 * @param dateStr ISO日期字符串
 * @returns 格式化后的日期时间字符串
 */
export function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const recordDate = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  
  // 计算天数差
  const diffDays = Math.floor((today.getTime() - recordDate.getTime()) / (1000 * 60 * 60 * 24))
  
  const timeStr = date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  const weekday = WEEKDAY_MAP[date.getDay()]
  
  if (diffDays === 0) {
    // 今天
    return `今天（${weekday}）${timeStr}`
  } else if (diffDays === 1) {
    // 昨天
    return `昨天（${weekday}）${timeStr}`
  } else {
    // 更早
    const month = date.getMonth() + 1
    const day = date.getDate()
    return `${month}月${day}日（${weekday}）${timeStr}`
  }
}

/**
 * 获取今天的日期字符串（YYYY-MM-DD）
 */
export function getTodayString(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/**
 * 获取昨天的日期字符串（YYYY-MM-DD）
 */
export function getYesterdayString(): string {
  const now = new Date()
  now.setDate(now.getDate() - 1)
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/**
 * 判断日期是否为今天
 */
export function isToday(dateStr: string): boolean {
  const date = new Date(dateStr)
  const today = new Date()
  return date.toDateString() === today.toDateString()
}

/**
 * 判断日期是否为昨天
 */
export function isYesterday(dateStr: string): boolean {
  const date = new Date(dateStr)
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  return date.toDateString() === yesterday.toDateString()
}

/**
 * 获取星期几
 */
export function getWeekday(dateStr: string): string {
  const date = new Date(dateStr)
  return WEEKDAY_MAP[date.getDay()]
}