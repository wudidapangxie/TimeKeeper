﻿﻿﻿﻿﻿<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useCharacterStore } from '@/stores/characterStore'
import { showFloatText, triggerScreenShake, showLevelUpOverlay } from '@/utils/visualEffects'

const characterStore = useCharacterStore()

// 金币动画数据
const coins = ref<{ id: number; x: number }[]>([])
let coinId = 0

// 飘字数据
const floatTexts = ref<{ id: number; text: string; color: string; x: number }[]>([])
let floatTextId = 0

// 图标飘出数据
const floatIcons = ref<{ id: number; icon: string; x: number }[]>([])
let floatIconId = 0

// 动画状态
const isJumping = ref(false)
const isLevelUp = ref(false)
const glowEffect = ref<string | null>(null)
const armsUp = ref(false)

// 庆祝动画状态
const isCelebrating = ref(false)
let celebratingLock = false  // 动画锁，防止重复触发

// 长按检测
let longPressTimer: number | null = null
const isLongPressing = ref(false)
const specialAction = ref<'dance' | 'wave' | 'jump' | null>(null)

// 鼓励文字气泡
const encouragementBubble = ref('')
const showEncouragement = ref(false)

// 不互动状态
const idleState = ref<'active' | 'bored' | 'tired' | 'sleeping'>('active')
let idleTimer: number | null = null
const zzzIcons = ref<{ id: number }[]>([])
let zzzId = 0

// 鼓励文字
const ENCOURAGEMENT_TEXTS = [
  "加油！",
  "你真棒！🌟",
  "继续加油！",
  "今天也是美好的一天！☀️",
  "相信自己！✨"
]

// 习惯类型外观（从父组件传入）
const props = defineProps<{
  habitTypes?: string[]
  mode?: 'record' | 'habit'
  showItemEffects?: boolean  // 是否显示道具效果
  module?: 'work' | 'life' | 'habit' | 'overview'  // 模块类型
  level?: number  // 等级
  evolvedClass?: string  // 进化阶段类名
  modificationCssClasses?: string[]  // 装饰改造CSS类列表
  awakenCssClasses?: string[]  // 觉醒CSS类列表
}>()

// 模块类型，默认为 'habit'
const moduleType = computed(() => {
  const type = props.module || 'habit'
  console.log('[PixelCharacter] module prop =', props.module, ', resolved =', type)
  return type
})

// 等级，优先使用props，否则从store获取总等级
const currentLevel = computed(() => {
  if (props.level) return props.level
  
  const char = characterStore.character
  if (char) {
    return char.knowledge_level || 1
  }
  
  return 1
})

// 进化阶段类名（按等级划分，每个等级有独特外观）
const evolvedStageClass = computed(() => {
  const lv = currentLevel.value
  return `evolved-stage-${Math.min(lv, 10)}`
})

// 等级样式变量（用于Lv.11+的脉动效果）
const levelStyleVars = computed(() => {
  const lv = currentLevel.value
  
  if (lv >= 11 && lv <= 14) {
    return {
      '--pulse-opacity': 'true',
    }
  }
  
  return {}
})

// 检测装饰改造是否拥有
const hasShadowAura = computed(() => 
  props.modificationCssClasses?.includes('mod-shadow-aura') ?? false
)
const hasParticleTrail = computed(() => 
  props.modificationCssClasses?.includes('mod-particle-trail') ?? false
)
const hasLightningCrack = computed(() => 
  props.modificationCssClasses?.includes('mod-lightning-crack') ?? false
)
const hasSoulChain = computed(() => 
  props.modificationCssClasses?.includes('mod-soul-chain') ?? false
)
const hasVoidEye = computed(() => 
  props.modificationCssClasses?.includes('mod-void-eye') ?? false
)
const hasFogWreath = computed(() => 
  props.modificationCssClasses?.includes('mod-fog-wreath') ?? false
)
const hasStardustRing = computed(() => 
  props.modificationCssClasses?.includes('mod-stardust-ring') ?? false
)
const hasDarkMatterCoat = computed(() => 
  props.modificationCssClasses?.includes('mod-dark-matter-coat') ?? false
)

// 播放改造特效动画
const playingEffect = ref<string | null>(null)

function playModificationEffect(modId: string) {
  playingEffect.value = modId
  
  setTimeout(() => {
    playingEffect.value = null
  }, 2000)
}

// 添加金币动画
function addCoinAnimation() {
  for (let i = 0; i < 3; i++) {
    const id = coinId++
    setTimeout(() => {
      coins.value.push({ id, x: Math.random() * 40 - 20 })
      setTimeout(() => {
        coins.value = coins.value.filter(c => c.id !== id)
      }, 800)
    }, i * 100)
  }
  
  isJumping.value = true
  setTimeout(() => {
    isJumping.value = false
  }, 500)
}

// 添加飘字
function addFloatText(text: string, color: string) {
  const id = floatTextId++
  floatTexts.value.push({ id, text, color, x: Math.random() * 30 - 15 })
  setTimeout(() => {
    floatTexts.value = floatTexts.value.filter(t => t.id !== id)
  }, 1500)
}

// 添加图标飘出
function addFloatIcon(icon: string) {
  const id = floatIconId++
  floatIcons.value.push({ id, icon, x: Math.random() * 20 - 10 })
  setTimeout(() => {
    floatIcons.value = floatIcons.value.filter(i => i.id !== id)
  }, 1500)
}

// 添加发光效果
function addGlowEffect(type: 'knowledge' | 'health' | 'sports' | 'wealth') {
  glowEffect.value = type
  setTimeout(() => {
    glowEffect.value = null
  }, 2000)
}

// 添加运动举手动画
function addSportsAnimation() {
  armsUp.value = true
  setTimeout(() => {
    armsUp.value = false
  }, 2000)
}

// 添加升级动画
function triggerLevelUpAnimation(level: number) {
  isLevelUp.value = true
  
  const pixelEl = document.querySelector('.pixel-character')
  if (pixelEl) {
    const rect = pixelEl.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top - 50
    
    const text = level === 10 ? `Lv.${level} 觉醒槽解锁！` : `Lv.${level} 进化！`
    showFloatText(text, '#FFD700', centerX, centerY, {
      fontSize: 24,
      duration: 2000,
      isLevelUp: true
    })
    
    triggerScreenShake('strong')
    
    showLevelUpOverlay(pixelEl as HTMLElement, 2000)
  }
  
  setTimeout(() => {
    isLevelUp.value = false
  }, 500)
}

onMounted(() => {
  console.log('[PixelCharacter] module=', moduleType.value, 'class=pixel-character--' + moduleType.value)
  characterStore.initCharacter(moduleType.value)
  startIdleTimer()
  
  window.addEventListener('click', resetIdleTimer)
  window.addEventListener('keydown', resetIdleTimer)
  window.addEventListener('scroll', resetIdleTimer)
  window.addEventListener('mousemove', resetIdleTimer)
  
  window.addEventListener('pixel-character-celebrate', onCelebrate as EventListener)
  window.addEventListener('modification-purchased', onModificationPurchased as EventListener)
  
  console.log('[PixelCharacter] level=', currentLevel.value, 'evolvedClass=', evolvedStageClass.value)
})

function onModificationPurchased(event: CustomEvent<{ modId: string; module: string }>) {
  const { modId, module } = event.detail
  
  if (module !== moduleType.value) return
  
  playModificationEffect(modId)
  
  const modNames: Record<string, string> = {
    shadow_aura: '暗影光晕',
    particle_trail: '粒子尾迹',
    lightning_crack: '闪电裂纹',
    soul_chain: '灵魂锁链',
    void_eye: '虚空之眼',
    fog_wreath: '雾气缠绕',
    stardust_ring: '星尘环绕',
    dark_matter_coat: '暗物质外衣'
  }
  
  const modName = modNames[modId] || modId
  addFloatText(`${modName}改造成功！`, '#4CAF50')
  
  triggerScreenShake('light')
}

watch(moduleType, (newModule) => {
  console.log('[PixelCharacter] module changed to:', newModule)
  characterStore.initCharacter(newModule)
})

onUnmounted(() => {
  clearIdleTimer()
  clearLongPressTimer()
  
  // 移除全局操作监听
  window.removeEventListener('click', resetIdleTimer)
  window.removeEventListener('keydown', resetIdleTimer)
  window.removeEventListener('scroll', resetIdleTimer)
  window.removeEventListener('mousemove', resetIdleTimer)
  
  // 移除庆祝事件监听
  window.removeEventListener('pixel-character-celebrate', onCelebrate as EventListener)
  window.removeEventListener('modification-purchased', onModificationPurchased as EventListener)
})

// 处理庆祝事件
function onCelebrate(event: CustomEvent<{ type: 'work' | 'life' | 'habit' }>) {
  const { type } = event.detail
  
  // 只响应当前模块类型的事件
  if (type !== moduleType.value) return
  
  // 如果动画锁已激活，不触发新动画
  if (celebratingLock) return
  
  // 激活动画锁
  celebratingLock = true
  isCelebrating.value = true
  
  // 2秒后移除动画类并释放锁
  setTimeout(() => {
    isCelebrating.value = false
    celebratingLock = false
  }, 2000)
}

// ===== 长按检测 =====

function handleMouseDown() {
  longPressTimer = window.setTimeout(() => {
    triggerLongPressAction()
  }, 3000)
}

function handleMouseUp() {
  clearLongPressTimer()
}

function clearLongPressTimer() {
  if (longPressTimer) {
    clearTimeout(longPressTimer)
    longPressTimer = null
  }
}

function triggerLongPressAction() {
  // 随机选择特殊动作
  const actions: ('dance' | 'wave' | 'jump')[] = ['dance', 'wave', 'jump']
  const randomAction = actions[Math.floor(Math.random() * actions.length)]
  
  specialAction.value = randomAction
  isLongPressing.value = true
  
  // 显示鼓励文字气泡
  const randomText = ENCOURAGEMENT_TEXTS[Math.floor(Math.random() * ENCOURAGEMENT_TEXTS.length)]
  encouragementBubble.value = randomText
  showEncouragement.value = true
  
  // 3秒后清除
  setTimeout(() => {
    specialAction.value = null
    isLongPressing.value = false
    showEncouragement.value = false
  }, 3000)
}

// ===== 不互动状态检测 =====

function startIdleTimer() {
  idleTimer = window.setTimeout(() => {
    if (idleState.value === 'active') {
      idleState.value = 'bored'
      addZzzIcon()
      
      // 5分钟后进入疲倦状态
      idleTimer = window.setTimeout(() => {
        if (idleState.value === 'bored') {
          idleState.value = 'tired'
          
          // 10分钟后进入睡着状态
          idleTimer = window.setTimeout(() => {
            if (idleState.value === 'tired') {
              idleState.value = 'sleeping'
              addZzzIcon()
            }
          }, 10 * 60 * 1000) // 10分钟
        }
      }, 5 * 60 * 1000) // 5分钟
    }
  }, 5 * 60 * 1000) // 5分钟
}

