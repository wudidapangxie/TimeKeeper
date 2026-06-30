/**
 * 测试数据生成脚本
 * 用于生成模拟数据，方便测试各种功能
 * 
 * 使用方法：
 * 1. 确保项目已安装依赖：npm install
 * 2. 运行脚本：node src/test/generate-test-data.js
 * 3. 重启应用，即可看到测试数据
 * 
 * 生成的数据包括：
 * - 工作记录（最近30天）
 * - 生活记录（最近30天）
 * - 记账条目（收入/支出）
 * - 习惯数据
 * - 总结数据（日/周/月）
 */

const fs = require('fs')
const path = require('path')

// 生成随机字符串
function randomString(length = 10) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

// 生成随机整数
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

// 生成随机日期（最近N天）
function randomDate(daysAgo) {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  return date.toISOString()
}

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
  '部署了测试环境'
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
  '陪家人聊天'
]

// 工作标签
const workTags = ['会议', '开发/编码', '文档撰写', '沟通/协作', '调研/学习', '其他']

// 生活标签
const lifeTags = ['餐饮', '交通', '购物', '娱乐', '医疗', '其他']

// 记账分类
const expenseCategories = ['餐饮', '交通', '购物', '娱乐', '医疗']

// 生成工作记录
function generateWorkRecords(count = 30) {
  const records = []
  for (let i = 0; i < count; i++) {
    const daysAgo = randomInt(0, 29)
    const template = workTemplates[randomInt(0, workTemplates.length - 1)]
    const tags = [workTags[randomInt(0, workTags.length - 1)]]
    
    records.push({
      board: 'work',
      content_raw: template,
      category: tags[0],
      tags: JSON.stringify(tags),
      event_time: null,
      status: 'active',
      created_at: randomDate(daysAgo),
      updated_at: randomDate(daysAgo)
    })
  }
  return records
}

// 生成生活记录
function generateLifeRecords(count = 30) {
  const records = []
  for (let i = 0; i < count; i++) {
    const daysAgo = randomInt(0, 29)
    const template = lifeTemplates[randomInt(0, lifeTemplates.length - 1)]
    const tags = [lifeTags[randomInt(0, lifeTags.length - 1)]]
    
    records.push({
      board: 'life',
      content_raw: template,
      category: tags[0],
      tags: JSON.stringify(tags),
      event_time: null,
      status: 'active',
      created_at: randomDate(daysAgo),
      updated_at: randomDate(daysAgo)
    })
  }
  return records
}

// 生成记账记录
function generateExpenseRecords(count = 20) {
  const records = []
  for (let i = 0; i < count; i++) {
    const daysAgo = randomInt(0, 29)
    const isIncome = Math.random() > 0.7 // 30% 收入
    const category = expenseCategories[randomInt(0, expenseCategories.length - 1)]
    const amount = isIncome 
      ? randomInt(1000, 10000) 
      : randomInt(10, 500)
    
    records.push({
      board: 'life',
      content_raw: isIncome ? '工资收入' : `消费：${category}`,
      category: category,
      tags: JSON.stringify([category]),
      amount: amount,
      currency: 'CNY',
      expense_type: isIncome ? 'income' : 'expense',
      event_time: null,
      status: 'active',
      created_at: randomDate(daysAgo),
      updated_at: randomDate(daysAgo)
    })
  }
  return records
}

// 生成习惯数据
function generateHabits() {
  const habits = [
    {
      name: '早起',
      period_type: 'daily',
      period_days: null,
      reminder_time: '07:00',
      holiday_skip: 0,
      status: 'active',
      created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      name: '阅读',
      period_type: 'daily',
      period_days: null,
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
      period_days: null,
      reminder_time: '08:00',
      holiday_skip: 1,
      status: 'active',
      created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date().toISOString()
    }
  ]
  return habits
}

