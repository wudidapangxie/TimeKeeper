/**
 * 角色数据测试辅助函数
 * 在浏览器控制台直接调用这些函数来修改角色数据
 */
import { getDatabase, saveDatabase } from '@/db/index'
import { useCharacterStore } from '@/stores/characterStore'

// 等级对应累计经验值映射表
const LEVEL_EXP_MAP: Record<number, number> = {
  1: 0,
  2: 50,
  3: 150,
  4: 350,
  5: 750,
  6: 1350,
  7: 2150,
  8: 3150,
  9: 4350,
  10: 5850,
  11: 7650,
  12: 9750,
  13: 12150,
  14: 14950,
  15: 18150,
  16: 21750,
  17: 25750,
  18: 30250,
  19: 35250,
  20: 41250
}

// 获取指定模块的角色记录
function getCharacterByModule(module: 'work' | 'life' | 'habit' | 'overview') {
  const db = getDatabase()
  if (!db) {
    console.error('[角色测试] 数据库未初始化')
    return null
  }
  
  const result = db.exec(`SELECT * FROM character WHERE module = '${module}' LIMIT 1`)
  if (result[0] && result[0].values.length > 0) {
    const columns = result[0].columns
    const row = result[0].values[0]
    const data: Record<string, any> = {}
    columns.forEach((col: string, i: number) => {
      data[col] = row[i]
    })
    return data
  }
  return null
}