function resetIdleTimer() {
  clearIdleTimer()
  if (idleState.value !== 'active') {
    idleState.value = 'active'
    zzzIcons.value = []
  }
  startIdleTimer()
}

function clearIdleTimer() {
  if (idleTimer) {
    clearTimeout(idleTimer)
    idleTimer = null
  }
}

function addZzzIcon() {
  const id = zzzId++
  zzzIcons.value.push({ id })
  setTimeout(() => {
    zzzIcons.value = zzzIcons.value.filter(z => z.id !== id)
  }, 2000)
}

function handleClick() {
  resetIdleTimer()
  
  clearLongPressTimer()
  
  characterStore.openPanel(moduleType.value)
}

defineExpose({
  addCoinAnimation,
  addFloatText,
  addFloatIcon,
  addGlowEffect,
  addSportsAnimation,
  triggerLevelUpAnimation
})
</script>

<template>
  <div 
    class="pixel-character" 
    @click="handleClick"
    @mousedown="handleMouseDown"
    @mouseup="handleMouseUp"
    @mouseleave="handleMouseUp"
    :style="levelStyleVars"
    :class="[
      'pixel-character--' + moduleType,
      evolvedStageClass,
      {
        jumping: isJumping,
        'level-up': isLevelUp,
        'idle-bored': idleState === 'bored',
        'idle-tired': idleState === 'tired',
        'idle-sleeping': idleState === 'sleeping',
        'special-dance': specialAction === 'dance',
        'special-wave': specialAction === 'wave',
        'special-jump': specialAction === 'jump',
        celebrating: isCelebrating,
        ...(props.modificationCssClasses || []).reduce((acc, cls) => ({ ...acc, [cls]: true }), {}),
        ...(props.awakenCssClasses || []).reduce((acc, cls) => ({ ...acc, [cls]: true }), {})
      }
    ]"
  >
    <!-- 鼓励文字气泡 -->
    <div v-if="showEncouragement" class="encouragement-bubble">
      {{ encouragementBubble }}
    </div>
    
    <!-- Zzz 飘出效果 -->
    <div v-for="zzz in zzzIcons" :key="zzz.id" class="zzz-icon">Zzz</div>
    
    <!-- 异化生物容器 -->
    <div class="alien-container">
      <!-- 底部消散粒子 -->
      <div class="dissipation-particles">
        <div class="particle p1"></div>
        <div class="particle p2"></div>
        <div class="particle p3"></div>
        <div class="particle p4"></div>
        <div class="particle p5"></div>
      </div>
      
      <!-- 碎片环容�?-->
      <div class="shard-ring-container">
        <!-- 内层碎片�?-->
        <div class="shard-ring ring-inner">
          <div class="shard s1"></div>
          <div class="shard s2"></div>
          <div class="shard s3"></div>
          <div class="shard s4"></div>
        </div>
        <!-- 中层碎片�?-->
        <div class="shard-ring ring-middle">
          <div class="shard s1"></div>
          <div class="shard s2"></div>
          <div class="shard s3"></div>
          <div class="shard s4"></div>
        </div>
        <!-- 外层碎片�?-->
        <div class="shard-ring ring-outer">
          <div class="shard s1"></div>
          <div class="shard s2"></div>
          <div class="shard s3"></div>
          <div class="shard s4"></div>
          <div class="shard s5"></div>
          <div class="shard s6"></div>
        </div>
      </div>
      
      <!-- 触须容器 -->
      <div class="tentacles-container">
        <!-- 左侧触须 -->
        <div class="tentacle t1"></div>
        <div class="tentacle t2"></div>
        <!-- 右侧触须 -->
        <div class="tentacle t3"></div>
        <div class="tentacle t4"></div>
        <!-- 背部触须 -->
        <div class="tentacle t5"></div>
      </div>
      
      <!-- 核心容器 -->
      <div class="alien-core">
        <!-- 核心裂纹 -->
        <div class="core-crack crack1"></div>
        <div class="core-crack crack2"></div>
        
        <!-- 金色晶体（财富觉醒） -->
        <div class="wealth-crystals">
          <div class="crystal c1"></div>
          <div class="crystal c2"></div>
          <div class="crystal c3"></div>
        </div>
        
        <!-- 面具容器 -->
        <div class="alien-mask">
          <!-- 竖瞳 -->
          <div class="mask-pupil"></div>
          <!-- 面具裂缝 -->
          <div class="mask-crack"></div>
        </div>
      </div>
      
      <!-- 全知之眼（知识觉醒，替代面具�?-->
      <div class="all-knowing-eye">
        <div class="eye-core"></div>
        <div class="eye-pupil"></div>
        <div class="rune-ring">
          <div class="rune r1"></div>
          <div class="rune r2"></div>
          <div class="rune r3"></div>
        </div>
      </div>
      
      <!-- 绿色光环（健康觉醒） -->
      <div class="health-aura"></div>
      
      <!-- 总览角色特有：背部附属触�?-->
      <div v-if="moduleType === 'overview'" class="overview-tentacles">
        <div class="overview-tentacle ot1">
          <div class="tentacle-end">📖</div>
        </div>
        <div class="overview-tentacle ot2">
          <div class="tentacle-end">⚙️</div>
        </div>
        <div class="overview-tentacle ot3">
          <div class="tentacle-end">🌱</div>
        </div>
        <div class="overview-tentacle ot4">
          <div class="tentacle-end">💎</div>
        </div>
      </div>
      
      <!-- 总览角色特有：碎裂面�?-->
      <div v-if="moduleType === 'overview'" class="overview-mask">
        <div class="mask-half mask-left"></div>
        <div class="mask-half mask-right"></div>
        <div class="mask-pupil-large"></div>
      </div>
      
      <!-- 装饰改造特效 -->
      
      <!-- 暗影光晕 -->
      <div v-if="hasShadowAura" class="mod-effect shadow-aura">
        <div class="aura-ring" :class="{ 'playing': playingEffect === 'shadow_aura' }"></div>
      </div>
      
      <!-- 粒子尾迹 -->
      <div v-if="hasParticleTrail" class="mod-effect particle-trail">
        <div class="trail-particle p1" :class="{ 'playing': playingEffect === 'particle_trail' }"></div>
        <div class="trail-particle p2" :class="{ 'playing': playingEffect === 'particle_trail' }"></div>
        <div class="trail-particle p3" :class="{ 'playing': playingEffect === 'particle_trail' }"></div>
      </div>
      
      <!-- 闪电裂纹 -->
      <div v-if="hasLightningCrack" class="mod-effect lightning-crack">
        <div class="lightning-bolt" :class="{ 'playing': playingEffect === 'lightning_crack' }"></div>
        <div class="crack-lines">
          <div class="crack-line cl1"></div>
          <div class="crack-line cl2"></div>
          <div class="crack-line cl3"></div>
        </div>
      </div>
      
      <!-- 灵魂锁链 -->
      <div v-if="hasSoulChain" class="mod-effect soul-chain">
        <div class="chain-container" :class="{ 'playing': playingEffect === 'soul_chain' }">
          <div class="chain-link l1"></div>
          <div class="chain-link l2"></div>
          <div class="chain-link l3"></div>
          <div class="chain-link l4"></div>
          <div class="chain-link l5"></div>
          <div class="chain-link l6"></div>
        </div>
      </div>
      
      <!-- 虚空之眼 -->
      <div v-if="hasVoidEye" class="mod-effect void-eye">
        <div class="eye-container" :class="{ 'playing': playingEffect === 'void_eye' }">
          <div class="eye-ball"></div>
          <div class="eye-pupil"></div>
        </div>
      </div>
      
      <!-- 雾气缠绕 -->
      <div v-if="hasFogWreath" class="mod-effect fog-wreath">
        <div class="fog-cloud" :class="{ 'playing': playingEffect === 'fog_wreath' }"></div>
      </div>
      
      <!-- 星尘环绕 -->
      <div v-if="hasStardustRing" class="mod-effect stardust-ring">
        <div class="stardust-particles">
          <div class="stardust s1"></div>
          <div class="stardust s2"></div>
          <div class="stardust s3"></div>
          <div class="stardust s4"></div>
          <div class="stardust s5"></div>
          <div class="stardust s6"></div>
          <div class="stardust s7"></div>
          <div class="stardust s8"></div>
        </div>
      </div>
      
      <!-- 暗物质外衣 -->
      <div v-if="hasDarkMatterCoat" class="mod-effect dark-matter-coat" :class="{ 'playing': playingEffect === 'dark_matter_coat' }"></div>
    </div>
    
    <!-- 金币动画 -->
    <div v-for="coin in coins" :key="coin.id" class="coin" :style="{ '--coin-x': coin.x + 'px' }"></div>
    
    <!-- 飘字 -->
    <div v-for="text in floatTexts" :key="text.id" class="float-text" :style="{ '--text-x': text.x + 'px', color: text.color }">{{ text.text }}</div>
    
    <!-- 飘图�?-->
    <div v-for="icon in floatIcons" :key="icon.id" class="float-icon" :style="{ '--icon-x': icon.x + 'px' }">{{ icon.icon }}</div>
    
    <div class="click-hint">点击展开</div>
  </div>
</template>

<style scoped>
.pixel-character {
  position: fixed;
  right: 20px;
  bottom: 80px;
  z-index: 999;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-5px);
  }
}

.pixel-character:hover {
  animation-play-state: paused;
}

.pixel-character:hover .click-hint {
  opacity: 1;
}

/* 总览角色尺寸稍大 */
.pixel-character--overview {
  transform: scale(1.1);
}

/* 首页异化生物尺寸更大 */
.pixel-character--home {
  transform: scale(1.5);
}

/* 异化生物容器 */
.alien-container {
  width: 64px;
  height: 64px;
  position: relative;
  image-rendering: pixelated;
}

/* ===== 核心 ===== */
.alien-core {
  width: 32px;
  height: 32px;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  clip-path: polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%);
  animation: core-rotate 20s linear infinite;
  z-index: 2;
}

@keyframes core-rotate {
  from {
    transform: translate(-50%, -50%) rotate(0deg);
  }
  to {
    transform: translate(-50%, -50%) rotate(360deg);
  }
}

/* 核心裂纹 */
.core-crack {
  position: absolute;
  width: 1px;
  background: rgba(255, 255, 255, 0.3);
  animation: crack-pulse 2s ease-in-out infinite;
}

@keyframes crack-pulse {
  0%, 100% {
    opacity: 0.3;
  }
  50% {
    opacity: 0.8;
  }
}

.core-crack.crack1 {
  top: 20%;
  left: 50%;
  height: 60%;
  transform: translateX(-50%) rotate(-30deg);
}

.core-crack.crack2 {
  top: 20%;
  left: 50%;
  height: 60%;
  transform: translateX(-50%) rotate(30deg);
}

/* ===== 面具 ===== */
.alien-mask {
  width: 14px;
  height: 14px;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  clip-path: polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%);
  z-index: 3;
}

/* 竖瞳 */
.mask-pupil {
  width: 4px;
  height: 8px;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  border-radius: 2px;
}

