<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useCharacterStore } from '@/stores/characterStore'
import PixelCharacter from './PixelCharacter.vue'

const characterStore = useCharacterStore()
const { 
  character, 
  totalCoins,
  isAwakenUnlocked,
  awakenCssClasses,
  showLv15Message,
  showLv20Message
} = storeToRefs(characterStore)

// 升级阈值
const LEVEL_THRESHOLDS: Record<number, number> = {
  1: 50, 2: 100, 3: 200, 4: 400, 5: 600,
  6: 800, 7: 1000, 8: 1200, 9: 1500, 10: 2000
}

// 获取升级所需经验
function getExpNeeded(level: number): number {
  return LEVEL_THRESHOLDS[level] || level * 200
}

// 购买结果消息
const purchaseMessage = ref('')
const showPurchaseMessage = ref(false)
const messageType = ref<'success' | 'error'>('success')

// 异化工坊状态
const showModWorkshop = ref(false)
const activeModTab = ref<'decorative' | 'attribute'>('decorative')

// 关闭面板
function handleClose() {
  characterStore.closePanel()
}

// 打开异化工坊
function openModWorkshop() {
  showModWorkshop.value = true
}

// 返回主界面
function goBack() {
  showModWorkshop.value = false
}

// 购买装饰改造
function handleDecorativePurchase(modId: string, price: number) {
  const result = characterStore.buyModification('decorative', modId, price)
  purchaseMessage.value = result.message
  showPurchaseMessage.value = true
  messageType.value = result.success ? 'success' : 'error'
  setTimeout(() => {
    showPurchaseMessage.value = false
  }, 2000)
}

// 购买属性改造
function handleAttributePurchase(modId: string, price: number) {
  const result = characterStore.buyModification('attribute', modId, price)
  purchaseMessage.value = result.message
  showPurchaseMessage.value = true
  messageType.value = result.success ? 'success' : 'error'
  setTimeout(() => {
    showPurchaseMessage.value = false
  }, 2000)
}

// 计算当前模块类型（用于异化生物样式）
const currentModule = computed((): 'work' | 'life' | 'habit' | 'overview' => {
  return characterStore.currentModule || 'habit'
})

// ===== 固定改造项目数据 =====
interface DecorativeMod {
  id: string
  name: string
  description: string
  price: number
}

interface AttributeMod {
  id: string
  name: string
  description: string
  basePrice: number
  maxStacks: number
}

// 装饰改造列表（固定8个）
const DECORATIVE_MODS: DecorativeMod[] = [
  { id: 'shadow_aura', name: '暗影光晕', description: '异化生物周围加一圈主题色光晕', price: 100 },
  { id: 'particle_trail', name: '粒子尾迹', description: '浮动时拖出粒子轨迹', price: 150 },
  { id: 'lightning_crack', name: '闪电裂纹', description: '核心表面出现闪电状裂纹动画', price: 200 },
  { id: 'soul_chain', name: '灵魂锁链', description: '触须之间加链状连接线', price: 250 },
  { id: 'void_eye', name: '虚空之眼', description: '面具裂缝中额外长出第2只眼', price: 300 },
  { id: 'fog_wreath', name: '雾气缠绕', description: '底部雾气变厚上升包裹下半身', price: 200 },
  { id: 'stardust_ring', name: '星尘环绕', description: '碎片环变为星尘粒子效果', price: 350 },
  { id: 'dark_matter_coat', name: '暗物质外衣', description: '整体加一层半透明暗物质纹理', price: 500 }
]

// 属性改造列表（固定4个）
const ATTRIBUTE_MODS: AttributeMod[] = [
  { id: 'knowledge_boost', name: '知识增幅', description: '知识经验获取加5%', basePrice: 300, maxStacks: 10 },
  { id: 'sports_boost', name: '运动增幅', description: '运动经验获取加5%', basePrice: 300, maxStacks: 10 },
  { id: 'wealth_boost', name: '财富增幅', description: '财富经验获取加5%', basePrice: 300, maxStacks: 10 },
  { id: 'health_boost', name: '健康增幅', description: '健康经验获取加5%', basePrice: 300, maxStacks: 10 }
]

// 获取装饰改造的购买状态
function isDecorativeOwned(modId: string): boolean {
  return characterStore.checkDecorativeOwned(modId)
}

// 获取属性改造的叠加次数
function getAttributeStacks(modId: string): number {
  return characterStore.getModStacks(modId)
}

