/**
 * 数据库 Schema 定义
 * 建表语句和类型定义
 */

export interface Record {
  id?: number
  board: 'work' | 'life'
  content_raw: string
  content_html?: string  // 渲染后的 HTML 缓存（富文本编辑器）
  category: string
  tags: string[]
  event_time: string | null  // 事件时间（从内容解析）
  event_time_end?: string | null  // 事件结束时间（如 14:00-15:30 的 15:30）
  status: 'active' | 'deleted'
  completed: number  // 完成状态（0=未完成，1=已完成）
  // 记账相关字段
  amount?: number | null     // 金额
  currency?: string          // 币种（CNY/USD/EUR/JPY）
  expense_type?: 'income' | 'expense' | null  // 收入/支出类型
  created_at: string
  updated_at: string
}

export interface Tag {
  id?: number
  name: string
  board: 'work' | 'life' | null  // null 表示通用标签
  type: 'system' | 'custom'
  usage_count?: number  // 标签使用次数（用于排序推荐）
  created_at: string
}

export interface Summary {
  id?: number
  board: 'work' | 'life'
  date: string  // YYYY-MM-DD 格式
  content: string
  record_count: number
  tags: string[]
  created_at: string
}

export interface Setting {
  id?: number
  key: string
  value: string
  created_at: string
  updated_at: string
}

// 习惯定义
export type HabitPeriodType = 'daily' | 'weekly' | 'monthly' | 'once' | 'workday' | 'weekend' | 'holiday'

export interface Habit {
  id?: number
  name: string
  period_type: HabitPeriodType  // 周期类型
  period_days?: string  // 周几（如 "1,3,5" 表示周一三五）或月几号（如 "15"）
  reminder_time?: string  // 提醒时间（HH:MM）
  holiday_skip?: number  // 是否跳过节假日（0=不跳过，1=跳过）
  status: 'active' | 'completed' | 'deleted'  // 状态
  created_at: string
  updated_at: string
}

// 习惯打卡记录
export interface HabitLog {
  id?: number
  habit_id: number
  log_date: string  // YYYY-MM-DD
  completed: boolean
  created_at: string
}

// 已删除项目（回收站）
export interface DeletedItem {
  id?: number
  board: 'work' | 'life'  // 所属板块
  type: 'record' | 'habit' | 'expense'  // 内容类型
  original_id: number  // 原始记录的 ID
  content: string  // 删除前的内容（JSON 格式）
  deleted_at: string  // 删除时间
  expires_at: string  // 过期时间（删除后 30 天）
}

// 工作板块系统预设标签
export const WORK_SYSTEM_TAGS = [
  '会议',
  '开发/编码',
  '文档撰写',
  '沟通/协作',
  '调研/学习',
  '其他'
] as const

// 生活板块系统预设标签
export const LIFE_SYSTEM_TAGS = [
  '餐饮',
  '交通',
  '购物',
  '娱乐',
  '医疗',
  '其他'
] as const

// 记账分类标签（生活板块）
export const EXPENSE_SYSTEM_TAGS = [
  '餐饮',
  '交通',
  '购物',
  '娱乐',
  '医疗',
  '其他'
] as const

export type WorkCategory = typeof WORK_SYSTEM_TAGS[number]
export type LifeCategory = typeof LIFE_SYSTEM_TAGS[number]

// 创建记录表（包含记账字段和完成状态）
export const CREATE_RECORDS_TABLE = `
CREATE TABLE IF NOT EXISTS records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  board TEXT NOT NULL CHECK(board IN ('work', 'life')),
  content_raw TEXT NOT NULL,
  content_html TEXT,
  category TEXT DEFAULT '其他',
  tags TEXT DEFAULT '[]',
  event_time TEXT,
  event_time_end TEXT,
  status TEXT DEFAULT 'active' CHECK(status IN ('active', 'deleted')),
  completed INTEGER DEFAULT 0 CHECK(completed IN (0, 1)),
  amount REAL,
  currency TEXT DEFAULT 'CNY',
  expense_type TEXT CHECK(expense_type IN ('income', 'expense')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
)
`

