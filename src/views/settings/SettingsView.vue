<script setup lang="ts">
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useSettingsStore, type ThemeMode, type SummaryStyle } from '@/stores/settings'
import { ElSwitch, ElRadio, ElRadioGroup } from 'element-plus'

const router = useRouter()
const settingsStore = useSettingsStore()

// 使用 storeToRefs 获取响应式状态
const { themeMode, showYesterdaySummary, showCompletedHabits, summaryStyle } = storeToRefs(settingsStore)

// 返回首页
function goBack() {
  router.push('/')
}

// 主题模式选项
const themeOptions: { value: ThemeMode; label: string; icon: string }[] = [
  { value: 'system', label: '跟随系统', icon: '💻' },
  { value: 'light', label: '日间模式', icon: '☀️' },
  { value: 'dark', label: '夜间模式', icon: '🌙' }
]

// 总结风格选项
const summaryStyleOptions: { value: SummaryStyle; label: string }[] = [
  { value: 'warm', label: '温暖' },
  { value: 'rational', label: '理性' },
  { value: 'off', label: '关闭' }
]

function setThemeMode(mode: string | number | boolean | undefined) {
  if (mode && typeof mode === 'string') {
    settingsStore.setThemeMode(mode as ThemeMode)
  }
}

function toggleShowSummary() {
  settingsStore.setShowYesterdaySummary(!showYesterdaySummary.value)
}

function setStyle(style: string | number | boolean | undefined) {
  if (style && typeof style === 'string') {
    settingsStore.setSummaryStyle(style as SummaryStyle)
  }
}
</script>

<template>
  <div class="settings-view">
    <!-- 顶部导航栏 -->
    <header class="view-header">
      <button class="back-btn" @click="goBack">
        ← 返回
      </button>
      <h1 class="view-title">⚙️ 设置</h1>
      <div class="header-spacer"></div>
    </header>

    <!-- 设置内容 -->
    <main class="settings-content">
      <div class="settings-card">
        <!-- 显示昨日总结 -->
        <div class="setting-item">
          <div class="setting-title">
            <span class="setting-icon">📝</span>
            <span>显示昨日总结</span>
          </div>
          <ElSwitch 
            v-model="showYesterdaySummary" 
            active-color="#1890ff"
            inactive-color="#d9d9d9"
            @change="toggleShowSummary"
          />
        </div>

        <!-- 分割线 -->
        <div class="setting-divider"></div>

        <!-- 显示已完成习惯 -->
        <div class="setting-item">
          <div class="setting-title">
            <span class="setting-icon">✅</span>
            <span>显示已完成习惯</span>
            <span class="setting-hint">一次性习惯完成后显示在底部</span>
          </div>
          <ElSwitch 
            v-model="showCompletedHabits" 
            active-color="#1890ff"
            inactive-color="#d9d9d9"
            @change="settingsStore.setShowCompletedHabits"
          />
        </div>

        <!-- 分割线 -->
        <div class="setting-divider"></div>

        <!-- 日夜模式设置 -->
        <div class="setting-item">
          <div class="setting-title">
            <span class="setting-icon">🎨</span>
            <span>日夜模式</span>
          </div>
        </div>
        <div class="setting-radio-group">
          <ElRadioGroup v-model="themeMode" @change="setThemeMode">
            <ElRadio 
              v-for="option in themeOptions" 
              :key="option.value" 
              :label="option.value"
            >
              <span class="radio-icon">{{ option.icon }}</span>
              <span>{{ option.label }}</span>
            </ElRadio>
          </ElRadioGroup>
        </div>

        <!-- 分割线 -->
        <div class="setting-divider"></div>

        <!-- 总结风格 -->
        <div class="setting-item">
          <div class="setting-title">
            <span class="setting-icon">🎭</span>
            <span>总结风格</span>
            <span class="setting-hint">预留功能</span>
          </div>
        </div>
        <div class="setting-radio-group">
          <ElRadioGroup v-model="summaryStyle" @change="setStyle">
            <ElRadio 
              v-for="option in summaryStyleOptions" 
              :key="option.value" 
              :label="option.value"
            >
              {{ option.label }}
            </ElRadio>
          </ElRadioGroup>
        </div>

        <!-- 分割线 -->
        <div class="setting-divider"></div>

        <!-- 关于 -->
        <div class="setting-item">
          <div class="setting-title">
            <span class="setting-icon">ℹ️</span>
            <span>关于</span>
          </div>
          <span class="setting-value">Time Keeper v1.0</span>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.settings-view {
  min-height: 100vh;
  background: var(--bg-color);
}

/* 顶部导航栏 */
.view-header {
  display: flex;
  align-items: center;
  padding: var(--spacing-page);
  background: var(--card-bg);
  border-bottom: 1px solid var(--border-color);
  position: sticky;
  top: 0;
  z-index: 100;
}

.back-btn {
  padding: 8px 16px;
  border: none;
  background: transparent;
  color: var(--text-primary);
  border-radius: var(--radius-button);
  font-size: var(--font-size-body);
  cursor: pointer;
  transition: background 0.2s ease;
}

.back-btn:hover {
  background: var(--bg-color);
}

.view-title {
  flex: 1;
  text-align: center;
  font-size: var(--font-size-card-title);
  font-weight: var(--font-weight-card-title);
  color: var(--text-primary);
  margin: 0;
}

.header-spacer {
  width: 70px;
}

/* 设置内容 */
.settings-content {
  padding: var(--spacing-page);
  max-width: 500px;
  margin: 0 auto;
}

.settings-card {
  background: var(--card-bg);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

/* 设置项 */
.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 48px;
  padding: 0 var(--spacing-card-padding);
}

.setting-title {
  display: flex;
  align-items: center;
  gap: var(--spacing-small);
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-body);
  color: var(--text-primary);
}

.setting-icon {
  font-size: var(--font-size-card-title);
}

.setting-hint {
  font-size: var(--font-size-hint);
  font-weight: 400;
  color: var(--text-hint);
  margin-left: var(--spacing-small);
}

.setting-value {
  font-size: var(--font-size-body);
  color: var(--text-secondary);
}

/* 分割线 */
.setting-divider {
  height: 1px;
  background: var(--border-color);
  margin: 0 var(--spacing-card-padding);
}

/* 单选按钮组 */
.setting-radio-group {
  padding: var(--spacing-small) var(--spacing-card-padding) var(--spacing-card-padding);
}

.radio-icon {
  margin-right: 4px;
}
</style>