/**
 * sql.js 数据库初始化
 * 纯前端 SQLite，无需后端服务器
 */
import initSqlJs, { Database } from 'sql.js'
import { 
  CREATE_RECORDS_TABLE, 
  CREATE_TAGS_TABLE, 
  CREATE_SUMMARIES_TABLE,
  CREATE_SETTINGS_TABLE,
  CREATE_HABITS_TABLE,
  CREATE_HABIT_LOGS_TABLE,
  CREATE_RECORD_TAGS_TABLE,
  CREATE_DELETED_ITEMS_TABLE,
  CREATE_CHARACTER_TABLE,
  CREATE_CHARACTER_ITEMS_TABLE,
  CREATE_CHARACTER_MODIFICATIONS_TABLE,
  CREATE_INDEXES,
  WORK_SYSTEM_TAGS,
  LIFE_SYSTEM_TAGS 
} from './schema'

let db: Database | null = null

export async function initDatabase(): Promise<Database> {
  if (db) return db

  console.log('[DB] 开始初始化数据库...')
  
  const SQL = await initSqlJs({
    locateFile: () => `/sql-wasm.wasm`
  })

  console.log('[DB] sql.js 加载成功')

  const savedData = localStorage.getItem('timekeeper_db')
  if (savedData) {
    try {
      const data = new Uint8Array(JSON.parse(savedData))
      db = new SQL.Database(data)
      console.log('[DB] 从 localStorage 加载已有数据')
      
      const tableInfo = db.exec("PRAGMA table_info(records)")
      if (tableInfo.length > 0) {
      const columns = tableInfo[0].values.map((row: unknown[]) => row[1])
        
        if (columns.includes('platform') || columns.includes('content')) {
          console.log('[DB] 检测到旧表结构，开始迁移...')
          migrateDatabase(db)
          saveDatabase()
        }
        
        // 检查是否缺少 completed 字段
        if (!columns.includes('completed')) {
          console.log('[DB] records 表缺少 completed 字段，添加...')
          db.run('ALTER TABLE records ADD COLUMN completed INTEGER DEFAULT 0 CHECK(completed IN (0, 1))')
          saveDatabase()
        }
      }

      // 检查 tags 表是否存在，不存在则创建并初始化系统标签
      const tagsTableExists = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='tags'")
      if (tagsTableExists.length === 0) {
        console.log('[DB] tags 表不存在，创建并初始化系统标签...')
        createTagsTable(db)
        saveDatabase()
      }
      
      // 检查 summaries 表是否存在，不存在则创建
      const summariesTableExists = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='summaries'")
      if (summariesTableExists.length === 0) {
        console.log('[DB] summaries 表不存在，创建...')
        db.run(CREATE_SUMMARIES_TABLE)
        saveDatabase()
      }

      // 检查 settings 表是否存在，不存在则创建
      const settingsTableExists = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='settings'")
      if (settingsTableExists.length === 0) {
        console.log('[DB] settings 表不存在，创建...')
        db.run(CREATE_SETTINGS_TABLE)
        saveDatabase()
      }

      // 检查 habits 表是否存在，不存在则创建
      const habitsTableExists = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='habits'")
      if (habitsTableExists.length === 0) {
        console.log('[DB] habits 表不存在，创建...')
        db.run(CREATE_HABITS_TABLE)
        saveDatabase()
      } else {
        // 检查 habits 表结构，需要迁移以支持新的 period_type
        const habitsTableInfo = db.exec("PRAGMA table_info(habits)")
        if (habitsTableInfo.length > 0) {
          const habitColumns = habitsTableInfo[0].values.map((row: unknown[]) => row[1] as string)
          
          // 检查是否缺少 holiday_skip 字段或 CHECK 约束不完整
          const needsMigration = !habitColumns.includes('holiday_skip') || !checkHabitsCheckConstraint(db)
          
          if (needsMigration) {
            console.log('[DB] habits 表需要迁移以支持新周期类型...')
            migrateHabitsTable(db)
            saveDatabase()
          }
        }
      }

      // 检查 habit_logs 表是否存在，不存在则创建
      const habitLogsTableExists = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='habit_logs'")
      if (habitLogsTableExists.length === 0) {
        console.log('[DB] habit_logs 表不存在，创建...')
        db.run(CREATE_HABIT_LOGS_TABLE)
        saveDatabase()
      }

      // 检查 records 表是否有记账相关字段，没有则添加
      const recordsTableInfo = db.exec("PRAGMA table_info(records)")
      if (recordsTableInfo.length > 0) {
        const columns = recordsTableInfo[0].values.map((row: unknown[]) => row[1] as string)
        if (!columns.includes('amount')) {
          console.log('[DB] records 表缺少 amount 字段，添加...')
          db.run('ALTER TABLE records ADD COLUMN amount REAL')
          saveDatabase()
        }
        if (!columns.includes('currency')) {
          console.log('[DB] records 表缺少 currency 字段，添加...')
          db.run('ALTER TABLE records ADD COLUMN currency TEXT DEFAULT \'CNY\'')
          saveDatabase()
        }
        if (!columns.includes('expense_type')) {
          console.log('[DB] records 表缺少 expense_type 字段，添加...')
          db.run('ALTER TABLE records ADD COLUMN expense_type TEXT CHECK(expense_type IN (\'income\', \'expense\'))')
          saveDatabase()
        }
        if (!columns.includes('content_html')) {
          console.log('[DB] records 表缺少 content_html 字段，添加...')
          db.run('ALTER TABLE records ADD COLUMN content_html TEXT')
          saveDatabase()
        }
        if (!columns.includes('event_time_end')) {
          console.log('[DB] records 表缺少 event_time_end 字段，添加...')
          db.run('ALTER TABLE records ADD COLUMN event_time_end TEXT')
          saveDatabase()
        }
      }

      // 检查 tags 表是否有 usage_count 字段
      const tagsTableInfo = db.exec("PRAGMA table_info(tags)")
      if (tagsTableInfo.length > 0) {
        const tagColumns = tagsTableInfo[0].values.map((row: unknown[]) => row[1] as string)
        if (!tagColumns.includes('usage_count')) {
          console.log('[DB] tags 表缺少 usage_count 字段，添加...')
          db.run('ALTER TABLE tags ADD COLUMN usage_count INTEGER DEFAULT 0')
          saveDatabase()
        }
      }

      // 检查 record_tags 表是否存在，不存在则创建
      const recordTagsTableExists = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='record_tags'")
      if (recordTagsTableExists.length === 0) {
        console.log('[DB] record_tags 表不存在，创建...')
        db.run(CREATE_RECORD_TAGS_TABLE)
        db.run('CREATE INDEX IF NOT EXISTS idx_record_tags_record_id ON record_tags(record_id)')
        db.run('CREATE INDEX IF NOT EXISTS idx_record_tags_tag_id ON record_tags(tag_id)')
        saveDatabase()
      }

      // 检查 deleted_items 表是否存在，不存在则创建
      const deletedItemsTableExists = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='deleted_items'")
      if (deletedItemsTableExists.length === 0) {
        console.log('[DB] deleted_items 表不存在，创建...')
        db.run(CREATE_DELETED_ITEMS_TABLE)
        db.run('CREATE INDEX IF NOT EXISTS idx_deleted_board ON deleted_items(board)')
        db.run('CREATE INDEX IF NOT EXISTS idx_deleted_type ON deleted_items(type)')
        db.run('CREATE INDEX IF NOT EXISTS idx_deleted_expires ON deleted_items(expires_at)')
        db.run('CREATE INDEX IF NOT EXISTS idx_deleted_deleted_at ON deleted_items(deleted_at)')
        saveDatabase()
      }

      // 检查 character 表是否存在，不存在则创建并初始化
      const characterTableExists = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='character'")
      if (characterTableExists.length === 0) {
        console.log('[DB] character 表不存在，创建并初始化...')
        db.run(CREATE_CHARACTER_TABLE)
        initDefaultCharacter(db)
        saveDatabase()
      }

      // 检查 character_items 表是否存在，不存在则创建
      const characterItemsTableExists = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='character_items'")
      if (characterItemsTableExists.length === 0) {
        console.log('[DB] character_items 表不存在，创建...')
        db.run(CREATE_CHARACTER_ITEMS_TABLE)
        saveDatabase()
      }

      // 检查 character_modifications 表是否存在，不存在则创建
      const characterModsTableExists = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='character_modifications'")
      if (characterModsTableExists.length === 0) {
        console.log('[DB] character_modifications 表不存在，创建...')
        db.run(CREATE_CHARACTER_MODIFICATIONS_TABLE)
        saveDatabase()
      }

      // 检查 character 表是否有觉醒字段
      const characterTableInfo = db.exec("PRAGMA table_info(character)")
      if (characterTableInfo.length > 0) {
        const charColumns = characterTableInfo[0].values.map((row: unknown[]) => row[1] as string)
        const awakenedFields = ['knowledge_awakened', 'sports_awakened', 'wealth_awakened', 'health_awakened']
        awakenedFields.forEach(field => {
          if (!charColumns.includes(field)) {
            console.log(`[DB] character 表缺少 ${field} 字段，添加...`)
            if (db) {
              db.run(`ALTER TABLE character ADD COLUMN ${field} INTEGER DEFAULT 0`)
              saveDatabase()
            }
          }
        })
        
        if (!charColumns.includes('module')) {
          console.log('[DB] character 表缺少 module 字段，添加...')
          db.run(`ALTER TABLE character ADD COLUMN module TEXT DEFAULT 'habit'`)
          saveDatabase()
        }
        
        const modules = ['work', 'life', 'habit', 'overview']
        const now = new Date().toISOString()
        modules.forEach(module => {
          if (!db) return
          const result = db.exec(`SELECT COUNT(*) FROM character WHERE module = '${module}'`)
          if (result[0] && result[0].values[0][0] === 0) {
            console.log(`[DB] 缺少 ${module} 模块的角色记录，创建...`)
            db.run(
              `INSERT INTO character (module, knowledge_level, knowledge_exp, sports_level, sports_exp, wealth_level, wealth_exp, health_level, health_exp, coins, knowledge_awakened, sports_awakened, wealth_awakened, health_awakened, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [module, 1, 0, 1, 0, 1, 0, 1, 0, 200, 0, 0, 0, 0, now, now]
            )
            saveDatabase()
          }
        })
      }
    } catch (e) {
      console.error('[DB] 加载已有数据失败，创建新数据库', e)
      db = new SQL.Database()
      createTables(db)
      saveDatabase()
    }
  } else {
    console.log('[DB] 创建新数据库')
    db = new SQL.Database()
    createTables(db)
    saveDatabase()
  }

  console.log('[DB] 数据库初始化完成')
  return db
}

function createTables(database: Database) {
  console.log('[DB] 创建表...')
  database.run(CREATE_RECORDS_TABLE)
  database.run(CREATE_TAGS_TABLE)
  database.run(CREATE_SUMMARIES_TABLE)
  database.run(CREATE_SETTINGS_TABLE)
  database.run(CREATE_HABITS_TABLE)
  database.run(CREATE_HABIT_LOGS_TABLE)
  database.run(CREATE_RECORD_TAGS_TABLE)
  database.run(CREATE_DELETED_ITEMS_TABLE)
  database.run(CREATE_CHARACTER_TABLE)
  database.run(CREATE_CHARACTER_ITEMS_TABLE)
  database.run(CREATE_INDEXES)
  initSystemTags(database)
  initDefaultCharacter(database)
  console.log('[DB] 表创建完成')
}

function createTagsTable(database: Database) {
  database.run(CREATE_TAGS_TABLE)
  database.run(CREATE_INDEXES)
  initSystemTags(database)
}

function initSystemTags(database: Database) {
  console.log('[DB] 初始化系统预设标签...')
  
  const now = new Date().toISOString()
  
  // 插入工作板块系统标签
  WORK_SYSTEM_TAGS.forEach(tag => {
    try {
      database.run(
        'INSERT INTO tags (name, board, type, created_at) VALUES (?, ?, ?, ?)',
        [tag, 'work', 'system', now]
      )
    } catch (e) {
      // 忽略唯一约束错误（标签已存在）
    }
  })
  
  // 插入生活板块系统标签
  LIFE_SYSTEM_TAGS.forEach(tag => {
    try {
      database.run(
        'INSERT INTO tags (name, board, type, created_at) VALUES (?, ?, ?, ?)',
        [tag, 'life', 'system', now]
      )
    } catch (e) {
      // 忽略唯一约束错误（标签已存在）
    }
  })
  
  console.log('[DB] 系统预设标签初始化完成')
}

// 初始化默认角色数据
function initDefaultCharacter(database: Database) {
  console.log('[DB] 初始化默认角色数据...')
  const now = new Date().toISOString()
  const modules = ['work', 'life', 'habit', 'overview']
  modules.forEach(module => {
    database.run(
      `INSERT INTO character (module, knowledge_level, knowledge_exp, sports_level, sports_exp, wealth_level, wealth_exp, health_level, health_exp, coins, knowledge_awakened, sports_awakened, wealth_awakened, health_awakened, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [module, 1, 0, 1, 0, 1, 0, 1, 0, 200, 0, 0, 0, 0, now, now]
    )
  })
  console.log('[DB] 默认角色数据初始化完成')
}

function migrateDatabase(database: Database) {
  try {
    database.run(`
      CREATE TABLE IF NOT EXISTS records_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        board TEXT NOT NULL CHECK(board IN ('work', 'life')),
        content_raw TEXT NOT NULL,
        category TEXT DEFAULT '其他',
        tags TEXT DEFAULT '[]',
        event_time TEXT,
        status TEXT DEFAULT 'active' CHECK(status IN ('active', 'deleted')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `)

    database.run(`
      INSERT INTO records_new (id, board, content_raw, category, tags, event_time, status, created_at, updated_at)
      SELECT 
        id,
        COALESCE(platform, 'work') as board,
        COALESCE(content, '') as content_raw,
        COALESCE(category, '其他') as category,
        COALESCE(tags, '[]') as tags,
        NULL as event_time,
        'active' as status,
        created_at,
        updated_at
      FROM records
    `)

    database.run('DROP TABLE records')
    database.run('ALTER TABLE records_new RENAME TO records')
    database.run(CREATE_INDEXES)

    console.log('[DB] 数据库迁移完成')
  } catch (e) {
    console.error('[DB] 数据库迁移失败', e)
    try {
      database.run('DROP TABLE IF EXISTS records_new')
    } catch {}
  }
}

// 检查 habits 表的 CHECK 约束是否包含所有需要的 period_type 类型
function checkHabitsCheckConstraint(database: Database): boolean {
  try {
    // 查询 habits 表的创建 SQL
    const result = database.exec("SELECT sql FROM sqlite_master WHERE type='table' AND name='habits'")
    if (!result[0] || !result[0].values[0]) {
      return false
    }
    
    const createSql = String(result[0].values[0][0])
    
    // 检查是否包含所有需要的 period_type 类型
    const requiredTypes = ['daily', 'weekly', 'monthly', 'once', 'workday', 'weekend', 'holiday']
    const missingTypes = requiredTypes.filter(type => !createSql.includes(`'${type}'`))
    
    if (missingTypes.length > 0) {
      console.log('[DB] habits 表 CHECK 约束缺少以下类型:', missingTypes.join(', '))
      return false
    }
    
    return true
  } catch (e) {
    console.error('[DB] 检查 habits 表 CHECK 约束失败:', e)
    return false
  }
}

// 迁移 habits 表以支持新的周期类型
function migrateHabitsTable(database: Database) {
  try {
    // 创建新表（包含新的 CHECK 约束和 holiday_skip 字段）
    database.run(`
      CREATE TABLE IF NOT EXISTS habits_new (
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
    `)

    // 复制旧数据（holiday_skip 默认为 0）
    database.run(`
      INSERT INTO habits_new (id, name, period_type, period_days, reminder_time, holiday_skip, status, created_at, updated_at)
      SELECT 
        id,
        name,
        period_type,
        period_days,
        reminder_time,
        0 as holiday_skip,
        status,
        created_at,
        updated_at
      FROM habits
    `)

    database.run('DROP TABLE habits')
    database.run('ALTER TABLE habits_new RENAME TO habits')

    console.log('[DB] habits 表迁移完成，已支持新周期类型')
  } catch (e) {
    console.error('[DB] habits 表迁移失败', e)
    try {
      database.run('DROP TABLE IF EXISTS habits_new')
    } catch {}
  }
}

export function saveDatabase() {
  if (db) {
    const data = db.export()
    localStorage.setItem('timekeeper_db', JSON.stringify(Array.from(data)))
    console.log('[DB] 数据已保存到 localStorage')
  }
}

export function getDatabase(): Database | null {
  return db
}

export { db }