// 创建标签表
export const CREATE_TAGS_TABLE = `
CREATE TABLE IF NOT EXISTS tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  board TEXT CHECK(board IN ('work', 'life')),
  type TEXT DEFAULT 'custom' CHECK(type IN ('system', 'custom')),
  usage_count INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  UNIQUE(name, board)
)
`

// 创建总结表
export const CREATE_SUMMARIES_TABLE = `
CREATE TABLE IF NOT EXISTS summaries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  board TEXT NOT NULL CHECK(board IN ('work', 'life')),
  date TEXT NOT NULL,
  content TEXT NOT NULL,
  record_count INTEGER DEFAULT 0,
  tags TEXT DEFAULT '[]',
  created_at TEXT NOT NULL,
  UNIQUE(board, date)
)
`

// 创建设置表
export const CREATE_SETTINGS_TABLE = `
CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
)
`

// 创建习惯表
export const CREATE_HABITS_TABLE = `
CREATE TABLE IF NOT EXISTS habits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  period_type TEXT NOT NULL CHECK(period_type IN ('daily', 'weekly', 'monthly', 'once', 'workday', 'weekend', 'holiday')),
  period_days TEXT,
  reminder_time TEXT,
  holiday_skip INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active' CHECK(status IN ('active', 'completed', 'deleted')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
)
`

// 创建习惯打卡记录表
export const CREATE_HABIT_LOGS_TABLE = `
CREATE TABLE IF NOT EXISTS habit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  habit_id INTEGER NOT NULL,
  log_date TEXT NOT NULL,
  completed INTEGER DEFAULT 1,
  created_at TEXT NOT NULL,
  UNIQUE(habit_id, log_date),
  FOREIGN KEY (habit_id) REFERENCES habits(id)
)
`

// 创建记录与标签关联表
export const CREATE_RECORD_TAGS_TABLE = `
CREATE TABLE IF NOT EXISTS record_tags (
  record_id INTEGER NOT NULL,
  tag_id INTEGER NOT NULL,
  PRIMARY KEY (record_id, tag_id),
  FOREIGN KEY (record_id) REFERENCES records(id),
  FOREIGN KEY (tag_id) REFERENCES tags(id)
)
`

// 创建已删除项目表（回收站）
export const CREATE_DELETED_ITEMS_TABLE = `
CREATE TABLE IF NOT EXISTS deleted_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  board TEXT NOT NULL CHECK(board IN ('work', 'life')),
  type TEXT NOT NULL CHECK(type IN ('record', 'habit', 'expense')),
  original_id INTEGER,
  content TEXT NOT NULL,
  deleted_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
)
`

// 创建索引
export const CREATE_INDEXES = `
CREATE INDEX IF NOT EXISTS idx_records_created_at ON records(created_at);
CREATE INDEX IF NOT EXISTS idx_records_board ON records(board);
CREATE INDEX IF NOT EXISTS idx_records_status ON records(status);
CREATE INDEX IF NOT EXISTS idx_records_expense_type ON records(expense_type);
CREATE INDEX IF NOT EXISTS idx_tags_board ON tags(board);
CREATE INDEX IF NOT EXISTS idx_tags_name ON tags(name);
CREATE INDEX IF NOT EXISTS idx_tags_usage_count ON tags(usage_count);
CREATE INDEX IF NOT EXISTS idx_settings_key ON settings(key);
CREATE INDEX IF NOT EXISTS idx_habits_status ON habits(status);
CREATE INDEX IF NOT EXISTS idx_habit_logs_habit_id ON habit_logs(habit_id);
CREATE INDEX IF NOT EXISTS idx_habit_logs_log_date ON habit_logs(log_date);
CREATE INDEX IF NOT EXISTS idx_record_tags_record_id ON record_tags(record_id);
CREATE INDEX IF NOT EXISTS idx_record_tags_tag_id ON record_tags(tag_id);
CREATE INDEX IF NOT EXISTS idx_deleted_board ON deleted_items(board);
CREATE INDEX IF NOT EXISTS idx_deleted_type ON deleted_items(type);
CREATE INDEX IF NOT EXISTS idx_deleted_expires ON deleted_items(expires_at);
CREATE INDEX IF NOT EXISTS idx_deleted_deleted_at ON deleted_items(deleted_at);
`

