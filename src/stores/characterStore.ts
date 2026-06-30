/**
 * Pinia 状态管理 - 角色相关
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getDatabase, saveDatabase } from '@/db/index'
import type { Character, CharacterItem } from '@/db/schema'
import { 
  getOwnedItems, 
  SHOP_ITEMS,
  getCharacterModifications,
  isDecorativeModificationOwned,
  getAttributeModificationStacks,
  getAttributeModificationPrice,
  purchaseModification,
  getOwnedDecorativeModClasses,
  getAttributeBoostMultiplier,
  DECORATIVE_MODIFICATIONS,
  ATTRIBUTE_MODIFICATIONS
} from '@/db/operations'

// 升级阈值表（Lv.1-20）
const LEVEL_THRESHOLDS: Record<number, number> = {
  1: 50,
  2: 100,
  3: 200,
  4: 400,
  5: 600,
  6: 800,
  7: 1000,
  8: 1200,
  9: 1500,
  10: 2000,
  11: 2500,
  12: 3000,
  13: 3500,
  14: 4000,
  15: 4500,
  16: 5000,
  17: 5500,
  18: 6000,
  19: 6500,
  20: 7000
}

// 觉醒阈值（属性经验达到此值触发觉醒）
const AWAKEN_THRESHOLD = 300

// 获取升级到下一级所需的经验值
function getExpNeeded(level: number): number {
  return LEVEL_THRESHOLDS[level] || level * 500
}

export const useCharacterStore = defineStore('character', () => {
  // 状态
  const character = ref<Character | null>(null)
  const items = ref<CharacterItem[]>([])
  const isLoading = ref(false)
  const isPanelOpen = ref(false)
  const currentModule = ref<'work' | 'life' | 'habit' | 'overview'>('habit')
  
  // 升级事件队列
  const levelUpEvents = ref<{ stat: string; oldLevel: number; newLevel: number }[]>([])
  
  // 觉醒事件队列
  const awakeningEvents = ref<{ stat: 'knowledge' | 'sports' | 'wealth' | 'health' }[]>([])
  
  // Lv.15临界点提示
  const showLv15Message = ref(false)
  
  // Lv.20终极形态提示
  const showLv20Message = ref(false)

  // 计算属性 - 总等级
  const totalLevel = computed(() => {
    if (!character.value) return 0
    return (
      character.value.knowledge_level +
      character.value.sports_level +
      character.value.wealth_level +
      character.value.health_level
    )
  })

  // 计算属性 - 总金币
  const totalCoins = computed(() => {
    return character.value?.coins ?? 0
  })

  // 计算属性 - 获取指定属性的升级进度 (0-100)
  function getLevelProgress(stat: 'knowledge' | 'sports' | 'wealth' | 'health') {
    if (!character.value) return 0
    const level = character.value[`${stat}_level`] as number
    const exp = character.value[`${stat}_exp`] as number
    const expNeeded = getExpNeeded(level)
    return Math.min((exp / expNeeded) * 100, 100)
  }

  // 计算属性 - 是否解锁觉醒功能（角色等级达到Lv.10）
  const isAwakenUnlocked = computed(() => {
    if (!character.value) return false
    // 任意一个属性达到Lv.10即解锁觉醒
    return (
      character.value.knowledge_level >= 10 ||
      character.value.sports_level >= 10 ||
      character.value.wealth_level >= 10 ||
      character.value.health_level >= 10
    )
  })

  // 计算属性 - 获取指定属性的觉醒进度 (0-100)
  function getAwakenProgress(stat: 'knowledge' | 'sports' | 'wealth' | 'health') {
    if (!character.value) return 0
    const awakened = character.value[`${stat}_awakened`] as number
    if (awakened === 1) return 100 // 已觉醒显示100%
    const exp = character.value[`${stat}_exp`] as number
    return Math.min((exp / AWAKEN_THRESHOLD) * 100, 100)
  }

  // 计算属性 - 检查指定属性是否已觉醒
  function isAwakened(stat: 'knowledge' | 'sports' | 'wealth' | 'health'): boolean {
    if (!character.value) return false
    return character.value[`${stat}_awakened`] === 1
  }

  // 计算属性 - 已觉醒属性数量
  const awakenedCount = computed(() => {
    if (!character.value) return 0
    return (
      character.value.knowledge_awakened +
      character.value.sports_awakened +
      character.value.wealth_awakened +
      character.value.health_awakened
    )
  })

  // 计算属性 - 已觉醒属性列表
  const awakenedStats = computed(() => {
    if (!character.value) return []
    const stats: ('knowledge' | 'sports' | 'wealth' | 'health')[] = []
    if (character.value.knowledge_awakened === 1) stats.push('knowledge')
    if (character.value.sports_awakened === 1) stats.push('sports')
    if (character.value.wealth_awakened === 1) stats.push('wealth')
    if (character.value.health_awakened === 1) stats.push('health')
    return stats
  })

  // 计算属性 - 觉醒CSS类列表（用于异化生物外观）
  const awakenCssClasses = computed(() => {
    if (!character.value) return []
    const classes: string[] = []
    if (character.value.knowledge_awakened === 1) classes.push('awakened-knowledge')
    if (character.value.sports_awakened === 1) classes.push('awakened-sports')
    if (character.value.wealth_awakened === 1) classes.push('awakened-wealth')
    if (character.value.health_awakened === 1) classes.push('awakened-health')
    
    // 多属性叠加效果
    if (awakenedCount.value >= 2) classes.push('awakened-multi')
    if (awakenedCount.value === 4) classes.push('fully-awakened')
    
    // Lv.15+临界点效果
    const maxLevel = Math.max(
      character.value.knowledge_level,
      character.value.sports_level,
      character.value.wealth_level,
      character.value.health_level
    )
    if (maxLevel >= 15) classes.push('awaken-critical')
    
    // Lv.20终极形态
    if (maxLevel >= 20) {
      if (awakenedCount.value === 0) classes.push('ultimate-basic')
      else if (awakenedCount.value < 4) classes.push('ultimate-partial')
      else classes.push('ultimate-chaos')
    }
    
    return classes
  })

  // 动作 - 初始化角色数据
  function initCharacter(module?: 'work' | 'life' | 'habit' | 'overview') {
    isLoading.value = true
    try {
      const db = getDatabase()
      if (!db) return
      
      const targetModule = module || currentModule.value
      currentModule.value = targetModule
      
      console.log('[CharacterStore] 初始化角色数据，module:', targetModule)
      
      const result = db.exec(`SELECT * FROM character WHERE module = '${targetModule}' LIMIT 1`)
      if (result[0] && result[0].values.length > 0) {
        const columns = result[0].columns
        const row = result[0].values[0]
        character.value = {} as Character
        columns.forEach((col: string, i: number) => {
          (character.value as any)[col] = row[i]
        })
      }
      
      // 加载物品
      const itemsResult = db.exec('SELECT * FROM character_items WHERE equipped = 1')
      if (itemsResult[0]) {
        const columns = itemsResult[0].columns
        items.value = itemsResult[0].values.map((row: unknown[]) => {
          const item: any = {}
          columns.forEach((col: string, i: number) => {
            item[col] = row[i]
          })
          return item as CharacterItem
        })
      }
    } catch (e) {
      console.error('[CharacterStore] 初始化失败:', e)
    } finally {
      isLoading.value = false
    }
  }

  // 动作 - 更新经验（自动应用属性增幅）
  function addExp(stat: 'knowledge' | 'sports' | 'wealth' | 'health', baseAmount: number) {
    const boostedAmount = calculateBoostedExp(stat, baseAmount)
    updateExp(stat, boostedAmount)
  }

  // 动作 - 更新经验（原始值，不应用增幅）
  function updateExp(stat: 'knowledge' | 'sports' | 'wealth' | 'health', amount: number) {
    if (!character.value) return
    const db = getDatabase()
    if (!db) return
    
    const expKey = `${stat}_exp` as keyof Character
    const levelKey = `${stat}_level` as keyof Character
    const awakenKey = `${stat}_awakened` as keyof Character
    
    let currentExp = (character.value[expKey] as number) + amount
    let currentLevel = character.value[levelKey] as number
    let currentAwakened = (character.value[awakenKey] as number) || 0
    let oldLevel = currentLevel
    
    // 检查是否升级
    while (currentExp >= getExpNeeded(currentLevel)) {
      currentExp -= getExpNeeded(currentLevel)
      currentLevel++
      
      // 添加升级事件
      levelUpEvents.value.push({
        stat,
        oldLevel: currentLevel - 1,
        newLevel: currentLevel
      })
      
      // Lv.15临界点提示
      if (currentLevel === 15) {
        showLv15Message.value = true
        setTimeout(() => {
          showLv15Message.value = false
        }, 3000)
      }
      
      // Lv.20终极形态提示
      if (currentLevel === 20) {
        showLv20Message.value = true
        setTimeout(() => {
          showLv20Message.value = false
        }, 3000)
      }
    }
    
    // 检查觉醒触发条件（Lv.10解锁，经验达300，未觉醒）
    if (currentLevel >= 10 && currentAwakened === 0 && currentExp >= AWAKEN_THRESHOLD) {
      currentAwakened = 1
      currentExp = currentExp - AWAKEN_THRESHOLD // 扣除觉醒所需经验
      
      // 添加觉醒事件
      awakeningEvents.value.push({ stat })
      
      // 3秒后清除觉醒事件
      setTimeout(() => {
        awakeningEvents.value = awakeningEvents.value.filter(e => e.stat !== stat)
      }, 2000)
    }
    
    // 更新数据库
    const now = new Date().toISOString()
    db.run(
      `UPDATE character SET ${expKey} = ?, ${levelKey} = ?, ${awakenKey} = ?, updated_at = ? WHERE id = ?`,
      [currentExp, currentLevel, currentAwakened, now, character.value.id]
    )
    saveDatabase()
    
    // 更新本地状态
    ;(character.value[expKey] as number) = currentExp
    ;(character.value[levelKey] as number) = currentLevel
    ;(character.value[awakenKey] as number) = currentAwakened
    character.value.updated_at = now
    
    // 如果有升级，触发事件清除
    if (oldLevel !== currentLevel) {
      setTimeout(() => {
        levelUpEvents.value = levelUpEvents.value.filter(e => e.stat !== stat || e.newLevel !== currentLevel)
      }, 3000)
    }
  }

  // 动作 - 更新金币
  function updateCoins(amount: number) {
    if (!character.value) return
    const db = getDatabase()
    if (!db) return
    
    const newCoins = Math.max(0, character.value.coins + amount)
    const now = new Date().toISOString()
    
    db.run(
      'UPDATE character SET coins = ?, updated_at = ? WHERE id = ?',
      [newCoins, now, character.value.id]
    )
    saveDatabase()
    
    character.value.coins = newCoins
    character.value.updated_at = now
  }

  // 动作 - 切换面板显示
  function togglePanel() {
    isPanelOpen.value = !isPanelOpen.value
  }

  // 动作 - 关闭面板
  function closePanel() {
    isPanelOpen.value = false
  }

  // 动作 - 打开面板
  function openPanel(module?: 'work' | 'life' | 'habit' | 'overview') {
    if (module) {
      initCharacter(module)
    }
    isPanelOpen.value = true
  }

  // 计算属性 - 获取已购买的道具列表
  const ownedItems = computed(() => {
    return getOwnedItems()
  })

  // 计算属性 - 获取已购买道具的 CSS 类列表
  const itemCssClasses = computed(() => {
    const classes: string[] = []
    ownedItems.value.forEach(item => {
      const shopItem = SHOP_ITEMS.find(s => s.id === item.item_id)
      if (shopItem) {
        classes.push(shopItem.cssClass)
      }
    })
    return classes
  })

  // 异化改造状态
  const ownedDecorativeMods = computed(() => {
    if (!character.value?.id) return []
    return getCharacterModifications(character.value.id).filter(m => m.type === 'decorative')
  })

  const ownedAttributeMods = computed(() => {
    if (!character.value?.id) return []
    return getCharacterModifications(character.value.id).filter(m => m.type === 'attribute')
  })

  // 获取已拥有的装饰改造CSS类列表
  const modificationCssClasses = computed(() => {
    if (!character.value?.id) return []
    return getOwnedDecorativeModClasses(character.value.id)
  })

  // 检查装饰改造是否已拥有
  function checkDecorativeOwned(modId: string): boolean {
    if (!character.value?.id) return false
    return isDecorativeModificationOwned(character.value.id, modId)
  }

  // 获取属性改造叠加次数
  function getModStacks(modId: string): number {
    if (!character.value?.id) return 0
    return getAttributeModificationStacks(character.value.id, modId)
  }

  // 获取属性改造价格
  function getModPrice(modId: string): number {
    if (!character.value?.id) return 0
    const stacks = getModStacks(modId)
    return getAttributeModificationPrice(modId, stacks)
  }

  // 购买改造
  function buyModification(modType: 'decorative' | 'attribute', modId: string, price: number): { success: boolean; message: string } {
    if (!character.value?.id) return { success: false, message: '角色数据不存在' }
    const result = purchaseModification(character.value.id, modType, modId, price)
    if (result.success) {
      initCharacter()
      
      if (modType === 'decorative') {
        window.dispatchEvent(new CustomEvent('modification-purchased', {
          detail: { modId, module: currentModule.value }
        }))
      }
    }
    return result
  }

  // 计算属性增幅后的经验值（包含属性改造和Lv.15加成）
  function calculateBoostedExp(attribute: 'knowledge' | 'sports' | 'wealth' | 'health', baseExp: number): number {
    if (!character.value?.id) return baseExp
    
    // 属性改造增幅
    const modMultiplier = getAttributeBoostMultiplier(character.value.id, attribute)
    
    // Lv.15+经验加成10%
    const level = character.value[`${attribute}_level`] as number
    const lv15Bonus = level >= 15 ? 1.1 : 1
    
    return Math.ceil(baseExp * modMultiplier * lv15Bonus)
  }

  // 获取属性改造增幅列表
  const attributeModsList = computed(() => {
    return ATTRIBUTE_MODIFICATIONS.map(mod => ({
      ...mod,
      stacks: getModStacks(mod.id),
      currentPrice: getModPrice(mod.id),
      isMaxed: getModStacks(mod.id) >= mod.maxStacks
    }))
  })

  // 获取装饰改造列表
  const decorativeModsList = computed(() => {
    return DECORATIVE_MODIFICATIONS.map(mod => ({
      ...mod,
      owned: checkDecorativeOwned(mod.id)
    }))
  })

  // 动作 - 刷新道具数据
  function refreshItems() {
    items.value = getOwnedItems()
  }

  return {
    // 状态
    character,
    items,
    isLoading,
    isPanelOpen,
    currentModule,
    levelUpEvents,
    awakeningEvents,
    showLv15Message,
    showLv20Message,
    // 计算属性
    totalLevel,
    totalCoins,
    getLevelProgress,
    ownedItems,
    itemCssClasses,
    ownedDecorativeMods,
    ownedAttributeMods,
    modificationCssClasses,
    attributeModsList,
    decorativeModsList,
    // 觉醒相关
    isAwakenUnlocked,
    getAwakenProgress,
    isAwakened,
    awakenedCount,
    awakenedStats,
    awakenCssClasses,
    // 动作
    initCharacter,
    addExp,
    updateExp,
    updateCoins,
    togglePanel,
    closePanel,
    openPanel,
    refreshItems,
    checkDecorativeOwned,
    getModStacks,
    getModPrice,
    buyModification,
    calculateBoostedExp
  }
})
