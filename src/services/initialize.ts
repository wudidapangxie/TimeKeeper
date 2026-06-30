/**
 * 应用初始化服务
 */

import { preloadHolidayData } from '@/services/holiday'
import { setupNetworkListeners } from '@/utils/network'

/**
 * 初始化应用
 */
export async function initializeApp(): Promise<() => void> {
  console.log('[应用初始化] 开始...')
  
  // 设置网络状态监听
  const cleanupNetworkListeners = setupNetworkListeners()
  
  // 预加载节假日数据
  try {
    await preloadHolidayData()
    console.log('[应用初始化] 节假日数据预加载完成')
  } catch (error) {
    console.error('[应用初始化] 节假日数据预加载失败:', error)
  }
  
  // 返回清理函数
  return cleanupNetworkListeners
}

/**
 * 检查节假日数据是否需要更新
 */
export function shouldUpdateHolidayData(): boolean {
  const today = new Date()
  const currentYear = today.getFullYear()
  const lastUpdate = localStorage.getItem(`holiday_cache_${currentYear}_last_update`)
  
  if (!lastUpdate) return true
  
  const lastUpdateDate = new Date(lastUpdate)
  const now = new Date()
  
  // 如果距离上次更新超过7天，或者进入了新的一年
  const daysSinceUpdate = Math.floor((now.getTime() - lastUpdateDate.getTime()) / (1000 * 60 * 60 * 24))
  const isNewYear = today.getFullYear() > lastUpdateDate.getFullYear()
  
  return daysSinceUpdate > 7 || isNewYear
}

/**
 * 强制更新节假日数据
 */
export async function forceUpdateHolidayData(): Promise<void> {
  console.log('[节假日数据] 强制更新开始...')
  
  // 清除现有缓存
  localStorage.removeItem(`holiday_cache_${new Date().getFullYear()}`)
  localStorage.removeItem(`holiday_cache_${new Date().getFullYear() + 1}`)
  
  // 重新加载
  await preloadHolidayData()
  
  console.log('[节假日数据] 强制更新完成')
}