<script setup lang="ts">
import { ref, computed } from 'vue'
import { useSettingsStore, type ThemeMode } from '@/stores/settings'

const settingsStore = useSettingsStore()

// 是否显示下拉菜单
const showMenu = ref(false)

// 当前主题模式
const themeMode = computed(() => settingsStore.themeMode)

// 当前实际主题
const currentTheme = computed(() => settingsStore.currentTheme)

// 主题选项
const themeOptions: { value: ThemeMode, label: string, icon: string }[] = [
  { value: 'light', label: '日间模式', icon: '☀️' },
  { value: 'dark', label: '夜间模式', icon: '🌙' },
  { value: 'system', label: '跟随系统', icon: '💻' }
]

// 切换主题
function setTheme(mode: ThemeMode) {
  settingsStore.setThemeMode(mode)
  showMenu.value = false
}

// 获取当前显示的图标
const currentIcon = computed(() => {
  if (themeMode.value === 'system') {
    return '💻'
  }
  return currentTheme.value === 'dark' ? '🌙' : '☀️'
})
</script>

<template>
  <div class="theme-switch">
    <button 
      class="theme-btn"
      @click="showMenu = !showMenu"
      title="切换主题"
    >
      {{ currentIcon }}
    </button>
    
    <!-- 下拉菜单 -->
    <Transition name="menu">
      <div v-if="showMenu" class="theme-menu">
        <button
          v-for="option in themeOptions"
          :key="option.value"
          class="menu-item"
          :class="{ active: themeMode === option.value }"
          @click="setTheme(option.value)"
        >
          <span class="menu-icon">{{ option.icon }}</span>
          <span class="menu-label">{{ option.label }}</span>
          <span v-if="themeMode === option.value" class="menu-check">✓</span>
        </button>
      </div>
    </Transition>
    
    <!-- 点击外部关闭菜单 -->
    <div 
      v-if="showMenu" 
      class="menu-overlay"
      @click="showMenu = false"
    />
  </div>
</template>

<style scoped>
.theme-switch {
  position: relative;
}

.theme-btn {
  width: 36px;
  height: 36px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-button);
  background: var(--card-bg);
  color: var(--text-primary);
  font-size: 20px;
  cursor: pointer;
  transition: background 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.theme-btn:hover {
  border-color: var(--primary-color);
  background: var(--bg-color);
}

.theme-menu {
  position: absolute;
  top: calc(100% + var(--spacing-small));
  right: 0;
  min-width: 140px;
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-modal);
  z-index: 1000;
  overflow: hidden;
}

.menu-item {
  width: 100%;
  padding: 10px 14px;
  border: none;
  background: transparent;
  color: var(--text-primary);
  font-size: var(--font-size-body);
  cursor: pointer;
  transition: background 0.2s ease;
  display: flex;
  align-items: center;
  gap: var(--spacing-small);
}

.menu-item:hover {
  background: var(--bg-color);
}

.menu-item.active {
  color: var(--primary-color);
  background: rgba(24, 144, 255, 0.05);
}

.menu-icon {
  font-size: 16px;
}

.menu-label {
  flex: 1;
}

.menu-check {
  font-size: var(--font-size-body);
  color: var(--primary-color);
}

.menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 999;
}

/* 菜单动画 */
.menu-enter-active,
.menu-leave-active {
  transition: all 0.2s ease;
}

.menu-enter-from,
.menu-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>