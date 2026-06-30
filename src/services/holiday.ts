/**
 * 节假日服务
 * 使用 Timor API 获取中国法定节假日数据
 */

// 检查网络状态
function isOnline(): boolean {
  if (typeof navigator === 'undefined' || !navigator.onLine) {
    return false
  }
  return true
}

// 节假日数据结构
export interface HolidayInfo {
  date: string  // YYYY-MM-DD
  name: string  // 节日名称
  is_workday: boolean  // 是否调休上班日
}

// 节假日数据
export interface HolidayData {
  holiday: HolidayInfo[]
  workday: HolidayInfo[]  // 调休上班日
}

// 缓存数据结构
export interface HolidayCache {
  holiday_days: string[]  // 节假日列表
  work_days: string[]    // 调休上班日列表
  holidays: { [date: string]: string } // 日期到节日名称的映射
  last_updated: string   // 最后更新时间
}

/**
 * 获取指定年份的节假日数据
 * @param year 年份
 */
export async function fetchHolidayData(year: number): Promise<HolidayData | null> {
  try {
    // 检查网络状态
    if (!isOnline()) {
      console.log(`[节假日API] 网络离线，无法获取 ${year} 年数据`)
      return null
    }
    
    const url = `https://timor.tech/api/holiday/year/${year}`
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000)
    
    const response = await fetch(url, {
      signal: controller.signal
    })
    
    clearTimeout(timeoutId)
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const data = await response.json()
    
    if (data.code !== 0) {
      console.error(`[节假日API] 获取 ${year} 年数据失败:`, data.msg)
      return null
    }

    // 转换数据格式 - API返回的是对象格式
    const holidayArray = Object.values(data.holiday || {}).map((item: any) => ({
      date: item.date,
      name: item.name,
      is_workday: false
    }))
    
    const workdayArray = Object.values(data.workday || {}).map((item: any) => ({
      date: item.date,
      name: item.name || '调休',
      is_workday: true
    }))
    
    const holidayData: HolidayData = {
      holiday: holidayArray,
      workday: workdayArray
    }

    console.log(`[节假日API] 获取 ${year} 年数据成功:`, holidayData)
    return holidayData
  } catch (error) {
    console.error(`[节假日API] 获取 ${year} 年数据失败:`, error)
    return null
  }
}

/**
 * 检查指定日期是否为法定节假日
 * @param date 日期字符串 (YYYY-MM-DD)
 */
export async function isHoliday(date: string): Promise<boolean> {
  try {
    // 首先尝试从缓存获取
    const cache = getHolidayCacheFromStorage(date)
    if (cache) {
      return cache.holiday_days.includes(date)
    }
    
    // 如果没有缓存，尝试从API获取
    const year = parseInt(date.split('-')[0])
    const onlineData = await fetchHolidayData(year)
    if (onlineData) {
      setCachedHolidayData(year, onlineData)
      return isDateInHoliday(onlineData, date)
    }
    
    // 如果API不可用，使用离线规则
    console.log('[节假日API] 使用离线规则判断:', date)
    return useOfflineHolidayRule(date)
  } catch (error) {
    console.error('[节假日判断] 发生错误:', error)
    // 发生错误时使用离线规则
    return useOfflineHolidayRule(date)
  }
}

/**
 * 检查指定日期是否为调休上班日
 * @param date 日期字符串 (YYYY-MM-DD)
 */
export async function isWorkday(date: string): Promise<boolean> {
  try {
    // 首先尝试从缓存获取
    const cache = getHolidayCacheFromStorage(date)
    if (cache) {
      return cache.work_days.includes(date)
    }
    
    // 如果没有缓存，尝试从API获取
    const year = parseInt(date.split('-')[0])
    const onlineData = await fetchHolidayData(year)
    if (onlineData) {
      setCachedHolidayData(year, onlineData)
      return isDateInWorkday(onlineData, date)
    }
    
    // 如果API不可用，使用离线规则
    console.log('[节假日API] 使用离线规则判断:', date)
    return useOfflineWorkdayRule(date)
  } catch (error) {
    console.error('[节假日判断] 发生错误:', error)
    // 发生错误时使用离线规则
    return useOfflineWorkdayRule(date)
  }
}

/**
 * 获取节日名称
 * @param date 日期字符串 (YYYY-MM-DD)
 */
export async function getHolidayName(date: string): Promise<string | null> {
  // 首先尝试从缓存获取
  const cache = getHolidayCacheFromStorage(date)
  if (cache) {
    return cache.holidays[date] || null
  }
  
  // 如果没有缓存，返回null
  return null
}

/**
 * 从缓存中获取节假日数据
 * @param date 日期字符串 (YYYY-MM-DD)
 */
