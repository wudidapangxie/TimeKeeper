<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { preloadHolidayData } from '@/services/holiday'
import YesterdayLifePopup from '@/components/YesterdayLifePopup.vue'
import CharacterPanel from '@/components/CharacterPanel.vue'

const route = useRoute()

// 根据当前路由判断主题
const themeClass = computed(() => {
  if (route.path === '/life') return 'life-theme'
  if (route.path === '/overview') return 'overview-theme'
  return 'work-theme'
})

// 预加载节假日数据
onMounted(async () => {
  try {
    await preloadHolidayData()
  } catch (error) {
    console.error('[节假日预加载] 失败:', error)
  }
})
</script>

<template>
  <div id="app" :class="themeClass">
    <!-- 主内容区域 -->
    <main class="main-content">
      <Transition name="page">
        <router-view />
      </Transition>
    </main>
    
    <!-- 昨日生活记录弹窗 -->
    <YesterdayLifePopup />
    
    <!-- 角色面板 -->
    <CharacterPanel />
  </div>
</template>

<style scoped>
#app {
  min-height: 100vh;
  background: var(--bg-color);
}

.main-content {
  min-height: 100vh;
}

/* 页面切换动画 */
.page-enter-active {
  transition: all 0.2s ease-out;
}

.page-leave-active {
  transition: all 0.15s ease-in;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