// 获取属性改造的当前价格
function getAttributePrice(modId: string): number {
  return characterStore.getModPrice(modId)
}

function handleAttributeChanged(e: Event) {
  const detail = (e as CustomEvent).detail?.attributeChanges
  if (!detail) return
  
  const attrNameMap: Record<string, string> = {
    '知识': 'knowledge',
    '运动': 'sports',
    '财富': 'wealth',
    '健康': 'health'
  }
  
  detail.forEach((attr: { name: string }) => {
    const attrKey = attrNameMap[attr.name]
    if (attrKey) {
      const bar = document.querySelector(`.progress-fill.${attrKey}`)
      if (bar) {
        bar.classList.add('attr-highlight')
        setTimeout(() => {
          bar.classList.remove('attr-highlight')
        }, 2000)
      }
    }
  })
}

onMounted(() => {
  window.addEventListener('attribute-changed', handleAttributeChanged)
})

onUnmounted(() => {
  window.removeEventListener('attribute-changed', handleAttributeChanged)
})
</script>

<template>
  <!-- 角色面板 -->
  <div class="character-panel" :class="{ open: characterStore.isPanelOpen }">
    <!-- 遮罩层 -->
    <div class="panel-overlay" @click="handleClose"></div>
    
    <!-- 面板内容 -->
    <div class="panel-content">
      <!-- 关闭按钮 -->
      <button class="close-btn" @click="handleClose">✕</button>
      
      <!-- 顶部角色展示 -->
      <div class="panel-header">
        <div class="character-display">
          <PixelCharacter 
            :show-item-effects="true" 
            :module="currentModule"
            :modification-css-classes="characterStore.modificationCssClasses"
            :awaken-css-classes="awakenCssClasses"
          />
        </div>
        <div class="coin-display">
          💰 <span class="coin-amount">{{ totalCoins }}</span>
        </div>
        <!-- 异化工坊入口 -->
        <button v-if="!showModWorkshop" class="mod-workshop-btn" @click="openModWorkshop">
          ⚗️ 异化工坊
        </button>
        <!-- 返回按钮 -->
        <button v-else class="back-btn" @click="goBack">
          ← 返回
        </button>
      </div>
      
      <!-- 主内容区域（角色面板） -->
      <div v-if="!showModWorkshop" class="main-content-area">
        <!-- 属性列表 -->
        <div class="attributes-section">
        <!-- 知识属性 -->
        <div class="attribute-item">
          <div class="attribute-header">
            <span class="attribute-icon">📚</span>
            <span :class="['attribute-name', { awakened: characterStore.isAwakened('knowledge') }]">知识</span>
            <span class="attribute-level">Lv.{{ character?.knowledge_level || 1 }}</span>
            <span v-if="characterStore.isAwakened('knowledge')" class="awakened-badge">已觉醒</span>
          </div>
          <div class="progress-bar">
            <div 
              class="progress-fill knowledge" 
              :style="{ width: characterStore.getLevelProgress('knowledge') + '%' }"
            ></div>
          </div>
          <div class="exp-text">
            {{ character?.knowledge_exp || 0 }} / {{ getExpNeeded(character?.knowledge_level || 1) }}
          </div>
          <!-- 觉醒进度条（Lv.10后显示，未觉醒时） -->
          <div v-if="isAwakenUnlocked && !characterStore.isAwakened('knowledge')" class="awaken-progress">
            <div class="awaken-bar-label">觉醒进度</div>
            <div class="awaken-bar">
              <div 
                class="awaken-fill knowledge" 
                :style="{ width: characterStore.getAwakenProgress('knowledge') + '%' }"
              ></div>
            </div>
            <div class="awaken-text">{{ character?.knowledge_exp || 0 }} / 300</div>
          </div>
        </div>
        
        <!-- 运动属性 -->
        <div class="attribute-item">
          <div class="attribute-header">
            <span class="attribute-icon">💪</span>
            <span :class="['attribute-name', { awakened: characterStore.isAwakened('sports') }]">运动</span>
            <span class="attribute-level">Lv.{{ character?.sports_level || 1 }}</span>
            <span v-if="characterStore.isAwakened('sports')" class="awakened-badge">已觉醒</span>
          </div>
          <div class="progress-bar">
            <div 
              class="progress-fill sports" 
              :style="{ width: characterStore.getLevelProgress('sports') + '%' }"
            ></div>
          </div>
          <div class="exp-text">
            {{ character?.sports_exp || 0 }} / {{ getExpNeeded(character?.sports_level || 1) }}
          </div>
          <!-- 觉醒进度条 -->
          <div v-if="isAwakenUnlocked && !characterStore.isAwakened('sports')" class="awaken-progress">
            <div class="awaken-bar-label">觉醒进度</div>
            <div class="awaken-bar">
              <div 
                class="awaken-fill sports" 
                :style="{ width: characterStore.getAwakenProgress('sports') + '%' }"
              ></div>
            </div>
            <div class="awaken-text">{{ character?.sports_exp || 0 }} / 300</div>
          </div>
        </div>
        
        <!-- 财富属性 -->
        <div class="attribute-item">
          <div class="attribute-header">
            <span class="attribute-icon">💰</span>
            <span :class="['attribute-name', { awakened: characterStore.isAwakened('wealth') }]">财富</span>
            <span class="attribute-level">Lv.{{ character?.wealth_level || 1 }}</span>
            <span v-if="characterStore.isAwakened('wealth')" class="awakened-badge">已觉醒</span>
          </div>
          <div class="progress-bar">
            <div 
              class="progress-fill wealth" 
              :style="{ width: characterStore.getLevelProgress('wealth') + '%' }"
            ></div>
          </div>
          <div class="exp-text">
            {{ character?.wealth_exp || 0 }} / {{ getExpNeeded(character?.wealth_level || 1) }}
          </div>
          <!-- 觉醒进度条 -->
          <div v-if="isAwakenUnlocked && !characterStore.isAwakened('wealth')" class="awaken-progress">
            <div class="awaken-bar-label">觉醒进度</div>
            <div class="awaken-bar">
              <div 
                class="awaken-fill wealth" 
                :style="{ width: characterStore.getAwakenProgress('wealth') + '%' }"
              ></div>
            </div>
            <div class="awaken-text">{{ character?.wealth_exp || 0 }} / 300</div>
          </div>
        </div>
        
        <!-- 健康属性 -->
        <div class="attribute-item">
          <div class="attribute-header">
            <span class="attribute-icon">❤️</span>
            <span :class="['attribute-name', { awakened: characterStore.isAwakened('health') }]">健康</span>
            <span class="attribute-level">Lv.{{ character?.health_level || 1 }}</span>
            <span v-if="characterStore.isAwakened('health')" class="awakened-badge">已觉醒</span>
          </div>
          <div class="progress-bar">
            <div 
              class="progress-fill health" 
              :style="{ width: characterStore.getLevelProgress('health') + '%' }"
            ></div>
          </div>
          <div class="exp-text">
            {{ character?.health_exp || 0 }} / {{ getExpNeeded(character?.health_level || 1) }}
          </div>
          <!-- 觉醒进度条 -->
          <div v-if="isAwakenUnlocked && !characterStore.isAwakened('health')" class="awaken-progress">
            <div class="awaken-bar-label">觉醒进度</div>
            <div class="awaken-bar">
              <div 
                class="awaken-fill health" 
                :style="{ width: characterStore.getAwakenProgress('health') + '%' }"
              ></div>
            </div>
            <div class="awaken-text">{{ character?.health_exp || 0 }} / 300</div>
          </div>
        </div>
      </div>
      
      <!-- Lv.15临界点提示 -->
      <div v-if="showLv15Message" class="critical-message">
        觉醒临界点已至，属性之力正在凝聚
      </div>
      
      <!-- Lv.20终极形态提示 -->
      <div v-if="showLv20Message" class="ultimate-message">
        终极形态觉醒，混沌之力已完全聚合
      </div>
      </div><!-- 关闭 main-content-area -->
      
      <!-- 异化工坊区域 -->
      <div v-if="showModWorkshop" class="mod-workshop-section">
        <h3 class="workshop-title">⚗️ 异化工坊</h3>
        
        <!-- Tab切换 -->
        <div class="mod-tabs">
          <button 
            class="mod-tab" 
            :class="{ active: activeModTab === 'decorative' }"
            @click="activeModTab = 'decorative'"
          >
            装饰改造
          </button>
          <button 
            class="mod-tab" 
            :class="{ active: activeModTab === 'attribute' }"
            @click="activeModTab = 'attribute'"
          >
            属性改造
          </button>
        </div>
        
        <!-- 装饰改造列表 -->
        <div v-if="activeModTab === 'decorative'" class="mod-list">
          <div 
            v-for="mod in DECORATIVE_MODS" 
            :key="mod.id"
            class="mod-item"
          >
            <div class="mod-info">
              <div class="mod-name">{{ mod.name }}</div>
              <div class="mod-desc">{{ mod.description }}</div>
            </div>
            <div class="mod-action">
              <div v-if="isDecorativeOwned(mod.id)" class="mod-owned">已改造</div>
              <template v-else>
                <div class="mod-price">💰 {{ mod.price }}</div>
                <button 
                  class="mod-buy-btn"
                  @click="handleDecorativePurchase(mod.id, mod.price)"
                >
                  改造
                </button>
              </template>
            </div>
          </div>
        </div>
        
        <!-- 属性改造列表 -->
        <div v-if="activeModTab === 'attribute'" class="mod-list">
          <div 
            v-for="mod in ATTRIBUTE_MODS" 
            :key="mod.id"
            class="mod-item"
          >
            <div class="mod-info">
              <div class="mod-name">{{ mod.name }}</div>
              <div class="mod-desc">{{ mod.description }}</div>
              <div class="mod-stacks">
                当前叠加: <span class="stacks-count">{{ getAttributeStacks(mod.id) }}/{{ mod.maxStacks }}</span>
              </div>
            </div>
            <div class="mod-action">
              <template v-if="getAttributeStacks(mod.id) >= mod.maxStacks">
                <div class="mod-maxed">已满级</div>
              </template>
              <template v-else>
                <div class="mod-price">💰 {{ getAttributePrice(mod.id) }}</div>
                <button 
                  class="mod-buy-btn"
                  @click="handleAttributePurchase(mod.id, getAttributePrice(mod.id))"
                >
                  升级
                </button>
              </template>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 购买结果消息 -->
      <Transition name="fade">
        <div v-if="showPurchaseMessage" class="purchase-message" :class="messageType">
          {{ purchaseMessage }}
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.character-panel {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  max-width: 400px;
  z-index: 2000;
  pointer-events: none;
  transition: transform 0.3s ease;
  transform: translateX(100%);
}