function getHolidayCacheFromStorage(date: string): HolidayCache | null {
  const year = parseInt(date.split('-')[0])
  const cacheKey = `holiday_cache_${year}`
  const cached = localStorage.getItem(cacheKey)
  
  if (cached) {
    try {
      const data = JSON.parse(cached) as HolidayData
      // 转换为缓存格式
      const cache: HolidayCache = {
        holiday_days: data.holiday.map(h => h.date),
        work_days: data.workday.map(w => w.date),
        holidays: {},
        last_updated: new Date().toISOString()
      }
      
      // 构建节日名称映射
      data.holiday.forEach(h => {
        cache.holidays[h.date] = h.name
      })
      
      return cache
    } catch {
      return null
    }
  }
  
  return null
}

/**
 * 使用离线规则判断是否为节假日
 * @param date 日期字符串 (YYYY-MM-DD)
 */
function useOfflineHolidayRule(date: string): boolean {
  const d = new Date(date)
  const day = d.getDay()
  
  // 周末视为节假日
  return day === 0 || day === 6
}

/**
 * 使用离线规则判断是否为工作日
 * @param date 日期字符串 (YYYY-MM-DD)
 */
function useOfflineWorkdayRule(date: string): boolean {
  const d = new Date(date)
  const day = d.getDay()
  
  // 工作日（周一到周五）视为工作日，不考虑调休
  return day >= 1 && day <= 5
}

/**
 * 检查日期是否在节假日数据中
 */
function isDateInHoliday(data: HolidayData, date: string): boolean {
  return data.holiday.some(h => h.date === date)
}

/**
 * 检查日期是否在调休上班日数据中
 */
function isDateInWorkday(data: HolidayData, date: string): boolean {
  return data.workday.some(w => w.date === date)
}

/**
 * 获取缓存的节假日数据
 */
function getCachedHolidayData(year: number): HolidayData | null {
  const cacheKey = `holiday_cache_${year}`
  const cached = localStorage.getItem(cacheKey)
  if (cached) {
    try {
      return JSON.parse(cached) as HolidayData
    } catch {
      return null
    }
  }
  return null
}

/**
 * 缓存节假日数据
 */
function setCachedHolidayData(year: number, data: HolidayData): void {
  const cacheKey = `holiday_cache_${year}`
  localStorage.setItem(cacheKey, JSON.stringify(data))
}

/**
 * 清除节假日缓存
 */
export function clearHolidayCache(): void {
  const today = new Date()
  const currentYear = today.getFullYear()
  localStorage.removeItem(`holiday_cache_${currentYear}`)
  localStorage.removeItem(`holiday_cache_${currentYear + 1}`)
  console.log('[节假日API] 缓存已清除')
}

/**
 * 检查缓存是否过期
 * @param year 年份
 */
function isCacheExpired(year: number): boolean {
  const cache = getCachedHolidayData(year)
  if (!cache) return true
  
  const cacheDate = new Date()
  const now = new Date()
  
  // 如果缓存不是今年的，或者今年1月1日后从未更新过，则视为过期
  if (year !== now.getFullYear()) return true
  
  // 检查是否是新一年的第一天，如果是则重新加载
  const newYear = new Date(now.getFullYear(), 0, 1)
  if (cacheDate < newYear) return true
  
  return false
}

/**
 * 获取完整的节假日缓存数据
 * @param year 年份
 */
export function getHolidayCache(year: number): HolidayCache | null {
  if (isCacheExpired(year)) {
    return null
  }
  
  const cached = getCachedHolidayData(year)
  if (!cached) return null
  
  // 转换为缓存格式
  const cache: HolidayCache = {
    holiday_days: cached.holiday.map(h => h.date),
    work_days: cached.workday.map(w => w.date),
    holidays: {},
    last_updated: new Date().toISOString()
  }
  
  // 构建节日名称映射
  cached.holiday.forEach(h => {
    cache.holidays[h.date] = h.name
  })
  
  return cache
}

/**
 * 获取当年和明年的节假日缓存
 */
export function getCurrentYearHolidayCache(): { current: HolidayCache | null, next: HolidayCache | null } {
  const today = new Date()
  const currentYear = today.getFullYear()
  const nextYear = currentYear + 1
  
  return {
    current: getHolidayCache(currentYear),
    next: getHolidayCache(nextYear)
  }
}

/**
 * 预加载当年和明年的节假日数据
 */
export async function preloadHolidayData(): Promise<void> {
  const today = new Date()
  const currentYear = today.getFullYear()
  
  console.log('[节假日API] 预加载节假日数据...')
  
  const promises = [currentYear, currentYear + 1].map(async (year) => {
    const cached = getCachedHolidayData(year)
    if (!cached || isCacheExpired(year)) {
      const data = await fetchHolidayData(year)
      if (data) {
        setCachedHolidayData(year, data)
      }
    }
  })
  
  await Promise.all(promises)
  console.log('[节假日API] 预加载完成')
}

/**
 * 清除所有节假日缓存
 */
export function clearAllHolidayCache(): void {
  const today = new Date()
  const currentYear = today.getFullYear()
  
  // 清除当前年和下年的缓存
  localStorage.removeItem(`holiday_cache_${currentYear}`)
  localStorage.removeItem(`holiday_cache_${currentYear + 1}`)
  
  console.log('[节假日API] 所有缓存已清除')
}