/**
 * 测试数据服务
 * 用于在浏览器中注入测试数据
 */

import type { Record, Habit, HabitLog, Summary, Character, CharacterModification } from './schema'

// 工作记录模板
const workTemplates = [
  '完成了项目需求文档的编写',
  '参加了产品评审会议',
  '修复了3个BUG',
  '开发了用户登录功能',
  '编写了API接口文档',
  '进行了代码审查',
  '更新了项目进度报告',
  '学习了Vue3新特性',
  '优化了页面性能',
  '部署了测试环境',
  '完成了单元测试',
  '进行了技术分享',
  '解决了线上问题',
  '整理了技术文档',
  '参与了需求评审'
]

// 生活记录模板
const lifeTemplates = [
  '今天天气不错，去公园散步了',
  '看了一部精彩的电影',
  '和朋友一起吃了晚餐',
  '阅读了一本好书',
  '做了一顿丰盛的晚餐',
  '整理了房间',
  '学习了新的菜谱',
  '听了一场音乐会',
  '去健身房锻炼了',
  '陪家人聊天',
  '看了一场球赛',
  '逛了商场',
  '做了瑜伽',
  '学习了新技能',
  '和朋友聚会'
]

// 工作标签
const workTags = ['会议', '开发/编码', '文档撰写', '沟通/协作', '调研/学习', '其他']

// 生活标签
const lifeTags = ['餐饮', '交通', '购物', '娱乐', '医疗', '其他']

// 记账分类
const expenseCategories = ['餐饮', '交通', '购物', '娱乐', '医疗', '教育']

// 生成随机整数
function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}



// 生成指定日期的时间戳（随机时分秒）
function randomTimeOnDate(date: Date): string {
  const hours = randomInt(0, 23)
  const minutes = randomInt(0, 59)
  const seconds = randomInt(0, 59)
  date.setHours(hours, minutes, seconds, 0)
  return date.toISOString()
}

// 生成工作记录（覆盖过去一个月，每天至少1条）
export function generateWorkRecords(): Omit<Record, 'id'>[] {
  const records: Omit<Record, 'id'>[] = []
  const now = new Date()
  
  // 确保过去30天每天至少有1条记录
  for (let daysAgo = 0; daysAgo < 30; daysAgo++) {
    const date = new Date(now)
    date.setDate(date.getDate() - daysAgo)
    
    // 每天生成1-3条记录
    const recordsPerDay = randomInt(1, 3)
    for (let j = 0; j < recordsPerDay; j++) {
      const template = workTemplates[randomInt(0, workTemplates.length - 1)]
      const tags = [workTags[randomInt(0, workTags.length - 1)]]
      
      records.push({
        board: 'work',
        content_raw: template,
        category: tags[0],
        tags: tags,
        amount: undefined,
        currency: undefined,
        expense_type: null,
        event_time: null,
        status: 'active',
        completed: randomInt(0, 1), // 随机完成状态
        created_at: randomTimeOnDate(new Date(date)),
        updated_at: randomTimeOnDate(new Date(date))
      })
    }
  }
  
  return records
}

// 生成生活记录（覆盖过去一个月，每天至少1条）
export function generateLifeRecords(): Omit<Record, 'id'>[] {
  const records: Omit<Record, 'id'>[] = []
  const now = new Date()
  
  // 确保过去30天每天至少有1条记录
  for (let daysAgo = 0; daysAgo < 30; daysAgo++) {
    const date = new Date(now)
    date.setDate(date.getDate() - daysAgo)
    
    // 每天生成1-2条记录
    const recordsPerDay = randomInt(1, 2)
    for (let j = 0; j < recordsPerDay; j++) {
      const template = lifeTemplates[randomInt(0, lifeTemplates.length - 1)]
      const tags = [lifeTags[randomInt(0, lifeTags.length - 1)]]
      
      records.push({
        board: 'life',
        content_raw: template,
        category: tags[0],
        tags: tags,
        amount: undefined,
        currency: undefined,
        expense_type: null,
        event_time: null,
        status: 'active',
        completed: randomInt(0, 1), // 随机完成状态
        created_at: randomTimeOnDate(new Date(date)),
        updated_at: randomTimeOnDate(new Date(date))
      })
    }
  }
  
  return records
}

