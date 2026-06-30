/**
 * Pinia 状态管理 - 设置相关
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getSetting, getSettingBoolean, setSetting, setSettingBoolean } from '@/db/operations'

export type ThemeMode = 'light' | 'dark' | 'system'
export type SummaryStyle = 'warm' | 'rational' | 'off'

// 设置键名常量
export const SETTING_KEYS = {
  THEME_MODE: 'theme_mode',
  SHOW_YESTERDAY_SUMMARY: 'show_yesterday_summary',
  SUMMARY_STYLE: 'summary_style',
  SHOW_COMPLETED_HABITS: 'show_completed_habits'  // 新增：显示已完成习惯
}

export const useSettingsStore = defineStore('settings', () => {
  // 主题模式：'light' | 'dark' | 'system'
  const themeMode = ref<ThemeMode>('system')
  
  // 当前实际主题（根据 themeMode 和系统设置计算）
  const currentTheme = ref<'light' | 'dark'>('light')

  // 是否显示昨日总结
  const showYesterdaySummary = ref(true)

  // 是否显示已完成习惯（一次性习惯完成后显示在底部）
  const showCompletedHabits = ref(false)

  // 总结风格：'warm' | 'rational' | 'off'
  const summaryStyle = ref<SummaryStyle>('warm')

  // 监听系统主题变化
  const systemThemeQuery = window.matchMedia('(prefers-color-scheme: dark)')

  // 获取系统主题
  function getSystemTheme(): 'light' | 'dark' {
    return systemThemeQuery.matches ? 'dark' : 'light'
  }

  // 更新当前主题
  function updateCurrentTheme() {
    if (themeMode.value === 'system') {
      currentTheme.value = getSystemTheme()
    } else {
      currentTheme.value = themeMode.value
    }
    applyTheme()
  }

  // 应用主题到 DOM
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', currentTheme.value)
    console.log('[Theme] 主题已应用:', currentTheme.value)
    console.log('[Theme] data-theme 属性:', document.documentElement.getAttribute('data-theme'))
  }

  // 设置主题模式
  function setThemeMode(mode: ThemeMode) {
    themeMode.value = mode
    setSetting(SETTING_KEYS.THEME_MODE, mode)
    updateCurrentTheme()
    console.log('[Theme] 主题模式已切换:', mode)
  }

  // 设置是否显示昨天总结
  function setShowYesterdaySummary(show: boolean) {
    showYesterdaySummary.value = show
    setSettingBoolean(SETTING_KEYS.SHOW_YESTERDAY_SUMMARY, show)
  }

  // 设置是否显示已完成习惯
  function setShowCompletedHabits(show: string | number | boolean) {
    const boolValue = Boolean(show)
    showCompletedHabits.value = boolValue
    setSettingBoolean(SETTING_KEYS.SHOW_COMPLETED_HABITS, boolValue)
  }

  // 设置总结风格
  function setSummaryStyle(style: SummaryStyle) {
    summaryStyle.value = style
    setSetting(SETTING_KEYS.SUMMARY_STYLE, style)
  }

  // 初始化设置
  function initSettings() {
    // 从数据库读取设置
    const savedMode = getSetting(SETTING_KEYS.THEME_MODE) as ThemeMode | ''
    if (savedMode && ['light', 'dark', 'system'].includes(savedMode)) {
      themeMode.value = savedMode
    }
    
    showYesterdaySummary.value = getSettingBoolean(SETTING_KEYS.SHOW_YESTERDAY_SUMMARY, true)
    
    // 初始化显示已完成习惯设置
    showCompletedHabits.value = getSettingBoolean(SETTING_KEYS.SHOW_COMPLETED_HABITS, false)
    
    const savedStyle = getSetting(SETTING_KEYS.SUMMARY_STYLE) as SummaryStyle | ''
    if (savedStyle && ['warm', 'rational', 'off'].includes(savedStyle)) {
      summaryStyle.value = savedStyle
    }
    
    updateCurrentTheme()
    
    // 添加系统主题变化监听
    systemThemeQuery.addEventListener('change', updateCurrentTheme)
  }

  return {
    themeMode,
    currentTheme,
    showYesterdaySummary,
    showCompletedHabits,  // 新增导出
    summaryStyle,
    setThemeMode,
    setShowYesterdaySummary,
    setShowCompletedHabits,  // 新增导出
    setSummaryStyle,
    initSettings
  }
})
