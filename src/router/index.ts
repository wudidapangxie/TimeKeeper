import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/home/HomeView.vue'
import WorkView from '@/views/work/WorkView.vue'
import LifeView from '@/views/life/LifeView.vue'
import OverviewView from '@/views/overview/OverviewView.vue'
import WeekView from '@/views/week/WeekView.vue'
import SettingsView from '@/views/settings/SettingsView.vue'
import TestDataView from '@/views/TestDataView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView
    },
    {
      path: '/work',
      name: 'work',
      component: WorkView
    },
    {
      path: '/life',
      name: 'life',
      component: LifeView
    },
    {
      path: '/overview',
      name: 'overview',
      component: OverviewView
    },
    {
      path: '/week',
      name: 'week',
      component: WeekView
    },
    {
      path: '/settings',
      name: 'settings',
      component: SettingsView
    },
    {
      path: '/test-data',
      name: 'test-data',
      component: TestDataView
    }
  ]
})

export default router