// 生成记账记录（覆盖过去一个月，每天至少1条）
export function generateExpenseRecords(): Omit<Record, 'id'>[] {
  const records: Omit<Record, 'id'>[] = []
  const now = new Date()
  
  // 确保过去30天每天至少有1条记录
  for (let daysAgo = 0; daysAgo < 30; daysAgo++) {
    const date = new Date(now)
    date.setDate(date.getDate() - daysAgo)
    
    // 每天生成1-2条记账记录
    const recordsPerDay = randomInt(1, 2)
    for (let j = 0; j < recordsPerDay; j++) {
      const isIncome = Math.random() > 0.75 // 25% 收入
      const category = expenseCategories[randomInt(0, expenseCategories.length - 1)]
      const amount = isIncome 
        ? randomInt(1000, 10000) 
        : randomInt(10, 500)
      
      records.push({
        board: 'life',
        content_raw: isIncome ? '工资收入' : `消费：${category}`,
        category: category,
        tags: [category],
        amount: amount,
        currency: 'CNY',
        expense_type: isIncome ? 'income' : 'expense',
        event_time: null,
        status: 'active',
        completed: 1, // 记账记录默认已完成
        created_at: randomTimeOnDate(new Date(date)),
        updated_at: randomTimeOnDate(new Date(date))
      })
    }
  }
  
  return records
}

// 生成习惯数据
export function generateHabits(): Omit<Habit, 'id'>[] {
  const habits: Omit<Habit, 'id'>[] = [
    {
      name: '早起',
      period_type: 'daily',
      period_days: undefined,
      reminder_time: '07:00',
      holiday_skip: 0,
      status: 'active',
      created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      name: '阅读',
      period_type: 'daily',
      period_days: undefined,
      reminder_time: '21:00',
      holiday_skip: 0,
      status: 'active',
      created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      name: '健身',
      period_type: 'weekly',
      period_days: '1,3,5',
      reminder_time: '18:00',
      holiday_skip: 0,
      status: 'active',
      created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      name: '冥想',
      period_type: 'daily',
      period_days: undefined,
      reminder_time: '08:00',
      holiday_skip: 1,
      status: 'active',
      created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      name: '写日记',
      period_type: 'daily',
      period_days: undefined,
      reminder_time: '22:00',
      holiday_skip: 1,
      status: 'active',
      created_at: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date().toISOString()
    }
  ]
  return habits
}

// 生成习惯打卡记录
export function generateHabitLogs(habitId: number): Omit<HabitLog, 'id'>[] {
  const logs: Omit<HabitLog, 'id'>[] = []
  const now = new Date()
  
  // 生成最近14天的打卡记录（随机打卡）
  for (let i = 0; i < 14; i++) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)
    const logDate = date.toISOString().split('T')[0]
    
    // 70% 的概率打卡成功
    if (Math.random() > 0.3) {
      logs.push({
        habit_id: habitId,
        log_date: logDate,
        completed: true,
        created_at: date.toISOString()
      })
    }
  }
  
  return logs
}

// 生成日总结
export function generateDailySummaries(days: number = 14): Omit<Summary, 'id'>[] {
  const summaries: Omit<Summary, 'id'>[] = []
  const now = new Date()
  
  for (let i = 0; i < days; i++) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)
    const dateStr = date.toISOString().split('T')[0]
    
    // 生成工作总结
    summaries.push({
      board: 'work',
      date: dateStr,
      content: `今日工作记录：完成了${randomInt(3, 8)}项任务，包括开发、会议和文档编写。`,
      record_count: randomInt(3, 8),
      tags: ['会议', '开发/编码'],
      created_at: date.toISOString()
    })
    
    // 生成生活总结
    summaries.push({
      board: 'life',
      date: dateStr,
      content: `今日生活记录：进行了${randomInt(2, 5)}项活动，状态良好。`,
      record_count: randomInt(2, 5),
      tags: ['娱乐', '餐饮'],
      created_at: date.toISOString()
    })
  }
  
  return summaries
}