// 确保角色记录存在，不存在则创建
function ensureCharacterExists(module: 'work' | 'life' | 'habit' | 'overview') {
  const db = getDatabase()
  if (!db) return false
  
  const existing = getCharacterByModule(module)
  if (existing) return true
  
  const now = new Date().toISOString()
  db.run(
    `INSERT INTO character (module, knowledge_level, knowledge_exp, sports_level, sports_exp, wealth_level, wealth_exp, health_level, health_exp, coins, knowledge_awakened, sports_awakened, wealth_awakened, health_awakened, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [module, 1, 0, 1, 0, 1, 0, 1, 0, 200, 0, 0, 0, 0, now, now]
  )
  saveDatabase()
  console.log(`[角色测试] 已为 ${module} 创建角色记录`)
  return true
}

// 刷新角色数据到 store
function refreshCharacterStore(module?: 'work' | 'life' | 'habit' | 'overview') {
  try {
    const characterStore = useCharacterStore()
    if (module) {
      characterStore.initCharacter(module)
    } else {
      characterStore.initCharacter(characterStore.currentModule)
    }
    
    // 触发自定义事件通知组件更新
    window.dispatchEvent(new CustomEvent('character-data-updated', { 
      detail: { module: module || characterStore.currentModule } 
    }))
  } catch (e) {
    console.warn('[角色测试] 刷新store失败，可能还未挂载:', e)
  }
}

/**
 * 设置角色等级
 * @param module 'work' | 'life' | 'habit' | 'overview'
 * @param level 1-20
 */
function setCharacterLevel(module: 'work' | 'life' | 'habit' | 'overview', level: number) {
  const db = getDatabase()
  if (!db) {
    console.error('[角色测试] 数据库未初始化，请刷新页面后重试')
    return
  }
  
  const targetLevel = Math.max(1, Math.min(20, level))
  const totalExp = LEVEL_EXP_MAP[targetLevel] || 0
  const expPerStat = Math.floor(totalExp / 4)
  
  console.log(`[角色测试] 设置 ${module} 异化体等级为 Lv.${targetLevel}`)
  console.log(`[角色测试] 累计经验: ${totalExp}, 每属性经验: ${expPerStat}`)
  
  ensureCharacterExists(module)
  
  const now = new Date().toISOString()
  db.run(
    `UPDATE character SET knowledge_level = ?, knowledge_exp = ?, sports_level = ?, sports_exp = ?, wealth_level = ?, wealth_exp = ?, health_level = ?, health_exp = ?, updated_at = ? WHERE module = ?`,
    [targetLevel, expPerStat, targetLevel, expPerStat, targetLevel, expPerStat, targetLevel, expPerStat, now, module]
  )
  
  saveDatabase()
  refreshCharacterStore(module)
  
  console.log(`[角色测试] ✓ ${module} 异化体等级已设为 Lv.${targetLevel}`)
}

/**
 * 设置角色觉醒状态
 * @param module 'work' | 'life' | 'habit' | 'overview'
 * @param attribute 'knowledge' | 'sports' | 'wealth' | 'health'
 */
function awakenAttribute(module: 'work' | 'life' | 'habit' | 'overview', attribute: 'knowledge' | 'sports' | 'wealth' | 'health') {
  const db = getDatabase()
  if (!db) {
    console.error('[角色测试] 数据库未初始化，请刷新页面后重试')
    return
  }
  
  ensureCharacterExists(module)
  
  const now = new Date().toISOString()
  const awakenedField = `${attribute}_awakened`
  const expField = `${attribute}_exp`
  
  db.run(
    `UPDATE character SET ${awakenedField} = 1, ${expField} = 300, updated_at = ? WHERE module = ?`,
    [now, module]
  )
  
  saveDatabase()
  refreshCharacterStore(module)
  
  const attrNames: Record<string, string> = {
    knowledge: '知识',
    sports: '运动',
    wealth: '财富',
    health: '健康'
  }
  console.log(`[角色测试] ✓ ${module} 异化体的 ${attrNames[attribute]} 属性已觉醒`)
}

/**
 * 设置角色金币
 * @param module 'work' | 'life' | 'habit' | 'overview'
 * @param gold 金币数量
 */
function setGold(module: 'work' | 'life' | 'habit' | 'overview', gold: number) {
  const db = getDatabase()
  if (!db) {
    console.error('[角色测试] 数据库未初始化，请刷新页面后重试')
    return
  }
  
  ensureCharacterExists(module)
  
  const now = new Date().toISOString()
  db.run(
    `UPDATE character SET coins = ?, updated_at = ? WHERE module = ?`,
    [Math.max(0, gold), now, module]
  )
  
  saveDatabase()
  refreshCharacterStore(module)
  
  console.log(`[角色测试] ✓ ${module} 异化体金币已设为 ${gold}`)
}

/**
 * 重置所有角色数据
 */
function resetCharacterData() {
  const db = getDatabase()
  if (!db) {
    console.error('[角色测试] 数据库未初始化，请刷新页面后重试')
    return
  }
  
  db.run('DELETE FROM character_modifications')
  db.run('DELETE FROM character')
  
  saveDatabase()
  
  // 触发所有模块刷新
  const modules: Array<'work' | 'life' | 'habit' | 'overview'> = ['work', 'life', 'habit', 'overview']
  modules.forEach(m => refreshCharacterStore(m))
  
  console.log('[角色测试] ✓ 已重置所有角色数据')
}

/**
 * 显示所有角色状态
 */
function showCharacterStatus() {
  const db = getDatabase()
  if (!db) {
    console.error('[角色测试] 数据库未初始化，请刷新页面后重试')
    return
  }
  
  const result = db.exec('SELECT module, knowledge_level, sports_level, wealth_level, health_level, coins, knowledge_awakened, sports_awakened, wealth_awakened, health_awakened FROM character ORDER BY module')
  
  if (!result[0] || result[0].values.length === 0) {
    console.log('[角色测试] 没有角色数据，请刷新页面初始化')
    return
  }
  
  const columns = result[0].columns
  const rows = result[0].values.map((row: any[]) => {
    const obj: any = {}
    columns.forEach((col: string, i: number) => {
      if (col === 'module') {
        const moduleNames: Record<string, string> = {
          work: '工作异化体',
          life: '生活异化体',
          habit: '习惯异化体',
          overview: '混沌聚合体'
        }
        obj[col] = `${moduleNames[row[i]] || row[i]} (${row[i]})`
      } else {
        obj[col] = row[i]
      }
    })
    return obj
  })
  
  console.log('[角色测试] ════════════════════════════════════')
  console.log('[角色测试] 当前角色状态：')
  console.table(rows)
  console.log('[角色测试] ════════════════════════════════════')
}

/**
 * 增加金币
 * @param module 'work' | 'life' | 'habit' | 'overview'
 * @param amount 金币数量（可正可负）
 */
function addGold(module: 'work' | 'life' | 'habit' | 'overview', amount: number) {
  const db = getDatabase()
  if (!db) {
    console.error('[角色测试] 数据库未初始化，请刷新页面后重试')
    return
  }
  
  ensureCharacterExists(module)
  
  const result = db.exec(`SELECT coins FROM character WHERE module = '${module}' LIMIT 1`)
  if (!result[0] || !result[0].values[0]) {
    console.error('[角色测试] 未找到角色数据')
    return
  }
  
  const currentGold = parseInt(result[0].values[0][0] as string, 10) || 0
  const newGold = Math.max(0, currentGold + amount)
  
  const now = new Date().toISOString()
  db.run(
    `UPDATE character SET coins = ?, updated_at = ? WHERE module = ?`,
    [newGold, now, module]
  )
  
  saveDatabase()
  refreshCharacterStore(module)
  
  console.log(`[角色测试] ✓ ${module} 异化体金币 ${currentGold} + ${amount} = ${newGold}`)
}

/**
 * 设置角色等级（简化版）
 * @param module 'work' | 'life' | 'habit' | 'overview'
 * @param level 1-20
 */
function setLevel(module: 'work' | 'life' | 'habit' | 'overview', level: number) {
  setCharacterLevel(module, level)
}

/**
 * 重置角色为初始状态
 * @param module 'work' | 'life' | 'habit' | 'overview'
 */
function resetToLevel1(module: 'work' | 'life' | 'habit' | 'overview') {
  const db = getDatabase()
  if (!db) {
    console.error('[角色测试] 数据库未初始化，请刷新页面后重试')
    return
  }
  
  ensureCharacterExists(module)
  
  const charResult = db.exec(`SELECT id FROM character WHERE module = '${module}' LIMIT 1`)
  const characterId = charResult[0]?.values[0]?.[0]
  
  if (characterId) {
    db.run('DELETE FROM character_modifications WHERE character_id = ?', [characterId])
  }
  
  const now = new Date().toISOString()
  db.run(
    `UPDATE character SET 
      knowledge_level = 1, knowledge_exp = 0, knowledge_awakened = 0,
      sports_level = 1, sports_exp = 0, sports_awakened = 0,
      wealth_level = 1, wealth_exp = 0, wealth_awakened = 0,
      health_level = 1, health_exp = 0, health_awakened = 0,
      coins = 0, updated_at = ? WHERE module = ?`,
    [now, module]
  )
  
  saveDatabase()
  refreshCharacterStore(module)
  
  console.log(`[角色测试] ✓ ${module} 异化体已重置为初始状态 (Lv.1, 金币0)`)
}

/**
 * 临时预览等级外观（不改数据库）
 * @param module 'work' | 'life' | 'habit' | 'overview'
 * @param level 1-20
 */
function previewLevel(module: 'work' | 'life' | 'habit' | 'overview', level: number) {
  const targetLevel = Math.max(1, Math.min(20, level))
  
  window.dispatchEvent(new CustomEvent('character-preview-level', {
    detail: { module, level: targetLevel }
  }))
  
  console.log(`[角色测试] ✓ ${module} 异化体临时预览 Lv.${targetLevel} (刷新页面恢复真实数据)`)
}

/**
 * 一键设置所有角色等级
 * @param level 1-20
 */
function setAllLevels(level: number) {
  const modules: Array<'work' | 'life' | 'habit'> = ['work', 'life', 'habit']
  modules.forEach(module => {
    setCharacterLevel(module, level)
  })
  
  console.log(`[角色测试] ✓ work/life/habit 三个角色已设为 Lv.${level}`)
}

/**
 * 显示所有角色状态（简化版）
 */
function showAllStatus() {
  showCharacterStatus()
}

/**
 * 一键满级（所有角色 Lv.20，全部觉醒，金币5000）
 */
function setCharacterAllMax() {
  console.log('[角色测试] 开始一键满级...')
  
  const modules: Array<'work' | 'life' | 'habit' | 'overview'> = ['work', 'life', 'habit', 'overview']
  const now = new Date().toISOString()
  
  const db = getDatabase()
  if (!db) {
    console.error('[角色测试] 数据库未初始化，请刷新页面后重试')
    return
  }
  
  modules.forEach(module => {
    ensureCharacterExists(module)
    
    db.run(
      `UPDATE character SET 
        knowledge_level = 20, knowledge_exp = 41250, knowledge_awakened = 1,
        sports_level = 20, sports_exp = 41250, sports_awakened = 1,
        wealth_level = 20, wealth_exp = 41250, wealth_awakened = 1,
        health_level = 20, health_exp = 41250, health_awakened = 1,
        coins = 5000, updated_at = ? WHERE module = ?`,
      [now, module]
    )
  })
  
  saveDatabase()
  
  modules.forEach(m => refreshCharacterStore(m))
  
  console.log('[角色测试] ════════════════════════════════════')
  console.log('[角色测试] ✓ 一键满级完成！')
  console.log('[角色测试]   - 三个子异化体: Lv.20, 全部觉醒, 5000金币')
  console.log('[角色测试]   - 混沌聚合体: Lv.20, 全部觉醒, 5000金币')
  console.log('[角色测试]   请刷新页面查看终极形态！')
  console.log('[角色测试] ════════════════════════════════════')
}

// 挂载到 window 对象
if (typeof window !== 'undefined') {
  ;(window as any).setCharacterLevel = setCharacterLevel
  ;(window as any).awakenAttribute = awakenAttribute
  ;(window as any).setGold = setGold
  ;(window as any).resetCharacterData = resetCharacterData
  ;(window as any).showCharacterStatus = showCharacterStatus
  ;(window as any).setCharacterAllMax = setCharacterAllMax
  ;(window as any).addGold = addGold
  ;(window as any).setLevel = setLevel
  ;(window as any).resetToLevel1 = resetToLevel1
  ;(window as any).previewLevel = previewLevel
  ;(window as any).setAllLevels = setAllLevels
  ;(window as any).showAllStatus = showAllStatus
  
  console.log('[角色测试] ════════════════════════════════════')
  console.log('[角色测试] 角色测试函数已挂载：')
  console.log('[角色测试]   setCharacterLevel(module, level)  - 设置角色等级 (1-20)')
  console.log('[角色测试]   awakenAttribute(module, attr)       - 设置属性觉醒')
  console.log('[角色测试]   setGold(module, gold)              - 设置金币数量')
  console.log('[角色测试]   addGold(module, amount)            - 增加金币（可正可负）')
  console.log('[角色测试]   setLevel(module, level)            - 设置等级（简化版）')
  console.log('[角色测试]   resetToLevel1(module)              - 重置为初始状态')
  console.log('[角色测试]   previewLevel(module, level)        - 临时预览等级')
  console.log('[角色测试]   setAllLevels(level)                - 一键设置所有角色等级')
  console.log('[角色测试]   showAllStatus()                    - 显示所有角色状态')
  console.log('[角色测试]   resetCharacterData()               - 重置所有角色数据')
  console.log('[角色测试]   showCharacterStatus()              - 显示所有角色状态')
  console.log('[角色测试]   setCharacterAllMax()               - 一键满级测试')
  console.log('[角色测试] 示例:')
  console.log('[角色测试]   addGold("work", 100)')
  console.log('[角色测试]   setLevel("life", 5)')
  console.log('[角色测试]   setAllLevels(10)')
  console.log('[角色测试] ════════════════════════════════════')
}

export {
  setCharacterLevel,
  awakenAttribute,
  setGold,
  resetCharacterData,
  showCharacterStatus,
  setCharacterAllMax,
  addGold,
  setLevel,
  resetToLevel1,
  previewLevel,
  setAllLevels,
  showAllStatus
}
