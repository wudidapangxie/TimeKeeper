<script setup lang="ts">
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useCharacterStore } from '@/stores/characterStore'
import ThemeSwitch from '@/components/ThemeSwitch.vue'
import PixelCharacter from '@/components/PixelCharacter.vue'
import CharacterPanel from '@/components/CharacterPanel.vue'

const router = useRouter()
const characterStore = useCharacterStore()
const { awakenCssClasses, modificationCssClasses } = storeToRefs(characterStore)

function goToWork() {
  router.push('/work')
}

function goToLife() {
  router.push('/life')
}

function goToOverview() {
  router.push('/overview')
}

function goToSettings() {
  router.push('/settings')
}

function goToTestData() {
  router.push('/test-data')
}
</script>

<template>
  <div class="home-view">
    <!-- 顶部导航栏 -->
    <header class="home-header">
      <div class="header-spacer"></div>
      <div class="header-actions">
        <ThemeSwitch />
        <button class="settings-btn" @click="goToSettings" title="设置">
          ⚙️
        </button>
      </div>
    </header>

    <!-- 主内容区 -->
    <main class="home-content">
      <h1 class="app-title">Time Keeper</h1>
      <p class="app-subtitle">记录你的每一天</p>

      <!-- 入口按钮 -->
      <div class="entry-buttons">
        <button class="entry-btn entry-work" @click="goToWork">
          <span class="entry-icon">📋</span>
          <span class="entry-label">工作</span>
          <span class="entry-desc">专注高效</span>
        </button>

        <button class="entry-btn entry-life" @click="goToLife">
          <span class="entry-icon">🏠</span>
          <span class="entry-label">生活</span>
          <span class="entry-desc">记录点滴</span>
        </button>

        <button class="entry-btn entry-overview" @click="goToOverview">
          <span class="entry-icon">📊</span>
          <span class="entry-label">总览</span>
          <span class="entry-desc">全局视角</span>
        </button>

        <!-- 测试数据入口（开发环境使用） -->
        <button class="entry-btn entry-test" @click="goToTestData">
          <span class="entry-icon">🧪</span>
          <span class="entry-label">测试数据</span>
          <span class="entry-desc">生成模拟数据</span>
        </button>
      </div>
    </main>
    
    <!-- 像素小人组件 -->
    <PixelCharacter 
      module="overview"
      :modification-css-classes="modificationCssClasses"
      :awaken-css-classes="awakenCssClasses"
      class="pixel-character--home"
    />
    <CharacterPanel />
  </div>
</template>

<style scoped>
.home-view {
  min-height: 100vh;
  background: var(--bg-color);
  display: flex;
  flex-direction: column;
  transition: background-color 0.3s ease;
}

/* 顶部导航栏 */
.home-header {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  padding: var(--spacing-page);
}

.header-spacer {
  flex: 1;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-small);
}

.settings-btn {
  width: 36px;
  height: 36px;
  border: none;
  border-radius: var(--radius-button);
  background: var(--card-bg);
  color: var(--text-primary);
  font-size: 20px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.settings-btn:hover {
  background: var(--border-color);
}

/* 主内容区 */
.home-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px var(--spacing-page);
}

.app-title {
  font-size: 36px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 var(--spacing-small);
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.app-subtitle {
  font-size: var(--font-size-body);
  color: var(--text-secondary);
  margin: 0 0 48px;
}

/* 入口按钮 */
.entry-buttons {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-large);
  width: 100%;
  max-width: 400px;
}

.entry-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 80px;
  padding: 0 var(--spacing-large);
  border: none;
  border-radius: var(--radius-tag);
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: var(--shadow-card);
}

.entry-btn:active {
  transform: scale(0.98);
}

/* 工作入口按钮 - 日间模式 */
.entry-work {
  background: var(--card-bg);
  color: var(--text-primary);
  border: 2px solid var(--work-primary-color, #007aff);
}

.entry-work:hover {
  background: var(--primary-color);
  color: #ffffff;
  transform: translateY(-2px);
}

/* 生活入口按钮 - 日间模式 */
.entry-life {
  background: var(--card-bg);
  color: var(--text-primary);
  border: 2px solid var(--life-primary-color, #ff9500);
}

.entry-life:hover {
  background: var(--life-primary-color, #ff9500);
  color: #ffffff;
  transform: translateY(-2px);
}

/* 总览入口按钮 - 日间模式 */
.entry-overview {
  background: var(--card-bg);
  color: var(--text-primary);
  border: 2px solid #722ed1;
}

.entry-overview:hover {
  background: #722ed1;
  color: #ffffff;
  transform: translateY(-2px);
}

/* 测试数据入口按钮 */
.entry-test {
  background: var(--card-bg);
  color: var(--text-primary);
  border: 2px solid #13c2c2;
}

.entry-test:hover {
  background: #13c2c2;
  color: #ffffff;
  transform: translateY(-2px);
}

.entry-icon {
  font-size: 28px;
  margin-right: var(--spacing-medium);
}

.entry-label {
  font-size: 18px;
  font-weight: 600;
  color: inherit;
  margin-right: var(--spacing-small);
}

.entry-desc {
  font-size: var(--font-size-hint);
  color: var(--text-secondary);
}

/* 移动端适配 */
@media (max-width: 480px) {
  .app-title {
    font-size: 28px;
  }

  .entry-buttons {
    max-width: 100%;
  }

  .entry-label {
    font-size: 16px;
  }
}
</style>