// 生成周总结
export function generateWeeklySummaries(weeks: number = 4): Omit<Summary, 'id'>[] {
  const summaries: Omit<Summary, 'id'>[] = []
  const now = new Date()
  
  for (let w = 0; w < weeks; w++) {
    // 获取本周一的日期
    const monday = new Date(now)
    monday.setDate(now.getDate() - now.getDay() + 1 - w * 7)
    const weekStart = monday.toISOString().split('T')[0]
    
    // 工作周总结
    summaries.push({
      board: 'work',
      date: weekStart,
      content: `第${w + 1}周工作总结：本周共完成${randomInt(15, 30)}项任务，效率较高。重点完成了项目开发和代码审查工作。`,
      record_count: randomInt(15, 30),
      tags: ['开发/编码', '会议', '文档撰写'],
      created_at: monday.toISOString()
    })
    
    // 生活周总结
    summaries.push({
      board: 'life',
      date: weekStart,
      content: `第${w + 1}周生活总结：本周生活充实，进行了${randomInt(8, 15)}项活动，保持良好作息。`,
      record_count: randomInt(8, 15),
      tags: ['娱乐', '餐饮', '健身'],
      created_at: monday.toISOString()
    })
  }
  
  return summaries
}

// 生成月总结
export function generateMonthlySummaries(months: number = 3): Omit<Summary, 'id'>[] {
  const summaries: Omit<Summary, 'id'>[] = []
  const now = new Date()
  
  for (let m = 0; m < months; m++) {
    const date = new Date(now.getFullYear(), now.getMonth() - m, 1)
    const monthStart = date.toISOString().split('T')[0]
    
    // 工作月总结
    summaries.push({
      board: 'work',
      date: monthStart,
      content: `${date.getFullYear()}年${date.getMonth() + 1}月工作总结：本月共完成${randomInt(60, 100)}项任务，达成月度目标。主要成果包括完成3个功能模块开发，参与5次项目评审。`,
      record_count: randomInt(60, 100),
      tags: ['开发/编码', '会议', '文档撰写', '沟通/协作'],
      created_at: date.toISOString()
    })
    
    // 生活月总结
    summaries.push({
      board: 'life',
      date: monthStart,
      content: `${date.getFullYear()}年${date.getMonth() + 1}月生活总结：本月生活丰富多彩，共记录${randomInt(30, 50)}条生活记录。消费支出控制在预算范围内。`,
      record_count: randomInt(30, 50),
      tags: ['餐饮', '娱乐', '购物', '健身'],
      created_at: date.toISOString()
    })
  }
  
  return summaries
}

// ===== 异化工坊系统测试数据 =====

// 生成高等级角色数据（用于测试异化工坊）
export function generateHighLevelCharacterData(): Character {
  const now = new Date().toISOString()
  return {
    id: 1,
    module: 'habit',
    knowledge_level: 12,
    knowledge_exp: 150,
    sports_level: 10,
    sports_exp: 80,
    wealth_level: 8,
    wealth_exp: 120,
    health_level: 15,
    health_exp: 200,
    coins: 2000,  // 足够购买所有改造
    knowledge_awakened: 0,
    sports_awakened: 0,
    wealth_awakened: 0,
    health_awakened: 0,
    created_at: now,
    updated_at: now
  }
}

// 装饰改造ID列表（对应组件中的固定数据）
const DECORATIVE_MOD_IDS = [
  'shadow_aura',      // 暗影光晕
  'particle_trail',   // 粒子尾迹
  'lightning_crack',  // 闪电裂纹
  'soul_chain',       // 灵魂锁链
  'void_eye',         // 虚空之眼
  'fog_wreath',       // 雾气缠绕
  'stardust_ring',    // 星尘环绕
  'dark_matter_coat'  // 暗物质外衣
]

// 属性改造ID列表
const ATTRIBUTE_MOD_IDS = [
  'knowledge_boost',  // 知识增幅
  'sports_boost',     // 运动增幅
  'wealth_boost',     // 财富增幅
  'health_boost'      // 健康增幅
]

// 生成部分装饰改造记录（已购买）
export function generateDecorativeModificationRecords(characterId: number = 1): CharacterModification[] {
  const now = new Date().toISOString()
  const records: CharacterModification[] = []
  
  // 随机购买3个装饰改造（测试"已改造"状态显示）
  const purchasedMods = DECORATIVE_MOD_IDS.slice(0, 3)
  
  purchasedMods.forEach(modId => {
    records.push({
      character_id: characterId,
      modification_type: 'decorative',
      modification_name: modId,
      effect_value: 'owned',
      created_at: now
    })
  })
  
  return records
}