.character-panel.open {
  transform: translateX(0);
  pointer-events: auto;
}

.panel-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
}

.panel-content {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  max-width: 400px;
  background: rgba(30, 30, 40, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 16px 0 0 16px;
  padding: 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.close-btn {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 32px;
  height: 32px;
  border: none;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  font-size: 18px;
  border-radius: 50%;
  cursor: pointer;
  transition: background 0.2s;
  z-index: 10;
}

.close-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

/* 顶部角色展示 */
.panel-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding-top: 20px;
}

.character-display {
  width: 128px;
  height: 128px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.coin-display {
  font-size: 20px;
  color: #ffd700;
  font-weight: bold;
}

.coin-amount {
  font-size: 24px;
}

/* 属性列表 */
.attributes-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.attribute-item {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 12px;
}

.attribute-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.attribute-icon {
  font-size: 20px;
}

.attribute-name {
  flex: 1;
  font-size: 16px;
  font-weight: 600;
  color: #fff;
}

.attribute-level {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.7);
  font-weight: 600;
}

.progress-bar {
  height: 8px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 4px;
}

.progress-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s ease;
}

.progress-fill.knowledge {
  background: linear-gradient(90deg, #007aff, #5ac8fa);
}

.progress-fill.sports {
  background: linear-gradient(90deg, #ff3b30, #ff6b6b);
}

.progress-fill.wealth {
  background: linear-gradient(90deg, #ffd700, #ffec8b);
}

.progress-fill.health {
  background: linear-gradient(90deg, #34c759, #7ee08a);
}

.progress-fill.attr-highlight.knowledge {
  filter: brightness(1.3);
  box-shadow: 0 0 10px #007aff;
}

.progress-fill.attr-highlight.sports {
  filter: brightness(1.3);
  box-shadow: 0 0 10px #ff3b30;
}

.progress-fill.attr-highlight.wealth {
  filter: brightness(1.3);
  box-shadow: 0 0 10px #ffd700;
}

.progress-fill.attr-highlight.health {
  filter: brightness(1.3);
  box-shadow: 0 0 10px #34c759;
}

.exp-text {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
  text-align: right;
}

/* 购买消息 */
.purchase-message {
  position: fixed;
  bottom: 100px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.8);
  color: #fff;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 14px;
  z-index: 3000;
  white-space: nowrap;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* ===== 日夜模式适配 ===== */
/* 使用 data-theme 属性，与项目现有系统保持一致 */

/* 日间模式（默认） */
.panel-content {
  background: rgba(255, 255, 255, 0.98);
}

.attribute-item {
  background: rgba(0, 0, 0, 0.05);
}

.attribute-name,
.item-name,
.shop-title {
  color: #1c1c1e;
}

.attribute-level,
.item-desc,
.exp-text {
  color: rgba(0, 0, 0, 0.6);
}

.shop-item {
  background: rgba(255, 255, 255, 0.95);
  border: 1px solid #e5e5e7;
}

.close-btn {
  background: rgba(0, 0, 0, 0.05);
  color: #1c1c1e;
}

.close-btn:hover {
  background: rgba(0, 0, 0, 0.1);
}

/* 夜间模式 */
[data-theme="dark"] .panel-content {
  background: rgba(0, 0, 0, 0.85);
}

[data-theme="dark"] .attribute-item {
  background: rgba(255, 255, 255, 0.05);
}

[data-theme="dark"] .attribute-name {
  color: #f2f2f7;
}

[data-theme="dark"] .attribute-level,
[data-theme="dark"] .exp-text {
  color: rgba(255, 255, 255, 0.6);
}

[data-theme="dark"] .close-btn {
  background: rgba(255, 255, 255, 0.1);
  color: #f2f2f7;
}

[data-theme="dark"] .close-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

/* ===== 异化工坊样式 ===== */

/* 异化工坊按钮 */
.mod-workshop-btn {
  padding: 10px 20px;
  border: none;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.mod-workshop-btn:hover {
  transform: scale(1.05);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

/* 返回按钮 */
.back-btn {
  padding: 8px 16px;
  border: none;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  font-size: 14px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.back-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

/* 异化工坊区域 */
.mod-workshop-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow-y: auto;
}

.workshop-title {
  font-size: 18px;
  font-weight: 600;
  color: #fff;
  margin: 0;
  text-align: center;
}

/* Tab切换 */
.mod-tabs {
  display: flex;
  gap: 8px;
  background: rgba(255, 255, 255, 0.05);
  padding: 4px;
  border-radius: 12px;
}

.mod-tab {
  flex: 1;
  padding: 10px 16px;
  border: none;
  background: transparent;
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.mod-tab.active {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
}

.mod-tab:hover:not(.active) {
  color: #fff;
}

/* 改造列表 */
.mod-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.mod-item {
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 12px;
}

.mod-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.mod-name {
  font-size: 15px;
  font-weight: 600;
  color: #fff;
}

.mod-desc {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

.mod-stacks {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
  margin-top: 4px;
}

.stacks-count {
  color: #667eea;
  font-weight: 600;
}

.mod-action {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.mod-price {
  font-size: 14px;
  color: #ffd700;
  font-weight: 600;
}

.mod-buy-btn {
  padding: 8px 16px;
  border: none;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.mod-buy-btn:hover {
  transform: scale(1.05);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.mod-owned {
  padding: 8px 16px;
  background: rgba(76, 175, 80, 0.2);
  color: #4CAF50;
  font-size: 14px;
  font-weight: 600;
  border-radius: 8px;
  border: 1px solid rgba(76, 175, 80, 0.3);
}

.mod-maxed {
  padding: 8px 16px;
  background: rgba(255, 193, 7, 0.2);
  color: #FFC107;
  font-size: 14px;
  font-weight: 600;
  border-radius: 8px;
  border: 1px solid rgba(255, 193, 7, 0.3);
}

/* 购买消息样式 */
.purchase-message.success {
  background: rgba(76, 175, 80, 0.9);
  color: #fff;
}

.purchase-message.error {
  background: rgba(244, 67, 54, 0.9);
  color: #fff;
}

/* 日间模式异化工坊 */
[data-theme="light"] .mod-workshop-btn,
[data-theme="light"] .back-btn {
  background: rgba(0, 0, 0, 0.05);
  color: #1c1c1e;
}

[data-theme="light"] .mod-workshop-btn:hover,
[data-theme="light"] .back-btn:hover {
  background: rgba(0, 0, 0, 0.1);
}

[data-theme="light"] .workshop-title,
[data-theme="light"] .mod-name {
  color: #1c1c1e;
}

[data-theme="light"] .mod-desc,
[data-theme="light"] .mod-stacks {
  color: rgba(0, 0, 0, 0.6);
}

[data-theme="light"] .mod-item {
  background: rgba(255, 255, 255, 0.95);
  border: 1px solid #e5e5e7;
}

[data-theme="light"] .mod-tabs {
  background: rgba(0, 0, 0, 0.05);
}

[data-theme="light"] .mod-tab {
  color: rgba(0, 0, 0, 0.6);
}

[data-theme="light"] .mod-tab.active {
  color: #fff;
}

[data-theme="light"] .mod-owned {
  background: rgba(76, 175, 80, 0.1);
  color: #388E3C;
  border-color: rgba(76, 175, 80, 0.3);
}

[data-theme="light"] .mod-maxed {
  background: rgba(255, 193, 7, 0.1);
  color: #F57C00;
  border-color: rgba(255, 193, 7, 0.3);
}

/* 移动端适配 */
@media (max-width: 480px) {
  .mod-item {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .mod-action {
    width: 100%;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
  }
}

/* 觉醒进度条样式 */
.awaken-progress {
  margin-top: 6px;
  padding-top: 6px;
}

.awaken-bar-label {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.6);
  margin-bottom: 4px;
}

.awaken-bar {
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  overflow: hidden;
}

.awaken-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.3s ease;
}

.awaken-fill.knowledge {
  background: linear-gradient(90deg, #4A90D9, #6BB3FF);
}

.awaken-fill.sports {
  background: linear-gradient(90deg, #ff3b30, #ff6b5b);
}

.awaken-fill.wealth {
  background: linear-gradient(90deg, #FFD700, #FFEC8B);
}

.awaken-fill.health {
  background: linear-gradient(90deg, #34c759, #5dd85d);
}

.awaken-text {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.5);
  margin-top: 2px;
}

/* 已觉醒标签 */
.awakened-badge {
  font-size: 10px;
  padding: 2px 6px;
  background: linear-gradient(90deg, #ff3b30, #ff6b5b);
  color: #fff;
  border-radius: 4px;
  margin-left: 6px;
  font-weight: 600;
}

.attribute-name.awakened {
  font-weight: 700;
  color: #ff6b5b;
}

/* Lv.15临界点提示 */
.critical-message {
  text-align: center;
  padding: 12px;
  margin: 12px 0;
  background: linear-gradient(90deg, rgba(74, 144, 217, 0.2), rgba(255, 59, 48, 0.2));
  border-radius: 8px;
  color: #6BB3FF;
  font-size: 12px;
  font-weight: 600;
  animation: critical-glow 3s ease-in-out;
}

@keyframes critical-glow {
  0%, 100% {
    opacity: 0.8;
    box-shadow: 0 0 5px rgba(74, 144, 217, 0.3);
  }
  50% {
    opacity: 1;
    box-shadow: 0 0 15px rgba(74, 144, 217, 0.6);
  }
}

/* Lv.20终极形态提示 */
.ultimate-message {
  text-align: center;
  padding: 12px;
  margin: 12px 0;
  background: conic-gradient(from 0deg, rgba(74, 144, 217, 0.2), rgba(255, 59, 48, 0.2), rgba(255, 215, 0, 0.2), rgba(52, 199, 89, 0.2), rgba(74, 144, 217, 0.2));
  border-radius: 8px;
  color: #FFD700;
  font-size: 12px;
  font-weight: 700;
  animation: ultimate-glow 3s ease-in-out;
}

@keyframes ultimate-glow {
  0%, 100% {
    opacity: 0.9;
    box-shadow: 0 0 10px rgba(255, 215, 0, 0.4);
  }
  50% {
    opacity: 1;
    box-shadow: 0 0 25px rgba(255, 215, 0, 0.8);
  }
}

[data-theme="light"] .awaken-bar {
  background: rgba(0, 0, 0, 0.1);
}

[data-theme="light"] .awaken-bar-label,
[data-theme="light"] .awaken-text {
  color: rgba(0, 0, 0, 0.5);
}

[data-theme="light"] .attribute-name.awakened {
  color: #ff3b30;
}

[data-theme="light"] .critical-message {
  color: #4A90D9;
}

[data-theme="light"] .ultimate-message {
  color: #FFD700;
}
</style>
