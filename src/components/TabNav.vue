<script setup lang="ts">
import { useRoute } from 'vue-router'
import ThemeSwitch from './ThemeSwitch.vue'

const route = useRoute()

const navItems = [
  { path: '/work', label: '工作', icon: '📋' },
  { path: '/life', label: '生活', icon: '🏠' },
  { path: '/overview', label: '总览', icon: '📊' },
  { path: '/settings', label: '设置', icon: '⚙️' }
]
</script>

<template>
  <div class="tab-nav-wrapper">
    <!-- Web 端顶部水平 Tab 导航 -->
    <nav class="web-nav">
      <div class="nav-container">
        <div class="nav-left">
          <router-link
            v-for="item in navItems"
            :key="item.path"
            :to="item.path"
            class="nav-item"
            :class="{ active: route.path === item.path }"
          >
            {{ item.label }}
          </router-link>
        </div>
        <div class="nav-right">
          <ThemeSwitch />
        </div>
      </div>
    </nav>

    <!-- 移动端底部 Tab Bar -->
    <nav class="mobile-nav">
      <router-link
        v-for="item in navItems"
        :key="item.path"
        :to="item.path"
        class="tab-item"
        :class="{ active: route.path === item.path }"
      >
        <span class="tab-icon">{{ item.icon }}</span>
        <span class="tab-label">{{ item.label }}</span>
      </router-link>
    </nav>
  </div>
</template>

<style scoped>
.tab-nav-wrapper {
  /* 包裹层无样式，仅用于修复 fragment 警告 */
}

.web-nav {
  background: var(--card-bg);
  border-bottom: 1px solid var(--border-color);
  padding: 0 16px;
  position: sticky;
  top: 0;
  z-index: 100;
}

.nav-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
  max-width: 800px;
  margin: 0 auto;
  height: 56px;
  padding: 0 16px;
}

.nav-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.nav-right {
  display: flex;
  align-items: center;
}

.nav-item {
  padding: 8px 24px;
  color: var(--text-secondary);
  text-decoration: none;
  font-size: 15px;
  font-weight: 500;
  border-radius: 20px;
  transition: var(--transition);
}

.nav-item:hover {
  color: var(--primary-color);
  background: var(--bg-color);
}

.nav-item.active {
  color: #fff;
  background: var(--primary-color);
}

/* 移动端底部 Tab Bar */
.mobile-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: var(--card-bg);
  border-top: 1px solid var(--border-color);
  display: flex;
  height: 60px;
  padding-bottom: env(safe-area-inset-bottom);
  z-index: 100;
}

.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  color: var(--text-secondary);
  transition: var(--transition);
}

.tab-item.active {
  color: var(--primary-color);
}

.tab-icon {
  font-size: 22px;
  margin-bottom: 2px;
}

.tab-label {
  font-size: 11px;
  font-weight: 500;
}

/* 隐藏移动端导航在 web 端 */
@media (min-width: 768px) {
  .mobile-nav {
    display: none !important;
  }
}

/* 隐藏 web 端导航在移动端 */
@media (max-width: 767px) {
  .web-nav {
    display: none !important;
  }
}
</style>