// 生成属性改造记录（已叠加多次）
export function generateAttributeModificationRecords(characterId: number = 1): CharacterModification[] {
  const records: CharacterModification[] = []
  
  // 为每个属性改造添加不同叠加次数
  const stacksConfig = [
    { id: 'knowledge_boost', stacks: 3 },  // 知识增幅：3次叠加
    { id: 'sports_boost', stacks: 5 },     // 运动增幅：5次叠加
    { id: 'wealth_boost', stacks: 2 },     // 财富增幅：2次叠加
    { id: 'health_boost', stacks: 7 }      // 健康增幅：7次叠加
  ]
  
  stacksConfig.forEach(config => {
    // 每次叠加需要一条记录，所以生成多条
    for (let i = 0; i < config.stacks; i++) {
      const date = new Date()
      date.setDate(date.getDate() - i * 2)
      records.push({
        character_id: characterId,
        modification_type: 'attribute',
        modification_name: config.id,
        effect_value: String(i + 1),  // 当前叠加次数
        created_at: date.toISOString()
      })
    }
  })
  
  return records
}

// 生成完整的异化工坊测试数据（角色 + 改造记录）
export function generateModificationTestData(characterId: number = 1): {
  character: Character,
  modifications: CharacterModification[]
} {
  const character = generateHighLevelCharacterData()
  character.id = characterId
  
  const modifications = [
    ...generateDecorativeModificationRecords(characterId),
    ...generateAttributeModificationRecords(characterId)
  ]
  
  return { character, modifications }
}

// 测试场景1：新角色无改造记录（用于测试购买流程）
export function generateNewCharacterForWorkshop(): Character {
  const now = new Date().toISOString()
  return {
    id: 1,
    module: 'habit',
    knowledge_level: 5,
    knowledge_exp: 30,
    sports_level: 5,
    sports_exp: 30,
    wealth_level: 5,
    wealth_exp: 30,
    health_level: 5,
    health_exp: 30,
    coins: 500,  // 少量金币，只能购买部分改造
    knowledge_awakened: 0,
    sports_awakened: 0,
    wealth_awakened: 0,
    health_awakened: 0,
    created_at: now,
    updated_at: now
  }
}

// 测试场景2：满级改造角色（用于测试"已满级"状态）
export function generateMaxedModificationCharacter(): Character {
  const now = new Date().toISOString()
  return {
    id: 1,
    module: 'habit',
    knowledge_level: 20,
    knowledge_exp: 0,
    sports_level: 20,
    sports_exp: 0,
    wealth_level: 20,
    wealth_exp: 0,
    health_level: 20,
    health_exp: 0,
    coins: 10000,
    knowledge_awakened: 1,
    sports_awakened: 1,
    wealth_awakened: 1,
    health_awakened: 1,
    created_at: now,
    updated_at: now
  }
}

// 生成满级改造记录（所有属性改造都达到10次叠加）
export function generateMaxedAttributeRecords(characterId: number = 1): CharacterModification[] {
  const now = new Date().toISOString()
  const records: CharacterModification[] = []
  
  // 所有装饰改造都已购买
  DECORATIVE_MOD_IDS.forEach(modId => {
    records.push({
      character_id: characterId,
      modification_type: 'decorative',
      modification_name: modId,
      effect_value: 'owned',
      created_at: now
    })
  })
  
  // 所有属性改造都达到10次叠加（满级）
  ATTRIBUTE_MOD_IDS.forEach(modId => {
    for (let i = 1; i <= 10; i++) {
      records.push({
        character_id: characterId,
        modification_type: 'attribute',
        modification_name: modId,
        effect_value: String(i),
        created_at: now
      })
    }
  })
  
  return records
}

// 导出装饰改造和属性改造列表（供其他模块使用）
export const TEST_DECORATIVE_MODS = DECORATIVE_MOD_IDS
export const TEST_ATTRIBUTE_MODS = ATTRIBUTE_MOD_IDS