// 生成习惯打卡记录
function generateHabitLogs(habitIds) {
  const logs = []
  const now = new Date()
  
  habitIds.forEach(habitId => {
    // 为每个习惯生成最近14天的打卡记录（随机打卡）
    for (let i = 0; i < 14; i++) {
      const date = new Date(now)
      date.setDate(date.getDate() - i)
      const logDate = date.toISOString().split('T')[0]
      
      // 70% 的概率打卡成功
      if (Math.random() > 0.3) {
        logs.push({
          habit_id: habitId,
          log_date: logDate,
          completed: 1,
          created_at: date.toISOString()
        })
      }
    }
  })
  
  return logs
}

// 生成日总结
function generateDailySummaries(days = 14) {
  const summaries = []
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
      tags: JSON.stringify(['会议', '开发/编码']),
      created_at: date.toISOString()
    })
    
    // 生成生活总结
    summaries.push({
      board: 'life',
      date: dateStr,
      content: `今日生活记录：进行了${randomInt(2, 5)}项活动，状态良好。`,
      record_count: randomInt(2, 5),
      tags: JSON.stringify(['娱乐', '餐饮']),
      created_at: date.toISOString()
    })
  }
  
  return summaries
}

// 生成周总结
function generateWeeklySummaries(weeks = 4) {
  const summaries = []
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
      tags: JSON.stringify(['开发/编码', '会议', '文档撰写']),
      created_at: monday.toISOString()
    })
    
    // 生活周总结
    summaries.push({
      board: 'life',
      date: weekStart,
      content: `第${w + 1}周生活总结：本周生活充实，进行了${randomInt(8, 15)}项活动，保持良好作息。`,
      record_count: randomInt(8, 15),
      tags: JSON.stringify(['娱乐', '餐饮', '健身']),
      created_at: monday.toISOString()
    })
  }
  
  return summaries
}

// 生成月总结
function generateMonthlySummaries(months = 3) {
  const summaries = []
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
      tags: JSON.stringify(['开发/编码', '会议', '文档撰写', '沟通/协作']),
      created_at: date.toISOString()
    })
    
    // 生活月总结
    summaries.push({
      board: 'life',
      date: monthStart,
      content: `${date.getFullYear()}年${date.getMonth() + 1}月生活总结：本月生活丰富多彩，共记录${randomInt(30, 50)}条生活记录。消费支出控制在预算范围内。`,
      record_count: randomInt(30, 50),
      tags: JSON.stringify(['餐饮', '娱乐', '购物', '健身']),
      created_at: date.toISOString()
    })
  }
  
  return summaries
}

