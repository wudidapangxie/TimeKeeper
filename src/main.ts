import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import App from './App.vue'
import router from './router'
import './styles/variables.css'
import './styles/work-theme.css'
import './styles/life-theme.css'
import { initDatabase } from './db/index'
import { useSettingsStore } from './stores/settings'

// 初始化数据库
initDatabase().then(() => {
  console.log('[DB] 数据库初始化完成')
  
  // 数据库初始化后再挂载测试函数
  import('./utils/characterTest')
  
  const app = createApp(App)
  const pinia = createPinia()
  
  app.use(pinia)
  app.use(router)
  app.use(ElementPlus)
  app.mount('#app')
  
  const settingsStore = useSettingsStore()
  settingsStore.initSettings()
  
  console.log('[App] 应用启动完成')
}).catch(err => {
  console.error('[DB] 数据库初始化失败:', err)
})