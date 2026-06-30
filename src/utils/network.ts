/**
 * 网络状态检测工具
 */

/**
 * 检查当前网络是否可用
 */
export function isOnline(): boolean {
  if (typeof navigator === 'undefined' || !navigator.onLine) {
    return false
  }
  return true
}

/**
 * 检查是否可以访问节假日API
 */
export async function canAccessHolidayAPI(): Promise<boolean> {
  if (!isOnline()) {
    return false
  }
  
  try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 5000)
      
      const response = await fetch('https://timor.tech/api/holiday/year/2026', {
        method: 'HEAD',
        signal: controller.signal
      })
      
      clearTimeout(timeoutId)
      return response.ok
    } catch {
      return false
    }
}

/**
 * 获取网络状态
 */
export function getNetworkStatus(): 'online' | 'offline' | 'api-unavailable' {
  if (!isOnline()) {
    return 'offline'
  }
  
  // 检查API是否可用
  return 'online'
}

/**
 * 监听网络状态变化
 */
export function setupNetworkListeners(): () => void {
  const handleOnline = () => {
    console.log('[网络状态] 已恢复在线')
  }
  
  const handleOffline = () => {
    console.log('[网络状态] 已离线')
  }
  
  window.addEventListener('online', handleOnline)
  window.addEventListener('offline', handleOffline)
  
  // 返回清理函数
  return () => {
    window.removeEventListener('online', handleOnline)
    window.removeEventListener('offline', handleOffline)
  }
}