// 角色属性定义
export interface Character {
  id?: number
  module: 'work' | 'life' | 'habit' | 'overview'
  knowledge_level: number  // 学识等级
  knowledge_exp: number    // 学识经验
  sports_level: number     // 运动等级
  sports_exp: number       // 运动经验
  wealth_level: number     // 财富等级
  wealth_exp: number       // 财富经验
  health_level: number    // 健康等级
  health_exp: number       // 健康经验
  coins: number            // 金币
  // 觉醒字段（0=未觉醒，1=已觉醒）
  knowledge_awakened: number
  sports_awakened: number
  wealth_awakened: number
  health_awakened: number
  created_at: string
  updated_at: string
}

// 角色物品定义
export interface CharacterItem {
  id?: number
  item_id: string          // 物品唯一标识
  item_name: string        // 物品名称
  item_type: string        // 物品类型（head/body/leg/arm/accessory）
  equipped: number         // 是否装备（0=未装备，1=已装备）
  effect_knowledge: number // 对学识的经验加成
  effect_sports: number    // 对运动的经验加成
  effect_wealth: number   // 对财富的经验加成
  effect_health: number    // 对健康的经验加成
  purchased_at: string
}

// 创建角色表
export const CREATE_CHARACTER_TABLE = `
CREATE TABLE IF NOT EXISTS character (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  module TEXT NOT NULL CHECK(module IN ('work', 'life', 'habit', 'overview')),
  knowledge_level INTEGER DEFAULT 1,
  knowledge_exp INTEGER DEFAULT 0,
  sports_level INTEGER DEFAULT 1,
  sports_exp INTEGER DEFAULT 0,
  wealth_level INTEGER DEFAULT 1,
  wealth_exp INTEGER DEFAULT 0,
  health_level INTEGER DEFAULT 1,
  health_exp INTEGER DEFAULT 0,
  coins INTEGER DEFAULT 0,
  knowledge_awakened INTEGER DEFAULT 0,
  sports_awakened INTEGER DEFAULT 0,
  wealth_awakened INTEGER DEFAULT 0,
  health_awakened INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
)
`

// 创建角色物品表
export const CREATE_CHARACTER_ITEMS_TABLE = `
CREATE TABLE IF NOT EXISTS character_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id TEXT NOT NULL,
  item_name TEXT NOT NULL,
  item_type TEXT NOT NULL,
  equipped INTEGER DEFAULT 0,
  effect_knowledge INTEGER DEFAULT 0,
  effect_sports INTEGER DEFAULT 0,
  effect_wealth INTEGER DEFAULT 0,
  effect_health INTEGER DEFAULT 0,
  purchased_at TEXT
)
`

// 角色改造记录接口
export interface CharacterModification {
  id?: number
  character_id: number
  modification_type: 'decorative' | 'attribute'
  modification_name: string
  effect_value: string  // 存储为JSON字符串，如叠加次数
  created_at: string
}

// 创建角色改造表
export const CREATE_CHARACTER_MODIFICATIONS_TABLE = `
CREATE TABLE IF NOT EXISTS character_modifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL,
  modification_type TEXT NOT NULL CHECK(modification_type IN ('decorative', 'attribute')),
  modification_name TEXT NOT NULL,
  effect_value TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (character_id) REFERENCES character(id)
)
`