/* 面具裂缝 */
.mask-crack {
  position: absolute;
  top: 0;
  left: 50%;
  width: 1px;
  height: 100%;
  background: rgba(255, 255, 255, 0.5);
  opacity: 0;
}

/* ===== 触须 ===== */
.tentacles-container {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 100%;
  height: 100%;
  z-index: 1;
}

.tentacle {
  position: absolute;
  width: 2px;
  height: 16px;
  border-radius: 1px;
  transform-origin: top center;
}

.tentacle.t1 {
  top: 8px;
  left: 12px;
  animation: tentacle-sway 2s ease-in-out infinite;
}

.tentacle.t2 {
  top: 10px;
  left: 8px;
  animation: tentacle-sway 2.5s ease-in-out infinite 0.3s;
}

.tentacle.t3 {
  top: 8px;
  right: 12px;
  animation: tentacle-sway 2s ease-in-out infinite reverse;
}

.tentacle.t4 {
  top: 10px;
  right: 8px;
  animation: tentacle-sway 2.5s ease-in-out infinite 0.3s reverse;
}

.tentacle.t5 {
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  animation: tentacle-sway 3s ease-in-out infinite;
}

@keyframes tentacle-sway {
  0%, 100% {
    transform: rotate(-20deg);
  }
  50% {
    transform: rotate(-10deg);
  }
}

/* ===== 碎片�?===== */
.shard-ring-container {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 100%;
  height: 100%;
  z-index: 0;
}

.shard-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
}

.shard-ring.ring-inner {
  animation: ring-rotate-inner 8s linear infinite;
}

.shard-ring.ring-middle {
  animation: ring-rotate-middle 12s linear infinite reverse;
}

.shard-ring.ring-outer {
  animation: ring-rotate-outer 16s linear infinite;
}