// 生成SQL插入语句
function generateSQL() {
  let sql = '-- 测试数据生成脚本\n-- 运行前请确保数据库已初始化\n\n'
  
  // 清空现有数据（可选）
  sql += `
-- 清空现有数据（可选，取消注释以使用）
-- DELETE FROM records WHERE status = 'active';
-- DELETE FROM summaries;
-- DELETE FROM habits WHERE status = 'active';
-- DELETE FROM habit_logs;
\n`
  
  // 插入工作记录
  const workRecords = generateWorkRecords(30)
  sql += '-- 插入工作记录\n'
  workRecords.forEach(record => {
    sql += `INSERT INTO records (board, content_raw, category, tags, event_time, status, created_at, updated_at) 
VALUES ('${record.board}', '${record.content_raw}', '${record.category}', '${record.tags}', ${record.event_time ? `'${record.event_time}'` : 'NULL'}, '${record.status}', '${record.created_at}', '${record.updated_at}');\n`
  })
  
  // 插入生活记录
  const lifeRecords = generateLifeRecords(30)
  sql += '\n-- 插入生活记录\n'
  lifeRecords.forEach(record => {
    sql += `INSERT INTO records (board, content_raw, category, tags, event_time, status, created_at, updated_at) 
VALUES ('${record.board}', '${record.content_raw}', '${record.category}', '${record.tags}', ${record.event_time ? `'${record.event_time}'` : 'NULL'}, '${record.status}', '${record.created_at}', '${record.updated_at}');\n`
  })
  
  // 插入记账记录
  const expenseRecords = generateExpenseRecords(20)
  sql += '\n-- 插入记账记录\n'
  expenseRecords.forEach(record => {
    sql += `INSERT INTO records (board, content_raw, category, tags, amount, currency, expense_type, event_time, status, created_at, updated_at) 
VALUES ('${record.board}', '${record.content_raw}', '${record.category}', '${record.tags}', ${record.amount}, '${record.currency}', '${record.expense_type}', ${record.event_time ? `'${record.event_time}'` : 'NULL'}, '${record.status}', '${record.created_at}', '${record.updated_at}');\n`
  })
  
  // 插入习惯
  const habits = generateHabits()
  sql += '\n-- 插入习惯\n'
  habits.forEach(habit => {
    sql += `INSERT INTO habits (name, period_type, period_days, reminder_time, holiday_skip, status, created_at, updated_at) 
VALUES ('${habit.name}', '${habit.period_type}', ${habit.period_days ? `'${habit.period_days}'` : 'NULL'}, ${habit.reminder_time ? `'${habit.reminder_time}'` : 'NULL'}, ${habit.holiday_skip}, '${habit.status}', '${habit.created_at}', '${habit.updated_at}');\n`
  })
  
  // 插入习惯打卡记录
  sql += '\n-- 插入习惯打卡记录（需先插入习惯获取ID）\n'
  sql += '-- 以下语句需要手动替换 habit_id 为实际插入的习惯ID\n'
  sql += '-- INSERT INTO habit_logs (habit_id, log_date, completed, created_at) VALUES (1, \'2024-01-01\', 1, \'2024-01-01T08:00:00Z\');\n'
  
  // 插入日总结
  const dailySummaries = generateDailySummaries(14)
  sql += '\n-- 插入日总结\n'
  dailySummaries.forEach(summary => {
    sql += `INSERT INTO summaries (board, date, content, record_count, tags, created_at) 
VALUES ('${summary.board}', '${summary.date}', '${summary.content}', ${summary.record_count}, '${summary.tags}', '${summary.created_at}');\n`
  })
  
  // 插入周总结
  const weeklySummaries = generateWeeklySummaries(4)
  sql += '\n-- 插入周总结\n'
  weeklySummaries.forEach(summary => {
    sql += `INSERT INTO summaries (board, date, content, record_count, tags, created_at) 
VALUES ('${summary.board}', '${summary.date}', '${summary.content}', ${summary.record_count}, '${summary.tags}', '${summary.created_at}');\n`
  })
  
  // 插入月总结
  const monthlySummaries = generateMonthlySummaries(3)
  sql += '\n-- 插入月总结\n'
  monthlySummaries.forEach(summary => {
    sql += `INSERT INTO summaries (board, date, content, record_count, tags, created_at) 
VALUES ('${summary.board}', '${summary.date}', '${summary.content}', ${summary.record_count}, '${summary.tags}', '${summary.created_at}');\n`
  })
  
  return sql
}

// 生成JSON数据（用于IndexedDB导入）
function generateJSON() {
  const data = {
    workRecords: generateWorkRecords(30),
    lifeRecords: generateLifeRecords(30),
    expenseRecords: generateExpenseRecords(20),
    habits: generateHabits(),
    dailySummaries: generateDailySummaries(14),
    weeklySummaries: generateWeeklySummaries(4),
    monthlySummaries: generateMonthlySummaries(3)
  }
  return JSON.stringify(data, null, 2)
}

// 主函数
function main() {
  const args = process.argv.slice(2)
  const outputFormat = args[0] || 'json'
  
  if (outputFormat === 'sql') {
    const sql = generateSQL()
    fs.writeFileSync(path.join(__dirname, 'test-data.sql'), sql)
    console.log('✅ SQL测试数据已生成：src/test/test-data.sql')
  } else {
    const json = generateJSON()
    fs.writeFileSync(path.join(__dirname, 'test-data.json'), json)
    console.log('✅ JSON测试数据已生成：src/test/test-data.json')
  }
}

// 确保目录存在
const testDir = path.join(__dirname)
if (!fs.existsSync(testDir)) {
  fs.mkdirSync(testDir, { recursive: true })
}

main()