@keyframes ring-rotate-inner {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes ring-rotate-middle {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes ring-rotate-outer {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.shard {
  position: absolute;
  width: 2px;
  height: 2px;
  background: currentColor;
}

/* 内层碎片 */
.ring-inner .shard {
  top: -16px;
  left: -1px;
}
.ring-inner .s2 { transform: rotate(90deg) translateX(-16px) translateY(0); }
.ring-inner .s3 { transform: rotate(180deg) translateX(-16px) translateY(0); }
.ring-inner .s4 { transform: rotate(270deg) translateX(-16px) translateY(0); }

/* 中层碎片 */
.ring-middle .shard {
  top: -22px;
  left: -1px;
}
.ring-middle .s2 { transform: rotate(90deg) translateX(-22px) translateY(0); }
.ring-middle .s3 { transform: rotate(180deg) translateX(-22px) translateY(0); }
.ring-middle .s4 { transform: rotate(270deg) translateX(-22px) translateY(0); }

/* 外层碎片 */
.ring-outer .shard {
  top: -28px;
  left: -1px;
}
.ring-outer .s2 { transform: rotate(60deg) translateX(-28px) translateY(0); }
.ring-outer .s3 { transform: rotate(120deg) translateX(-28px) translateY(0); }
.ring-outer .s4 { transform: rotate(180deg) translateX(-28px) translateY(0); }
.ring-outer .s5 { transform: rotate(240deg) translateX(-28px) translateY(0); }
.ring-outer .s6 { transform: rotate(300deg) translateX(-28px) translateY(0); }

/* ===== 底部消散粒子 ===== */
.dissipation-particles {
  position: absolute;
  bottom: 4px;
  left: 50%;
  transform: translateX(-50%);
  width: 40px;
  height: 20px;
  z-index: 0;
}

.particle {
  position: absolute;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  animation: particle-dissipate 3s ease-out infinite;
}

.particle.p1 {
  left: 4px;
  animation-delay: 0s;
}

.particle.p2 {
  left: 12px;
  animation-delay: 0.5s;
}

.particle.p3 {
  left: 20px;
  animation-delay: 1s;
}

.particle.p4 {
  left: 28px;
  animation-delay: 1.5s;
}

.particle.p5 {
  left: 36px;
  animation-delay: 2s;
}

@keyframes particle-dissipate {
  0% {
    opacity: 0.6;
    transform: translateY(0);
  }
  100% {
    opacity: 0;
    transform: translateY(-20px);
  }
}

/* ===== 等级阶段样式 ===== */

/* Lv.1: 只有1�?2px的模糊圆�?*/
.evolved-stage-1 {
}

.evolved-stage-1 .alien-core {
  width: 12px;
  height: 12px;
  opacity: 0.6;
  clip-path: circle(50%);
  animation: none;
}

.evolved-stage-1 .core-crack,
.evolved-stage-1 .tentacle,
.evolved-stage-1 .shard-ring,
.evolved-stage-1 .alien-mask,
.evolved-stage-1 .dissipation-particles {
  opacity: 0 !important;
  display: none !important;
}

/* Lv.2: 15px菱形，微弱主题色 */
.evolved-stage-2 {
}

.evolved-stage-2 .alien-core {
  width: 15px;
  height: 15px;
  opacity: 0.6;
  clip-path: polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%);
  animation: none;
}

.evolved-stage-2 .core-crack,
.evolved-stage-2 .tentacle,
.evolved-stage-2 .shard-ring,
.evolved-stage-2 .alien-mask,
.evolved-stage-2 .dissipation-particles {
  opacity: 0 !important;
  display: none !important;
}

/* Lv.3: 18px不规则四边形，主题色50%，第1条裂纹 */
.evolved-stage-3 {
}

.evolved-stage-3 .alien-core {
  width: 18px;
  height: 18px;
  opacity: 0.8;
  clip-path: polygon(50% 0%, 100% 30%, 80% 100%, 20% 100%, 0% 30%);
  animation: none;
}

.evolved-stage-3 .core-crack.crack1 {
  opacity: 0.5;
}

.evolved-stage-3 .core-crack.crack2,
.evolved-stage-3 .tentacle,
.evolved-stage-3 .shard-ring,
.evolved-stage-3 .alien-mask,
.evolved-stage-3 .dissipation-particles {
  opacity: 0 !important;
  display: none !important;
}

/* Lv.4: 20px五边形，主题色80%，2条裂纹，面具轮廓 */
.evolved-stage-4 {
}

.evolved-stage-4 .alien-core {
  width: 20px;
  height: 20px;
  opacity: 0.9;
  clip-path: polygon(50% 0%, 100% 25%, 85% 100%, 15% 100%, 0% 25%);
  animation: none;
}

.evolved-stage-4 .core-crack {
  opacity: 0.6;
}

.evolved-stage-4 .alien-mask {
  opacity: 0.3;
  display: block;
  filter: blur(1px);
}

.evolved-stage-4 .tentacle,
.evolved-stage-4 .shard-ring,
.evolved-stage-4 .dissipation-particles {
  opacity: 0 !important;
  display: none !important;
}

/* Lv.5: 完整五边形20x30px，渐变，1根触须，2个碎片，面具0.8 */
.evolved-stage-5 {
}

.evolved-stage-5 .alien-core {
  width: 20px;
  height: 30px;
  opacity: 1.0;
  clip-path: polygon(50% 0%, 100% 20%, 100% 80%, 50% 100%, 0% 80%, 0% 20%);
  animation: core-rotate 20s linear infinite;
}

.evolved-stage-5 .core-crack {
  opacity: 0.8;
}

.evolved-stage-5 .tentacle.t1 {
  opacity: 1;
  display: block;
  width: 3px;
  height: 20px;
}

.evolved-stage-5 .tentacle.t2,
.evolved-stage-5 .tentacle.t3,
.evolved-stage-5 .tentacle.t4,
.evolved-stage-5 .tentacle.t5 {
  opacity: 0 !important;
  display: none !important;
}

.evolved-stage-5 .shard-ring.ring-inner {
  opacity: 1;
  display: block;
}

.evolved-stage-5 .shard-ring.ring-middle,
.evolved-stage-5 .shard-ring.ring-outer {
  opacity: 0 !important;
  display: none !important;
}

.evolved-stage-5 .alien-mask {
  opacity: 0.8;
  display: block;
}

.evolved-stage-5 .mask-crack {
  opacity: 1;
}

.evolved-stage-5 .dissipation-particles {
  opacity: 0.3;
}

/* Lv.6: �?根触须，4个碎片，面具0.9 */
.evolved-stage-6 {
  filter: brightness(0.95) contrast(1) saturate(1);
}

.evolved-stage-6 .alien-core {
  width: 22px;
  height: 32px;
  opacity: 1.0;
  animation: core-rotate 18s linear infinite;
}

.evolved-stage-6 .tentacle.t1,
.evolved-stage-6 .tentacle.t2 {
  opacity: 1;
  display: block;
  width: 3px;
  height: 20px;
}

.evolved-stage-6 .tentacle.t3,
.evolved-stage-6 .tentacle.t4,
.evolved-stage-6 .tentacle.t5 {
  opacity: 0 !important;
  display: none !important;
}

.evolved-stage-6 .shard-ring.ring-inner,
.evolved-stage-6 .shard-ring.ring-middle {
  opacity: 1;
  display: block;
}

.evolved-stage-6 .shard-ring.ring-outer {
  opacity: 0 !important;
  display: none !important;
}

.evolved-stage-6 .alien-mask {
  opacity: 0.9;
  display: block;
}

.evolved-stage-6 .dissipation-particles {
  opacity: 0.4;
}

/* Lv.7: �?根触须（背部），密集碎片，竖瞳若隐若�?*/
.evolved-stage-7 {
  filter: brightness(1) contrast(1.1) saturate(1.1);
}

.evolved-stage-7 .alien-core {
  width: 24px;
  height: 34px;
  opacity: 1.0;
  animation: core-rotate 16s linear infinite;
}

.evolved-stage-7 .tentacle.t1,
.evolved-stage-7 .tentacle.t2,
.evolved-stage-7 .tentacle.t5 {
  opacity: 1;
  display: block;
  width: 3px;
  height: 24px;
}

.evolved-stage-7 .tentacle.t3,
.evolved-stage-7 .tentacle.t4 {
  opacity: 0 !important;
  display: none !important;
}

.evolved-stage-7 .shard-ring {
  opacity: 1;
  display: block;
}

.evolved-stage-7 .alien-mask {
  opacity: 0.7;
  display: block;
}

.evolved-stage-7 .mask-pupil {
  opacity: 0.5;
}

.evolved-stage-7 .dissipation-particles {
  opacity: 0.5;
}

/* Lv.8: 4根触须（2�?�?背）�?个碎片，竖瞳清晰 */
.evolved-stage-8 {
  filter: brightness(1) contrast(1.1) saturate(1.2);
}

.evolved-stage-8 .alien-core {
  width: 26px;
  height: 36px;
  opacity: 1.0;
  animation: core-rotate 14s linear infinite;
}

.evolved-stage-8 .tentacle.t1,
.evolved-stage-8 .tentacle.t2,
.evolved-stage-8 .tentacle.t3,
.evolved-stage-8 .tentacle.t5 {
  opacity: 1;
  display: block;
  width: 3px;
  height: 24px;
}

.evolved-stage-8 .tentacle.t4 {
  opacity: 0 !important;
  display: none !important;
}

.evolved-stage-8 .shard-ring {
  opacity: 1;
  display: block;
}

.evolved-stage-8 .alien-mask {
  opacity: 0.8;
  display: block;
}

.evolved-stage-8 .mask-pupil {
  opacity: 1;
}

.evolved-stage-8 .dissipation-particles {
  opacity: 0.6;
}

/* Lv.9: 4根触须全部粗壮，碎片环加快旋转，面具接近完全碎裂 */
.evolved-stage-9 {
  filter: brightness(1.1) contrast(1.2) saturate(1.2);
}

.evolved-stage-9 .alien-core {
  width: 28px;
  height: 38px;
  opacity: 1.0;
  animation: core-rotate 12s linear infinite;
}

.evolved-stage-9 .tentacle {
  opacity: 1 !important;
  display: block !important;
  width: 4px;
  height: 26px;
}

.evolved-stage-9 .shard-ring {
  opacity: 1;
  display: block;
}

.evolved-stage-9 .shard-ring.ring-inner {
  animation-duration: 4s;
}

.evolved-stage-9 .shard-ring.ring-middle {
  animation-duration: 6s;
}

.evolved-stage-9 .shard-ring.ring-outer {
  animation-duration: 8s;
}

.evolved-stage-9 .alien-mask {
  opacity: 0.9;
  display: block;
  filter: blur(0.5px);
}

.evolved-stage-9 .mask-crack {
  opacity: 1;
  background: rgba(255, 255, 255, 0.6);
}

.evolved-stage-9 .dissipation-particles {
  opacity: 0.7;
}

/* Lv.10: 核心发光，面具完全碎裂发光，触须扭曲粗壮�?个碎�?*/
.evolved-stage-10 {
  filter: brightness(1.2) contrast(1.3) saturate(1.3);
}

.evolved-stage-10 .alien-core {
  width: 30px;
  height: 40px;
  opacity: 1.0;
  box-shadow: 0 0 15px var(--theme-color), 0 0 30px var(--theme-color);
  animation: core-rotate 10s linear infinite;
}

.evolved-stage-10 .tentacle {
  opacity: 1 !important;
  display: block !important;
  width: 5px;
  height: 28px;
}

.evolved-stage-10 .shard-ring {
  opacity: 1;
  display: block;
}

.evolved-stage-10 .shard-ring.ring-inner {
  animation-duration: 3s;
}

.evolved-stage-10 .shard-ring.ring-middle {
  animation-duration: 5s;
}

.evolved-stage-10 .shard-ring.ring-outer {
  animation-duration: 7s;
}

.evolved-stage-10 .alien-mask {
  opacity: 1;
  display: block;
  box-shadow: 0 0 10px var(--theme-color);
}

.evolved-stage-10 .mask-crack {
  opacity: 1;
  background: rgba(255, 215, 0, 0.8);
}

.evolved-stage-10 .dissipation-particles {
  opacity: 0.5;
}

/* Lv.15+: 终极形�?*/
.evolved-stage-10.evolved-stage-15,
.evolved-stage-10.evolved-stage-16,
.evolved-stage-10.evolved-stage-17,
.evolved-stage-10.evolved-stage-18,
.evolved-stage-10.evolved-stage-19,
.evolved-stage-10.evolved-stage-20 {
  filter: brightness(1.4) contrast(1.4) saturate(1.5);
}

.evolved-stage-10.evolved-stage-15 .alien-core,
.evolved-stage-10.evolved-stage-16 .alien-core,
.evolved-stage-10.evolved-stage-17 .alien-core,
.evolved-stage-10.evolved-stage-18 .alien-core,
.evolved-stage-10.evolved-stage-19 .alien-core,
.evolved-stage-10.evolved-stage-20 .alien-core {
  width: 36px;
  height: 46px;
  box-shadow: 0 0 20px var(--theme-color), 0 0 40px var(--theme-color), 0 0 60px var(--theme-color);
}

/* Lv.20: 终极形�?*/
.evolved-stage-10.evolved-stage-20 {
  filter: brightness(1.5) contrast(1.5) saturate(1.6);
}

.evolved-stage-10.evolved-stage-20 .alien-core {
  box-shadow: 0 0 30px var(--theme-color), 0 0 60px var(--theme-color), 0 0 90px var(--theme-color);
}

/* ===== 夜间模式适配 ===== */
.dark-mode .evolved-stage-1 .alien-core { opacity: 0.32; }
.dark-mode .evolved-stage-2 .alien-core { opacity: 0.48; }
.dark-mode .evolved-stage-3 .alien-core { opacity: 0.64; }
.dark-mode .evolved-stage-4 .alien-core { opacity: 0.72; }
.dark-mode .evolved-stage-5 .alien-core,
.dark-mode .evolved-stage-6 .alien-core,
.dark-mode .evolved-stage-7 .alien-core,
.dark-mode .evolved-stage-8 .alien-core,
.dark-mode .evolved-stage-9 .alien-core { opacity: 0.8; }
.dark-mode .evolved-stage-10 .alien-core { box-shadow: 0 0 10px var(--theme-color), 0 0 20px var(--theme-color); }
.dark-mode .evolved-stage-10.evolved-stage-15 .alien-core,
.dark-mode .evolved-stage-10.evolved-stage-16 .alien-core,
.dark-mode .evolved-stage-10.evolved-stage-17 .alien-core,
.dark-mode .evolved-stage-10.evolved-stage-18 .alien-core,
.dark-mode .evolved-stage-10.evolved-stage-19 .alien-core,
.dark-mode .evolved-stage-10.evolved-stage-20 .alien-core {
  box-shadow: 0 0 15px var(--theme-color), 0 0 30px var(--theme-color), 0 0 45px var(--theme-color);
}

/* 夜间模式：工作模块 - 蓝色更亮 */
.dark-mode .pixel-character--work .alien-core {
  background: linear-gradient(135deg, #5B9BD5 0%, #3A7AB8 100%);
}
.dark-mode .pixel-character--work .alien-mask {
  background: rgba(91, 155, 213, 0.85);
}
.dark-mode .pixel-character--work .mask-pupil {
  background: #3A7AB8;
}
.dark-mode .pixel-character--work .tentacle {
  background: #5B9BD5;
}
.dark-mode .pixel-character--work .shard-ring {
  color: #5B9BD5;
}
.dark-mode .pixel-character--work .particle {
  background: #5B9BD5;
}

/* 夜间模式：生活模块 - 橙色更亮 */
.dark-mode .pixel-character--life .alien-core {
  background: linear-gradient(135deg, #E8953A 0%, #C67A2A 100%);
}
.dark-mode .pixel-character--life .alien-mask {
  background: rgba(232, 149, 58, 0.85);
}
.dark-mode .pixel-character--life .mask-pupil {
  background: #C67A2A;
}
.dark-mode .pixel-character--life .tentacle {
  background: #E8953A;
}
.dark-mode .pixel-character--life .shard-ring {
  color: #E8953A;
}
.dark-mode .pixel-character--life .particle {
  background: #E8953A;
}

/* 夜间模式：习惯模块 - 绿色更亮 */
.dark-mode .pixel-character--habit .alien-core {
  background: linear-gradient(135deg, #5CB85C 0%, #388E3C 100%);
}
.dark-mode .pixel-character--habit .alien-mask {
  background: rgba(92, 184, 92, 0.85);
}
.dark-mode .pixel-character--habit .mask-pupil {
  background: #388E3C;
}
.dark-mode .pixel-character--habit .tentacle {
  background: #5CB85C;
}
.dark-mode .pixel-character--habit .shard-ring {
  color: #5CB85C;
}
.dark-mode .pixel-character--habit .particle {
  background: #5CB85C;
}

/* 夜间模式：混沌聚合体 - 三色更亮 */
.dark-mode .pixel-character--overview .alien-core {
  background: conic-gradient(from 0deg, #5B9BD5 0deg 120deg, #E8953A 120deg 240deg, #5CB85C 240deg 360deg);
}
.dark-mode .pixel-character--overview .tentacle.t1,
.dark-mode .pixel-character--overview .tentacle.t2 {
  background: #5B9BD5;
}
.dark-mode .pixel-character--overview .tentacle.t3,
.dark-mode .pixel-character--overview .tentacle.t4 {
  background: #E8953A;
}
.dark-mode .pixel-character--overview .tentacle.t5 {
  background: #5CB85C;
}
.dark-mode .pixel-character--overview .ring-inner {
  color: #5B9BD5;
}
.dark-mode .pixel-character--overview .ring-middle {
  color: #E8953A;
}
.dark-mode .pixel-character--overview .ring-outer {
  color: #5CB85C;
}
.dark-mode .pixel-character--overview .particle.p1,
.dark-mode .pixel-character--overview .particle.p2 {
  background: #5B9BD5;
}
.dark-mode .pixel-character--overview .particle.p3 {
  background: #E8953A;
}
.dark-mode .pixel-character--overview .particle.p4,
.dark-mode .pixel-character--overview .particle.p5 {
  background: #5CB85C;
}
.dark-mode .mask-half.mask-left {
  background: rgba(91, 155, 213, 0.8);
  filter: drop-shadow(0 0 8px rgba(91, 155, 213, 0.9));
}
.dark-mode .mask-half.mask-right {
  background: rgba(232, 149, 58, 0.8);
  filter: drop-shadow(0 0 8px rgba(232, 149, 58, 0.9));
}

/* ===== 工作模块 - 蓝色主题 ===== */
.pixel-character.pixel-character--work .alien-core {
  background: linear-gradient(135deg, #2E7CE6 0%, #1A5BC4 100%) !important;
}

.pixel-character.pixel-character--work .alien-mask {
  background: rgba(46, 124, 230, 0.85) !important;
}

.pixel-character.pixel-character--work .mask-pupil {
  background: #1A5BC4 !important;
}

.pixel-character.pixel-character--work .tentacle {
  background: #2E7CE6 !important;
}

.pixel-character.pixel-character--work .shard-ring {
  color: #2E7CE6 !important;
}

.pixel-character.pixel-character--work .particle {
  background: #2E7CE6 !important;
}

.pixel-character--work .mask-crack {
  background: rgba(255, 255, 255, 0.5);
}

/* ===== 生活模块 - 橙色主题 ===== */
.pixel-character.pixel-character--life .alien-core {
  background: linear-gradient(135deg, #FF7A00 0%, #E65C00 100%) !important;
}

.pixel-character.pixel-character--life .alien-mask {
  background: rgba(255, 122, 0, 0.85) !important;
}

.pixel-character.pixel-character--life .mask-pupil {
  background: #E65C00 !important;
}

.pixel-character.pixel-character--life .tentacle {
  background: #FF7A00 !important;
}

.pixel-character.pixel-character--life .shard-ring {
  color: #FF7A00 !important;
}

.pixel-character.pixel-character--life .particle {
  background: #FF7A00 !important;
}

.pixel-character--life .mask-crack {
  background: rgba(255, 255, 255, 0.5);
}

/* ===== 习惯模块 - 绿色主题 ===== */
.pixel-character.pixel-character--habit .alien-core {
  background: linear-gradient(135deg, #2ECC71 0%, #27AE60 100%) !important;
}

.pixel-character.pixel-character--habit .alien-mask {
  background: rgba(46, 204, 113, 0.85) !important;
}

.pixel-character.pixel-character--habit .mask-pupil {
  background: #27AE60 !important;
}

.pixel-character.pixel-character--habit .tentacle {
  background: #2ECC71 !important;
}

.pixel-character.pixel-character--habit .shard-ring {
  color: #2ECC71 !important;
}

.pixel-character.pixel-character--habit .particle {
  background: #2ECC71 !important;
}

.pixel-character--habit .mask-crack {
  background: rgba(255, 255, 255, 0.5);
}

/* ===== 总览模块 - 混沌聚合体 ===== */
.pixel-character.pixel-character--overview .alien-core {
  background: conic-gradient(from 0deg, #2E7CE6 0deg 120deg, #FF7A00 120deg 240deg, #2ECC71 240deg 360deg) !important;
}

.pixel-character.pixel-character--overview .alien-mask {
  opacity: 0;
}

.pixel-character.pixel-character--overview .tentacle.t1,
.pixel-character.pixel-character--overview .tentacle.t2 {
  background: #2E7CE6 !important;
}

.pixel-character.pixel-character--overview .tentacle.t3,
.pixel-character.pixel-character--overview .tentacle.t4 {
  background: #FF7A00 !important;
}

.pixel-character.pixel-character--overview .tentacle.t5 {
  background: #2ECC71 !important;
}

.pixel-character.pixel-character--overview .ring-inner {
  color: #2E7CE6 !important;
}

.pixel-character.pixel-character--overview .ring-middle {
  color: #FF7A00 !important;
}

.pixel-character.pixel-character--overview .ring-outer {
  color: #2ECC71 !important;
}

.pixel-character.pixel-character--overview .particle.p1,
.pixel-character.pixel-character--overview .particle.p2 {
  background: #2E7CE6 !important;
}

.pixel-character.pixel-character--overview .particle.p3 {
  background: #FF7A00 !important;
}

.pixel-character.pixel-character--overview .particle.p4,
.pixel-character.pixel-character--overview .particle.p5 {
  background: #2ECC71 !important;
}

/* 总览角色：碎裂面具 */
.overview-mask {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 20px;
  height: 20px;
  z-index: 3;
}

.mask-half {
  position: absolute;
  width: 10px;
  height: 16px;
  top: 2px;
}

.mask-half.mask-left {
  left: 0;
  clip-path: polygon(100% 0%, 100% 100%, 0% 50%);
  background: rgba(46, 124, 230, 0.8);
  filter: drop-shadow(0 0 8px rgba(46, 124, 230, 0.9));
  animation: mask-float-left 3s ease-in-out infinite;
}

.mask-half.mask-right {
  right: 0;
  clip-path: polygon(0% 0%, 0% 100%, 100% 50%);
  background: rgba(255, 122, 0, 0.8);
  filter: drop-shadow(0 0 8px rgba(255, 122, 0, 0.9));
  animation: mask-float-right 3s ease-in-out infinite;
}

@keyframes mask-float-left {
  0%, 100% {
    transform: translateX(0);
  }
  50% {
    transform: translateX(-2px);
  }
}

@keyframes mask-float-right {
  0%, 100% {
    transform: translateX(0);
  }
  50% {
    transform: translateX(2px);
  }
}

.mask-pupil-large {
  width: 6px;
  height: 10px;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: linear-gradient(180deg, #4A90D9 0%, #E8943A 50%, #4CAF50 100%);
  border-radius: 3px;
}

/* 总览角色：背部附属触�?*/
.overview-tentacles {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 100%;
  height: 100%;
  z-index: 0;
}

.overview-tentacle {
  position: absolute;
  width: 2px;
  height: 12px;
  animation: tentacle-sway 2s ease-in-out infinite;
}

.overview-tentacle.ot1 {
  top: 0;
  left: 20px;
  background: #4A90D9;
}

.overview-tentacle.ot2 {
  top: 0;
  right: 20px;
  background: #E8943A;
  animation-delay: 0.4s;
}

.overview-tentacle.ot3 {
  bottom: 4px;
  left: 16px;
  background: #4CAF50;
  animation-delay: 0.8s;
}

.overview-tentacle.ot4 {
  bottom: 4px;
  right: 16px;
  background: linear-gradient(180deg, #4A90D9 0%, #E8943A 50%, #4CAF50 100%);
  animation-delay: 1.2s;
}

.tentacle-end {
  position: absolute;
  top: -8px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 8px;
}

/* ===== 庆祝动画 ===== */

/* 工作小人庆祝动画 - 蓝色光晕 */
.pixel-character--work.celebrating .alien-container {
  animation: celebrate-work 2s ease-out forwards;
}

@keyframes celebrate-work {
  0% {
    transform: translateY(0);
    box-shadow: none;
  }
  20% {
    transform: translateY(-20px);
    box-shadow: none;
  }
  40% {
    transform: translateY(-20px);
    box-shadow: 0 0 20px 10px rgba(74, 144, 217, 0.6);
  }
  60% {
    transform: translateY(0);
    box-shadow: 0 0 40px 20px rgba(74, 144, 217, 0.3);
  }
  100% {
    transform: translateY(0);
    box-shadow: none;
  }
}

/* 生活小人庆祝动画 - 橙色光晕 */
.pixel-character--life.celebrating .alien-container {
  animation: celebrate-life 2s ease-out forwards;
}

@keyframes celebrate-life {
  0% {
    transform: translateY(0);
    box-shadow: none;
  }
  20% {
    transform: translateY(-20px);
    box-shadow: none;
  }
  40% {
    transform: translateY(-20px);
    box-shadow: 0 0 20px 10px rgba(232, 148, 58, 0.6);
  }
  60% {
    transform: translateY(0);
    box-shadow: 0 0 40px 20px rgba(232, 148, 58, 0.3);
  }
  100% {
    transform: translateY(0);
    box-shadow: none;
  }
}

/* 习惯小人庆祝动画 - 绿色光晕 */
.pixel-character--habit.celebrating .alien-container {
  animation: celebrate-habit 2s ease-out forwards;
}

@keyframes celebrate-habit {
  0% {
    transform: translateY(0);
    box-shadow: none;
  }
  20% {
    transform: translateY(-20px);
    box-shadow: none;
  }
  40% {
    transform: translateY(-20px);
    box-shadow: 0 0 20px 10px rgba(76, 175, 80, 0.6);
  }
  60% {
    transform: translateY(0);
    box-shadow: 0 0 40px 20px rgba(76, 175, 80, 0.3);
  }
  100% {
    transform: translateY(0);
    box-shadow: none;
  }
}

/* 总览小人庆祝动画 - 白色光晕 */
.pixel-character--overview.celebrating .alien-container {
  animation: celebrate-overview 2s ease-out forwards;
}

@keyframes celebrate-overview {
  0% {
    transform: translateY(0);
    box-shadow: none;
  }
  20% {
    transform: translateY(-20px);
    box-shadow: none;
  }
  40% {
    transform: translateY(-20px);
    box-shadow: 0 0 20px 10px rgba(255, 255, 255, 0.6);
  }
  60% {
    transform: translateY(0);
    box-shadow: 0 0 40px 20px rgba(255, 255, 255, 0.3);
  }
  100% {
    transform: translateY(0);
    box-shadow: none;
  }
}

/* ===== 夜间模式适配 ===== */
@media (prefers-color-scheme: dark) {
  /* 工作模块 - 蓝色系降低饱和度 */
  .pixel-character--work .alien-core {
    background: linear-gradient(135deg, #3A7AB8 0%, #224a6a 100%);
  }
  
  .pixel-character--work .alien-mask {
    background: rgba(80, 150, 200, 0.7);
  }
  
  .pixel-character--work .tentacle {
    background: #2a5b7f;
  }
  
  .pixel-character--work .shard-ring {
    color: #5096C8;
  }
  
  .pixel-character--work .particle {
    background: #3A7AB8;
  }
  
  /* 生活模块 - 橙色系降低饱和度 */
  .pixel-character--life .alien-core {
    background: linear-gradient(135deg, #b87a2a 0%, #9a6a22 100%);
  }
  
  .pixel-character--life .alien-mask {
    background: rgba(200, 150, 50, 0.7);
  }
  
  .pixel-character--life .tentacle {
    background: #8a5822;
  }
  
  .pixel-character--life .shard-ring {
    color: #C89632;
  }
  
  .pixel-character--life .particle {
    background: #b87a2a;
  }
  
  /* 习惯模块 - 绿色系降低饱和度 */
  .pixel-character--habit .alien-core {
    background: linear-gradient(135deg, #3a8a3a 0%, #2a6a2a 100%);
  }
  
  .pixel-character--habit .alien-mask {
    background: rgba(60, 130, 60, 0.7);
  }
  
  .pixel-character--habit .tentacle {
    background: #2a5a2a;
  }
  
  .pixel-character--habit .shard-ring {
    color: #5A965A;
  }
  
  .pixel-character--habit .particle {
    background: #3a8a3a;
  }
  
  /* 总览模块 - 降低饱和�?*/
  .pixel-character--overview .alien-core {
    background: linear-gradient(135deg, #3A7AB8 0%, #b87a2a 50%, #3a8a3a 100%);
  }
  
  .pixel-character--overview .tentacle.t1,
  .pixel-character--overview .tentacle.t2 {
    background: #3A7AB8;
  }
  
  .pixel-character--overview .tentacle.t3,
  .pixel-character--overview .tentacle.t4 {
    background: #b87a2a;
  }
  
  .pixel-character--overview .tentacle.t5 {
    background: #3a8a3a;
  }
  
  .pixel-character--overview .ring-inner {
    color: #3A7AB8;
  }
  
  .pixel-character--overview .ring-middle {
    color: #b87a2a;
  }
  
  .pixel-character--overview .ring-outer {
    color: #3a8a3a;
  }
  
  .pixel-character--overview .particle.p1,
  .pixel-character--overview .particle.p2 {
    background: #3A7AB8;
  }
  
  .pixel-character--overview .particle.p3 {
    background: #b87a2a;
  }
  
  .pixel-character--overview .particle.p4,
  .pixel-character--overview .particle.p5 {
    background: #3a8a3a;
  }
  
  .mask-half.mask-left {
    background: rgba(80, 150, 200, 0.5);
    filter: drop-shadow(0 0 4px rgba(58, 122, 184, 0.6));
  }
  
  .mask-half.mask-right {
    background: rgba(184, 122, 42, 0.5);
    filter: drop-shadow(0 0 4px rgba(184, 122, 42, 0.6));
  }
}

/* ===== 现有组件样式（保留交互逻辑�?===== */

/* 鼓励气泡 */
.encouragement-bubble {
  position: absolute;
  top: -40px;
  background: rgba(255, 255, 255, 0.9);
  padding: 8px 12px;
  border-radius: 12px;
  font-size: 14px;
  white-space: nowrap;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 10;
  animation: bubble-appear 0.3s ease-out;
}

@keyframes bubble-appear {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.encouragement-bubble::after {
  content: '';
  position: absolute;
  bottom: -6px;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-top: 6px solid rgba(255, 255, 255, 0.9);
}

/* Zzz 飘出效果 */
.zzz-icon {
  position: absolute;
  font-size: 16px;
  color: #999;
  animation: zzz-float 2s ease-out forwards;
  z-index: 10;
}

@keyframes zzz-float {
  0% {
    opacity: 0;
    transform: translateY(0) scale(0.5);
  }
  20% {
    opacity: 1;
    transform: translateY(-10px) scale(1);
  }
  100% {
    opacity: 0;
    transform: translateY(-40px) scale(1.2);
  }
}

/* 金币动画 */
.coin {
  position: absolute;
  width: 16px;
  height: 16px;
  background: #ffd700;
  border-radius: 50%;
  animation: coin-float 0.8s ease-out forwards;
  z-index: 10;
}

@keyframes coin-float {
  0% {
    opacity: 1;
    transform: translateY(0) translateX(var(--coin-x, 0));
  }
  100% {
    opacity: 0;
    transform: translateY(-60px) translateX(calc(var(--coin-x, 0) * 1.5));
  }
}

/* 飘字 */
.float-text {
  position: absolute;
  font-weight: bold;
  font-size: 16px;
  animation: float-text-up 1.5s ease-out forwards;
  z-index: 10;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

@keyframes float-text-up {
  0% {
    opacity: 1;
    transform: translateY(0) translateX(var(--text-x, 0));
  }
  100% {
    opacity: 0;
    transform: translateY(-80px) translateX(calc(var(--text-x, 0) * 2));
  }
}

/* 飘图�?*/
.float-icon {
  position: absolute;
  font-size: 20px;
  animation: float-icon-up 1.5s ease-out forwards;
  z-index: 10;
}

@keyframes float-icon-up {
  0% {
    opacity: 1;
    transform: translateY(0) translateX(var(--icon-x, 0));
  }
  100% {
    opacity: 0;
    transform: translateY(-80px) translateX(calc(var(--icon-x, 0) * 2));
  }
}

/* 点击提示 */
.click-hint {
  font-size: 11px;
  color: #999;
  margin-top: 4px;
  opacity: 0;
  transition: opacity 0.3s;
}

/* 跳跃动画 */
.pixel-character.jumping .alien-container {
  animation: jump 0.5s ease-out;
}

@keyframes jump {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-15px);
  }
}

/* 升级动画 */
.pixel-character.level-up .alien-container {
  animation: level-up-flash 0.5s ease-out;
}

@keyframes level-up-flash {
  0%, 100% {
    filter: brightness(1);
  }
  50% {
    filter: brightness(2);
  }
}

/* 空闲状�?*/
.pixel-character.idle-bored {
  opacity: 0.8;
}

.pixel-character.idle-tired {
  opacity: 0.6;
}

.pixel-character.idle-sleeping {
  opacity: 0.4;
}

/* 特殊动作 */
.pixel-character.special-dance .alien-container {
  animation: dance 0.5s ease-in-out infinite;
}

@keyframes dance {
  0%, 100% {
    transform: rotate(-5deg);
  }
  50% {
    transform: rotate(5deg);
  }
}

.pixel-character.special-wave .tentacle {
  animation: wave 0.3s ease-in-out infinite;
}

@keyframes wave {
  0%, 100% {
    transform: rotate(-30deg);
  }
  50% {
    transform: rotate(10deg);
  }
}

.pixel-character.special-jump .alien-container {
  animation: special-jump 0.6s ease-out;
}

@keyframes special-jump {
  0%, 100% {
    transform: translateY(0);
  }
  30% {
    transform: translateY(-30px);
  }
  60% {
    transform: translateY(-15px);
  }
}

/* 发光效果 */
.glow-knowledge {
  box-shadow: 0 0 20px rgba(74, 144, 217, 0.6);
}

.glow-health {
  box-shadow: 0 0 20px rgba(76, 175, 80, 0.6);
}

.glow-sports {
  box-shadow: 0 0 20px rgba(232, 148, 58, 0.6);
}

.glow-wealth {
  box-shadow: 0 0 20px rgba(255, 215, 0, 0.6);
}

/* ===== 装饰改造效�?===== */

/* 暗影光晕 - 给异化生物容器加box-shadow */
.mod-shadow-aura.pixel-character .alien-container,
.pixel-character.mod-shadow-aura .alien-container {
  box-shadow: 0 0 15px var(--theme-color, #64B5F6);
}

/* 粒子尾迹 - 3个小圆点div向下飘动并渐�?*/
.mod-particle-trail.pixel-character .alien-container::after,
.pixel-character.mod-particle-trail .alien-container::after {
  content: '';
  position: absolute;
  bottom: -8px;
  left: 50%;
  transform: translateX(-50%);
  width: 30px;
  height: 20px;
  background: 
    radial-gradient(circle 3px at 8px 8px, var(--theme-color, #64B5F6) 100%, transparent 100%),
    radial-gradient(circle 3px at 15px 12px, var(--theme-color, #64B5F6) 100%, transparent 100%),
    radial-gradient(circle 3px at 22px 8px, var(--theme-color, #64B5F6) 100%, transparent 100%);
  opacity: 0.6;
  animation: particle-trail-fall 1.5s ease-in-out infinite;
}

@keyframes particle-trail-fall {
  0%, 100% {
    opacity: 0.6;
    transform: translateX(-50%) translateY(0);
  }
  50% {
    opacity: 0.3;
    transform: translateX(-50%) translateY(8px);
  }
}

/* 闪电裂纹 - 锯齿状白色半透明细线 */
.mod-lightning-crack.pixel-character .alien-core::before,
.pixel-character.mod-lightning-crack .alien-core::before {
  content: '';
  position: absolute;
  top: 20%;
  left: 50%;
  width: 2px;
  height: 60%;
  transform: translateX(-50%);
  background: rgba(255, 255, 255, 0.6);
  clip-path: polygon(0% 0%, 100% 10%, 0% 20%, 100% 35%, 0% 50%, 100% 65%, 0% 80%, 100% 90%, 0% 100%);
  animation: lightning-pulse 0.8s ease-in-out infinite;
}

@keyframes lightning-pulse {
  0%, 100% {
    opacity: 0.3;
  }
  50% {
    opacity: 0.9;
  }
}

/* 灵魂锁链 - 触须之间加弧形细�?*/
.mod-soul-chain.pixel-character .tentacles-container::before,
.pixel-character.mod-soul-chain .tentacles-container::before {
  content: '';
  position: absolute;
  top: 16px;
  left: 8px;
  width: 12px;
  height: 8px;
  border: 1px solid rgba(100, 100, 100, 0.5);
  border-top: none;
  border-radius: 0 0 50% 50%;
}

.mod-soul-chain.pixel-character .tentacles-container::after,
.pixel-character.mod-soul-chain .tentacles-container::after {
  content: '';
  position: absolute;
  top: 16px;
  right: 8px;
  width: 12px;
  height: 8px;
  border: 1px solid rgba(100, 100, 100, 0.5);
  border-top: none;
  border-radius: 0 0 50% 50%;
}

/* 虚空之眼 - 面具裂缝中额外长出第2只眼 */
.mod-void-eye.pixel-character .alien-mask::after,
.pixel-character.mod-void-eye .alien-mask::after {
  content: '';
  position: absolute;
  top: 30%;
  left: 30%;
  width: 6px;
  height: 6px;
  background: #ff0000;
  border-radius: 50%;
  opacity: 0.7;
  animation: void-eye-pulse 1.2s ease-in-out infinite;
}

@keyframes void-eye-pulse {
  0%, 100% {
    opacity: 0.4;
    transform: scale(0.8);
  }
  50% {
    opacity: 0.9;
    transform: scale(1.1);
  }
}

/* 雾气缠绕 - 底部雾气变厚上升 */
.mod-mist-wrap.pixel-character .alien-container::before,
.pixel-character.mod-mist-wrap .alien-container::before {
  content: '';
  position: absolute;
  bottom: -4px;
  left: 50%;
  transform: translateX(-50%);
  width: 50px;
  height: 16px;
  background: radial-gradient(ellipse at center, rgba(255, 255, 255, 0.4) 0%, transparent 70%);
  border-radius: 50%;
  animation: mist-rise 2s ease-in-out infinite;
}

@keyframes mist-rise {
  0%, 100% {
    opacity: 0.4;
    transform: translateX(-50%) translateY(0) scaleX(1);
  }
  50% {
    opacity: 0.7;
    transform: translateX(-50%) translateY(-6px) scaleX(1.2);
  }
}

/* 星尘环绕 - 碎片环变为星尘粒子效�?*/
.mod-stardust-orbit.pixel-character .shard,
.pixel-character.mod-stardust-orbit .shard {
  border-radius: 50%;
  filter: blur(0.5px);
  animation: stardust-twinkle 1.5s ease-in-out infinite;
}

.mod-stardust-orbit.pixel-character .shard.s1,
.pixel-character.mod-stardust-orbit .shard.s1 { animation-delay: 0s; }
.mod-stardust-orbit.pixel-character .shard.s2,
.pixel-character.mod-stardust-orbit .shard.s2 { animation-delay: 0.2s; }
.mod-stardust-orbit.pixel-character .shard.s3,
.pixel-character.mod-stardust-orbit .shard.s3 { animation-delay: 0.4s; }
.mod-stardust-orbit.pixel-character .shard.s4,
.pixel-character.mod-stardust-orbit .shard.s4 { animation-delay: 0.6s; }
.mod-stardust-orbit.pixel-character .shard.s5,
.pixel-character.mod-stardust-orbit .shard.s5 { animation-delay: 0.8s; }
.mod-stardust-orbit.pixel-character .shard.s6,
.pixel-character.mod-stardust-orbit .shard.s6 { animation-delay: 1s; }

@keyframes stardust-twinkle {
  0%, 100% {
    opacity: 0.4;
  }
  50% {
    opacity: 1;
  }
}

/* 暗物质外�?- 整体加半透明暗物质纹�?*/
.mod-dark-matter.pixel-character .alien-container::before,
.pixel-character.mod-dark-matter .alien-container::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.15);
  border-radius: 8px;
  mix-blend-mode: overlay;
  pointer-events: none;
  z-index: 10;
}

/* 主题色变�?- 每个模块对应不同颜色 */
.pixel-character--work {
  --theme-color: #4A90D9;
}

.pixel-character--life {
  --theme-color: #E8943A;
}

.pixel-character--habit {
  --theme-color: #4CAF50;
}

.pixel-character--overview {
  --theme-color: #9C27B0;
}

/* ===== 觉醒系统 ===== */

/* 觉醒动画 - 2秒震�?光晕爆发 */
.pixel-character.awakening .alien-container {
  animation: awakening-burst 2s ease-out forwards;
}

@keyframes awakening-burst {
  0% {
    transform: translateY(0);
    filter: brightness(1);
  }
  30% {
    transform: translateY(0) translateX(-3px);
    filter: brightness(1.2);
  }
  35% {
    transform: translateY(0) translateX(3px);
  }
  40% {
    transform: translateY(-2px) translateX(-2px);
  }
  45% {
    transform: translateY(2px) translateX(2px);
  }
  50% {
    transform: translateY(0);
    filter: brightness(1.5);
    box-shadow: 0 0 40px 20px var(--awaken-color, #fff);
  }
  80% {
    filter: brightness(1.3);
    box-shadow: 0 0 20px 10px var(--awaken-color, #fff);
  }
  100% {
    transform: translateY(0);
    filter: brightness(1.2);
    box-shadow: none;
  }
}

/* ===== 知识觉醒 ===== */
.awakened-knowledge .alien-mask {
  display: none;
}

.awakened-knowledge .all-knowing-eye {
  display: flex;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 12px;
  height: 12px;
  z-index: 3;
}

.all-knowing-eye {
  display: none;
}

.all-knowing-eye .eye-core {
  width: 12px;
  height: 12px;
  background: linear-gradient(135deg, #4A90D9, #6BB3FF);
  border-radius: 50%;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  filter: drop-shadow(0 0 8px #4A90D9);
}

.all-knowing-eye .eye-pupil {
  width: 4px;
  height: 6px;
  background: #1a1a1a;
  border-radius: 2px;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

.all-knowing-eye .rune-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 20px;
  height: 20px;
  animation: rune-rotate 3s linear infinite;
}

.all-knowing-eye .rune {
  position: absolute;
  width: 2px;
  height: 2px;
  background: #4A90D9;
  border-radius: 50%;
}

.all-knowing-eye .rune.r1 {
  top: 0;
  left: 50%;
  transform: translateX(-50%);
}

.all-knowing-eye .rune.r2 {
  bottom: 4px;
  left: 2px;
}

.all-knowing-eye .rune.r3 {
  bottom: 4px;
  right: 2px;
}

@keyframes rune-rotate {
  from { transform: translate(-50%, -50%) rotate(0deg); }
  to { transform: translate(-50%, -50%) rotate(360deg); }
}

/* ===== 运动觉醒 ===== */
.awakened-sports .tentacle {
  animation-duration: 0.8s !important;
  animation-name: tentacle-sway-fast !important;
}

.awakened-sports .tentacle.t1,
.awakened-sports .tentacle.t3 {
  animation-name: tentacle-sway-fast;
}

.awakened-sports .tentacle.t2,
.awakened-sports .tentacle.t4 {
  animation-duration: 0.6s !important;
}

.awakened-sports .alien-core {
  animation-duration: 8s !important;
}

@keyframes tentacle-sway-fast {
  0%, 100% {
    transform: rotate(-30deg);
  }
  50% {
    transform: rotate(30deg);
  }
}

/* ===== 财富觉醒 ===== */
.awakened-wealth .core-crack {
  opacity: 0.9 !important;
  background: #FFD700 !important;
}

.awakened-wealth .wealth-crystals {
  display: block;
}

.wealth-crystals {
  display: none;
  position: absolute;
  width: 100%;
  height: 100%;
}

.wealth-crystals .crystal {
  position: absolute;
  width: 3px;
  height: 3px;
  background: linear-gradient(135deg, #FFD700, #FFEC8B);
  box-shadow: 0 0 4px #FFD700;
}

.wealth-crystals .c1 {
  top: 8px;
  left: 4px;
}

.wealth-crystals .c2 {
  top: 12px;
  right: 6px;
}

.wealth-crystals .c3 {
  bottom: 8px;
  left: 8px;
}

.awakened-wealth .ring-outer .shard.s2,
.awakened-wealth .ring-outer .shard.s5 {
  clip-path: polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%);
  background: #FFD700;
}

/* ===== 健康觉醒 ===== */
.awakened-health .dissipation-particles .particle {
  animation: particle-gather 3s ease-out infinite reverse;
}

@keyframes particle-gather {
  0% {
    opacity: 0;
    transform: translateY(-20px);
  }
  100% {
    opacity: 0.6;
    transform: translateY(0);
  }
}

.awakened-health .health-aura {
  display: block;
}

.health-aura {
  display: none;
  position: absolute;
  bottom: 4px;
  left: 50%;
  transform: translateX(-50%);
  width: 48px;
  height: 24px;
  background: radial-gradient(ellipse at center, transparent 30%, rgba(76, 175, 80, 0.3) 70%);
  border-radius: 50%;
  animation: health-aura-pulse 2s ease-in-out infinite;
  z-index: 0;
}

@keyframes health-aura-pulse {
  0%, 100% {
    opacity: 0.3;
    transform: translateX(-50%) scale(1);
  }
  50% {
    opacity: 0.6;
    transform: translateX(-50%) scale(1.1);
  }
}

/* ===== 多属性叠加效�?===== */
.awakened-multi .alien-container {
  box-shadow: 0 0 15px var(--theme-color);
}

.awakened-multi.awakened-knowledge.awakened-sports .alien-container {
  box-shadow: 0 0 15px #4A90D9, 0 0 25px #ff3b30;
}

.awakened-multi.awakened-knowledge.awakened-wealth .alien-container {
  box-shadow: 0 0 15px #4A90D9, 0 0 25px #FFD700;
}

.awakened-multi.awakened-sports.awakened-health .alien-container {
  box-shadow: 0 0 15px #ff3b30, 0 0 25px #34c759;
}

/* ===== 全觉醒效�?===== */
.fully-awakened .alien-container {
  filter: brightness(1.2) contrast(1.1);
}

.fully-awakened .shard-ring-container .shard {
  animation-duration: 2s !important;
}

.fully-awakened .health-aura {
  background: radial-gradient(ellipse at center, transparent 20%, conic-gradient(#4A90D9, #ff3b30, #FFD700, #34c759, #4A90D9) 70%);
}

/* ===== Lv.15临界点效�?===== */
.awaken-critical .alien-container::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 80px;
  height: 80px;
  background: radial-gradient(circle, transparent 40%, rgba(255, 255, 255, 0.1) 60%, transparent 80%);
  border-radius: 50%;
  animation: critical-pulse 4s ease-in-out infinite;
  z-index: -1;
}

@keyframes critical-pulse {
  0%, 100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.8);
  }
  50% {
    opacity: 0.5;
    transform: translate(-50%, -50%) scale(1.2);
  }
}

/* ===== Lv.20终极形�?===== */

/* 未觉醒终极形�?*/
.ultimate-basic .alien-container {
  filter: brightness(1.3);
}

.ultimate-basic .shard-ring-container .shard {
  filter: brightness(1.3);
}

/* 部分1-3觉醒终极形�?*/
.ultimate-partial.awakened-knowledge .all-knowing-eye .eye-core {
  filter: drop-shadow(0 0 12px #4A90D9);
}

.ultimate-partial.awakened-sports .tentacle {
  animation-duration: 0.5s !important;
}

.ultimate-partial.awakened-wealth .wealth-crystals .crystal {
  box-shadow: 0 0 8px #FFD700;
}

.ultimate-partial.awakened-health .health-aura {
  opacity: 0.6;
}

/* 全觉醒终极形�?- 混沌聚合�?*/
.ultimate-chaos .alien-container {
  filter: brightness(1.4) contrast(1.2);
}

.ultimate-chaos .alien-mask {
  display: none;
}

.ultimate-chaos .all-knowing-eye {
  display: flex;
}

.ultimate-chaos .all-knowing-eye .eye-core {
  width: 14px;
  height: 14px;
  background: conic-gradient(#4A90D9, #ff3b30, #FFD700, #34c759, #4A90D9);
  border-radius: 50%;
  animation: chaos-eye-rotate 5s linear infinite;
}

@keyframes chaos-eye-rotate {
  from { transform: translate(-50%, -50%) rotate(0deg); }
  to { transform: translate(-50%, -50%) rotate(360deg); }
}

.ultimate-chaos .all-knowing-eye .rune-ring {
  width: 24px;
  height: 24px;
}

.ultimate-chaos .all-knowing-eye .rune {
  width: 3px;
  height: 3px;
}

.ultimate-chaos .rune.r1 { background: #4A90D9; }
.ultimate-chaos .rune.r2 { background: #ff3b30; }
.ultimate-chaos .rune.r3 { background: #FFD700; }

.ultimate-chaos .tentacle {
  width: 7px;
  animation-duration: 0.4s !important;
}

.ultimate-chaos .tentacle.t1 { box-shadow: 0 0 6px #4A90D9; }
.ultimate-chaos .tentacle.t2 { box-shadow: 0 0 6px #4A90D9; }
.ultimate-chaos .tentacle.t3 { box-shadow: 0 0 6px #ff3b30; }
.ultimate-chaos .tentacle.t4 { box-shadow: 0 0 6px #ff3b30; }
.ultimate-chaos .tentacle.t5 { box-shadow: 0 0 6px #34c759; }

.ultimate-chaos .health-aura {
  background: radial-gradient(ellipse at center, transparent 20%, conic-gradient(#4A90D9, #ff3b30, #FFD700, #34c759, #4A90D9) 70%);
  animation: chaos-aura-pulse 2s ease-in-out infinite;
}

@keyframes chaos-aura-pulse {
  0%, 100% {
    opacity: 0.4;
  }
  50% {
    opacity: 0.8;
  }
}

.ultimate-chaos .shard-ring-container {
  transform: translate(-50%, -50%);
}

.ultimate-chaos .ring-inner .shard { color: #4A90D9; }
.ultimate-chaos .ring-middle .shard { color: #ff3b30; }
.ultimate-chaos .ring-outer .shard { color: #FFD700; }

.ultimate-chaos .ring-inner { animation-duration: 3s; }
.ultimate-chaos .ring-middle { animation-duration: 4s; }
.ultimate-chaos .ring-outer { animation-duration: 5s; }

/* ===== 夜间模式觉醒效果减弱 ===== */
@media (prefers-color-scheme: dark) {
  .awakened-knowledge .all-knowing-eye .eye-core {
    filter: drop-shadow(0 0 5px rgba(74, 144, 217, 0.7));
  }
  
  .awakened-wealth .wealth-crystals .crystal {
    box-shadow: 0 0 3px rgba(255, 215, 0, 0.7);
  }
  
  .awakened-health .health-aura {
    background: radial-gradient(ellipse at center, transparent 30%, rgba(60, 130, 60, 0.2) 70%);
  }
  
  .awakened-multi .alien-container {
    box-shadow: 0 0 10px var(--theme-color);
  }
  
  .ultimate-chaos .tentacle {
    box-shadow: 0 0 4px currentColor;
  }
}

[data-theme="dark"] .awakened-knowledge .all-knowing-eye .eye-core {
  filter: drop-shadow(0 0 5px rgba(74, 144, 217, 0.7));
}

[data-theme="dark"] .awakened-wealth .wealth-crystals .crystal {
  box-shadow: 0 0 3px rgba(255, 215, 0, 0.7);
}

[data-theme="dark"] .awakened-health .health-aura {
  background: radial-gradient(ellipse at center, transparent 30%, rgba(60, 130, 60, 0.2) 70%);
}

[data-theme="dark"] .awakened-multi .alien-container {
  box-shadow: 0 0 10px var(--theme-color);
}

[data-theme="dark"] .ultimate-chaos .tentacle {
  box-shadow: 0 0 4px currentColor;
}

/* ===== 装饰改造特效 ===== */

/* 基础特效容器 */
.mod-effect {
  position: absolute;
  pointer-events: none;
  z-index: 10;
}

/* ===== 暗影光晕 ===== */
.shadow-aura {
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 128px;
  height: 128px;
}

.shadow-aura .aura-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: radial-gradient(circle, transparent 30%, rgba(46, 124, 230, 0.3) 60%, transparent 80%);
  opacity: 0.3;
  animation: aura-pulse 2s ease-in-out infinite;
}

.pixel-character--work .shadow-aura .aura-ring {
  background: radial-gradient(circle, transparent 30%, rgba(46, 124, 230, 0.3) 60%, transparent 80%);
}

.pixel-character--life .shadow-aura .aura-ring {
  background: radial-gradient(circle, transparent 30%, rgba(255, 122, 0, 0.3) 60%, transparent 80%);
}

.pixel-character--habit .shadow-aura .aura-ring {
  background: radial-gradient(circle, transparent 30%, rgba(46, 204, 113, 0.3) 60%, transparent 80%);
}

.pixel-character--overview .shadow-aura .aura-ring {
  background: radial-gradient(circle, transparent 30%, rgba(255, 122, 0, 0.2) 40%, rgba(46, 124, 230, 0.2) 55%, rgba(46, 204, 113, 0.2) 70%, transparent 80%);
}

.shadow-aura .aura-ring.playing {
  animation: aura-expand 0.8s ease-out forwards;
}

@keyframes aura-pulse {
  0%, 100% {
    opacity: 0.2;
    transform: translate(-50%, -50%) scale(1);
  }
  50% {
    opacity: 0.4;
    transform: translate(-50%, -50%) scale(1.1);
  }
}

@keyframes aura-expand {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0);
  }
  100% {
    opacity: 0.6;
    transform: translate(-50%, -50%) scale(1.5);
  }
}

/* ===== 粒子尾迹 ===== */
.particle-trail {
  bottom: -5px;
  left: 50%;
  transform: translateX(-50%);
  width: 20px;
  height: 40px;
}

.particle-trail .trail-particle {
  position: absolute;
  bottom: 0;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  opacity: 0.4;
  animation: trail-float 3s ease-in-out infinite;
}

.pixel-character--work .particle-trail .trail-particle {
  background: #4A90D9;
}

.pixel-character--life .particle-trail .trail-particle {
  background: #FF7A00;
}

.pixel-character--habit .particle-trail .trail-particle {
  background: #4CAF50;
}

.pixel-character--overview .particle-trail .trail-particle {
  background: #FFD700;
}

.particle-trail .trail-particle.p1 {
  left: 2px;
  animation-delay: 0s;
}

.particle-trail .trail-particle.p2 {
  left: 8px;
  animation-delay: 0.2s;
}

.particle-trail .trail-particle.p3 {
  left: 14px;
  animation-delay: 0.4s;
}

.particle-trail .trail-particle.playing {
  animation: trail-rise 1s ease-out forwards;
}

@keyframes trail-float {
  0%, 100% {
    transform: translateY(0);
    opacity: 0.4;
  }
  50% {
    transform: translateY(-10px);
    opacity: 0.6;
  }
}

@keyframes trail-rise {
  0% {
    transform: translateY(0);
    opacity: 0;
  }
  30% {
    opacity: 0.8;
  }
  100% {
    transform: translateY(-30px);
    opacity: 0.4;
  }
}

/* ===== 闪电裂纹 ===== */
.lightning-crack {
  top: -100px;
  left: 50%;
  transform: translateX(-50%);
  width: 2px;
  height: 160px;
}

.lightning-crack .lightning-bolt {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(to bottom, white, rgba(255, 255, 255, 0));
  opacity: 0;
}

.lightning-crack .lightning-bolt.playing {
  animation: lightning-strike 0.3s ease-out forwards;
}

@keyframes lightning-strike {
  0% {
    opacity: 0;
    height: 0;
  }
  50% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    height: 100%;
  }
}

.lightning-crack .crack-lines {
  position: absolute;
  top: 120px;
  left: -20px;
  width: 40px;
  height: 30px;
}

.lightning-crack .crack-line {
  position: absolute;
  width: 1px;
  background: rgba(255, 255, 255, 0.9);
  opacity: 0;
}

.lightning-crack .crack-line.cl1 {
  top: 0;
  left: 50%;
  height: 20px;
  transform: rotate(-45deg);
}

.lightning-crack .crack-line.cl2 {
  top: 5px;
  left: 30%;
  height: 15px;
  transform: rotate(30deg);
}

.lightning-crack .crack-line.cl3 {
  top: 8px;
  left: 70%;
  height: 18px;
  transform: rotate(-20deg);
}

.lightning-crack.playing .crack-line {
  animation: crack-reveal 0.5s ease-out 0.3s forwards;
}

@keyframes crack-reveal {
  0% {
    opacity: 0;
    background: white;
  }
  100% {
    opacity: 0.9;
    background: #FFD700;
  }
}

/* ===== 灵魂锁链 ===== */
.soul-chain {
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 60px;
  height: 40px;
}

.soul-chain .chain-container {
  position: absolute;
  top: 0;
  left: -100px;
  width: 100%;
  height: 100%;
  opacity: 0;
}

.soul-chain .chain-container.playing {
  animation: chain-fly 0.5s ease-out forwards;
}

@keyframes chain-fly {
  0% {
    opacity: 1;
    transform: translateX(-100px) translateY(-50px);
  }
  100% {
    opacity: 1;
    transform: translateX(0) translateY(0);
  }
}

.soul-chain .chain-link {
  position: absolute;
  width: 8px;
  height: 12px;
  border: 2px solid #666;
  border-radius: 4px;
}

.soul-chain .chain-link.l1 { top: 0; left: 0; }
.soul-chain .chain-link.l2 { top: 8px; left: 6px; }
.soul-chain .chain-link.l3 { top: 0; left: 12px; }
.soul-chain .chain-link.l4 { top: 8px; left: 18px; }
.soul-chain .chain-link.l5 { top: 0; left: 24px; }
.soul-chain .chain-link.l6 { top: 8px; left: 30px; }

/* ===== 虚空之眼 ===== */
.void-eye {
  position: absolute;
  top: 45%;
  left: 50%;
  transform: translate(-50%, -50%);
}

.void-eye .eye-container {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #E74C3C;
  opacity: 0;
  transform: scale(0);
  display: flex;
  align-items: center;
  justify-content: center;
}

.void-eye .eye-container.playing {
  animation: eye-open 0.5s ease-out forwards;
}

.void-eye .eye-pupil {
  width: 2px;
  height: 4px;
  background: #000;
  border-radius: 1px;
}

.void-eye .eye-container:not(.playing) {
  animation: eye-pulse 2s ease-in-out infinite;
}

@keyframes eye-open {
  0% {
    opacity: 0;
    transform: scale(0);
  }
  100% {
    opacity: 0.7;
    transform: scale(1);
  }
}

@keyframes eye-pulse {
  0%, 100% {
    opacity: 0.6;
  }
  50% {
    opacity: 0.8;
  }
}

/* ===== 雾气缠绕 ===== */
.fog-wreath {
  bottom: 5px;
  left: 50%;
  transform: translateX(-50%);
  width: 60px;
  height: 20px;
}

.fog-wreath .fog-cloud {
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(255, 255, 255, 0.3) 0%, rgba(255, 255, 255, 0) 70%);
  opacity: 0.4;
  animation: fog-float 3s ease-in-out infinite;
}

.fog-wreath .fog-cloud.playing {
  animation: fog-rise 1s ease-out forwards;
}

@keyframes fog-float {
  0%, 100% {
    transform: translateX(-50%) translateY(0);
  }
  50% {
    transform: translateX(-50%) translateY(-5px);
  }
}

@keyframes fog-rise {
  0% {
    opacity: 0;
    transform: translateX(-50%) translateY(20px) scale(0.5);
  }
  100% {
    opacity: 0.4;
    transform: translateX(-50%) translateY(-10px) scale(1.2);
  }
}

/* ===== 星尘环绕 ===== */
.stardust-ring {
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 80px;
  height: 80px;
}

.stardust-ring .stardust-particles {
  position: relative;
  width: 100%;
  height: 100%;
}

.stardust-ring .stardust {
  position: absolute;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.8);
  box-shadow: 0 0 4px rgba(255, 255, 255, 0.6);
}

.pixel-character--work .stardust-ring .stardust {
  background: radial-gradient(circle, #fff 20%, #4A90D9 100%);
}

.pixel-character--life .stardust-ring .stardust {
  background: radial-gradient(circle, #fff 20%, #FF7A00 100%);
}

.pixel-character--habit .stardust-ring .stardust {
  background: radial-gradient(circle, #fff 20%, #4CAF50 100%);
}

.pixel-character--overview .stardust-ring .stardust:nth-child(3n+1) {
  background: radial-gradient(circle, #fff 20%, #4A90D9 100%);
}

.pixel-character--overview .stardust-ring .stardust:nth-child(3n+2) {
  background: radial-gradient(circle, #fff 20%, #FF7A00 100%);
}

.pixel-character--overview .stardust-ring .stardust:nth-child(3n) {
  background: radial-gradient(circle, #fff 20%, #4CAF50 100%);
}

.stardust-ring .stardust.s1 { top: 0; left: 50%; transform: translateX(-50%); }
.stardust-ring .stardust.s2 { top: 50%; right: 0; transform: translateY(-50%); }
.stardust-ring .stardust.s3 { bottom: 0; left: 50%; transform: translateX(-50%); }
.stardust-ring .stardust.s4 { top: 50%; left: 0; transform: translateY(-50%); }
.stardust-ring .stardust.s5 { top: 15%; left: 15%; }
.stardust-ring .stardust.s6 { top: 15%; right: 15%; }
.stardust-ring .stardust.s7 { bottom: 15%; left: 15%; }
.stardust-ring .stardust.s8 { bottom: 15%; right: 15%; }

/* ===== 暗物质外衣 ===== */
.dark-matter-coat {
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 64px;
  height: 64px;
  background: rgba(0, 0, 0, 0.15);
  mix-blend-mode: overlay;
  border-radius: 4px;
  opacity: 0.15;
}

.dark-matter-coat.playing {
  animation: dark-matter-shrink 0.8s ease-out forwards;
}

@keyframes dark-matter-shrink {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(2);
  }
  100% {
    opacity: 0.15;
    transform: translate(-50%, -50%) scale(1);
  }
}
</style>
