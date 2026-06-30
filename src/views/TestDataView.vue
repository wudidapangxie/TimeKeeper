<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { db } from '@/db/index'
import { 
  generateWorkRecords, 
  generateLifeRecords, 
  generateExpenseRecords, 
  generateHabits, 
  generateHabitLogs, 
  generateDailySummaries, 
  generateWeeklySummaries, 
  generateMonthlySummaries
} from '@/db/test-data'

const router = useRouter()
const loading = ref(false)
const message = ref('')
const testResult = ref('')
const testResultTimer = ref<number | null>(null)

const stats = ref({
  workRecords: 0,
  lifeRecords: 0,
  expenseRecords: 0,
  habits: 0,
  habitLogs: 0,
  dailySummaries: 0,
  weeklySummaries: 0,
  monthlySummaries: 0
})

const characterStats = ref({
  coins: 0,
  knowledgeLevel: 0,
  sportsLevel: 0,
  wealthLevel: 0,
  healthLevel: 0,
  exists: false
})

// 检查数据库是否可用
function checkDb(): boolean {
  if (!db) {
    message.value = '❌ 数据库未初始化'
    return false
  }
  return true
}

// 加载当前数据统计
function loadStats() {
  if (!checkDb()) return
  
  try {
    const workResult = db!.exec("SELECT COUNT(*) FROM records WHERE board = 'work' AND status = 'active'")
    stats.value.workRecords = (workResult[0]?.values[0][0] as number) || 0
    
    const lifeResult = db!.exec("SELECT COUNT(*) FROM records WHERE board = 'life' AND status = 'active' AND expense_type IS NULL")
    stats.value.lifeRecords = (lifeResult[0]?.values[0][0] as number) || 0
    
    const expenseResult = db!.exec("SELECT COUNT(*) FROM records WHERE expense_type IS NOT NULL")
    stats.value.expenseRecords = (expenseResult[0]?.values[0][0] as number) || 0
    
    const habitResult = db!.exec("SELECT COUNT(*) FROM habits WHERE status = 'active'")
    stats.value.habits = (habitResult[0]?.values[0][0] as number) || 0
    
    const habitLogResult = db!.exec("SELECT COUNT(*) FROM habit_logs")
    stats.value.habitLogs = (habitLogResult[0]?.values[0][0] as number) || 0
    
    const dailyResult = db!.exec("SELECT COUNT(*) FROM summaries WHERE strftime('%Y-%m-%d', date) = date")
    stats.value.dailySummaries = (dailyResult[0]?.values[0][0] as number) || 0
    
    const weeklyResult = db!.exec("SELECT COUNT(*) FROM summaries WHERE strftime('%w', date) = '1'")
    stats.value.weeklySummaries = (weeklyResult[0]?.values[0][0] as number) || 0
    
    const monthlyResult = db!.exec("SELECT COUNT(*) FROM summaries WHERE strftime('%d', date) = '01'")
    stats.value.monthlySummaries = (monthlyResult[0]?.values[0][0] as number) || 0
  } catch (error) {
    console.error('加载统计失败:', error)
  }
  
  loadCharacterStats()
}

// 加载角色数据统计
function loadCharacterStats() {
  if (!checkDb()) return
  
  try {
    const charResult = db!.exec("SELECT * FROM character LIMIT 1")
    if (charResult[0]?.values[0]) {
      const columns = charResult[0].columns as string[]
      const row = charResult[0].values[0] as unknown[]
      const char: any = {}
      columns.forEach((col: string, i: number) => { char[col] = row[i] })
      
      characterStats.value.coins = char.coins || 0
      characterStats.value.knowledgeLevel = char.knowledge_level || 1
      characterStats.value.sportsLevel = char.sports_level || 1
      characterStats.value.wealthLevel = char.wealth_level || 1
      characterStats.value.healthLevel = char.health_level || 1
      characterStats.value.exists = true
    } else {
      characterStats.value.exists = false
      characterStats.value.coins = 0
      characterStats.value.knowledgeLevel = 0
      characterStats.value.sportsLevel = 0
      characterStats.value.wealthLevel = 0
      characterStats.value.healthLevel = 0
    }
  } catch (error) {
    console.error('加载角色统计失败:', error)
  }
}

// 插入工作记录
async function insertWorkRecords() {
  if (!checkDb()) return
  
  loading.value = true
  message.value = ''
  try {
    const records = generateWorkRecords()
    for (const record of records) {
      db!.run(
        `INSERT INTO records (board, content_raw, category, tags, amount, currency, expense_type, event_time, status, completed, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.board,
          record.content_raw,
          record.category,
          JSON.stringify(record.tags),
          record.amount ?? null,
          record.currency ?? null,
          record.expense_type ?? null,
          record.event_time,
          record.status,
          record.completed ?? 0,
          record.created_at,
          record.updated_at
        ]
      )
    }
    message.value = '✅ 成功插入30条工作记录'
    loadStats()
  } catch (error) {
    message.value = `❌ 插入失败: ${error}`
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 插入生活记录
async function insertLifeRecords() {
  if (!checkDb()) return
  
  loading.value = true
  message.value = ''
  try {
    const records = generateLifeRecords()
    for (const record of records) {
      db!.run(
        `INSERT INTO records (board, content_raw, category, tags, amount, currency, expense_type, event_time, status, completed, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.board,
          record.content_raw,
          record.category,
          JSON.stringify(record.tags),
          record.amount ?? null,
          record.currency ?? null,
          record.expense_type ?? null,
          record.event_time,
          record.status,
          record.completed ?? 0,
          record.created_at,
          record.updated_at
        ]
      )
    }
    message.value = '✅ 成功插入30条生活记录'
    loadStats()
  } catch (error) {
    message.value = `❌ 插入失败: ${error}`
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 插入记账记录
async function insertExpenseRecords() {
  if (!checkDb()) return
  
  loading.value = true
  message.value = ''
  try {
    const records = generateExpenseRecords()
    for (const record of records) {
      db!.run(
        `INSERT INTO records (board, content_raw, category, tags, amount, currency, expense_type, event_time, status, completed, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.board,
          record.content_raw,
          record.category,
          JSON.stringify(record.tags),
          record.amount ?? null,
          record.currency ?? null,
          record.expense_type ?? null,
          record.event_time,
          record.status,
          record.completed ?? 1,
          record.created_at,
          record.updated_at
        ]
      )
    }
    message.value = '✅ 成功插入20条记账记录'
    loadStats()
  } catch (error) {
    message.value = `❌ 插入失败: ${error}`
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 插入习惯
async function insertHabits() {
  if (!checkDb()) return
  
  loading.value = true
  message.value = ''
  try {
    const habits = generateHabits()
    for (const habit of habits) {
      db!.run(
        `INSERT INTO habits (name, period_type, period_days, reminder_time, holiday_skip, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          habit.name,
          habit.period_type,
          habit.period_days ?? null,
          habit.reminder_time ?? null,
          habit.holiday_skip ?? 0,
          habit.status,
          habit.created_at,
          habit.updated_at
        ]
      )
    }
    
    // 获取插入的习惯ID并添加打卡记录
    const result = db!.exec("SELECT id FROM habits WHERE status = 'active'")
    if (result[0]?.values) {
      for (const row of result[0].values) {
        const habitId = row[0] as number
        const logs = generateHabitLogs(habitId)
        for (const log of logs) {
          db!.run(
            `INSERT OR REPLACE INTO habit_logs (habit_id, log_date, completed, created_at)
            VALUES (?, ?, ?, ?)`,
            [
              log.habit_id,
              log.log_date,
              log.completed ? 1 : 0,
              log.created_at
            ]
          )
        }
      }
    }
    
    message.value = '✅ 成功插入5个习惯及打卡记录'
    loadStats()
  } catch (error) {
    message.value = `❌ 插入失败: ${error}`
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 插入日总结
async function insertDailySummaries() {
  if (!checkDb()) return
  
  loading.value = true
  message.value = ''
  try {
    const summaries = generateDailySummaries(14)
    for (const summary of summaries) {
      db!.run(
        `INSERT OR REPLACE INTO summaries (board, date, content, record_count, tags, created_at)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [
          summary.board,
          summary.date,
          summary.content,
          summary.record_count,
          JSON.stringify(summary.tags),
          summary.created_at
        ]
      )
    }
    message.value = '✅ 成功插入14天日总结'
    loadStats()
  } catch (error) {
    message.value = `❌ 插入失败: ${error}`
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 插入周总结
async function insertWeeklySummaries() {
  if (!checkDb()) return
  
  loading.value = true
  message.value = ''
  try {
    const summaries = generateWeeklySummaries(4)
    for (const summary of summaries) {
      db!.run(
        `INSERT OR REPLACE INTO summaries (board, date, content, record_count, tags, created_at)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [
          summary.board,
          summary.date,
          summary.content,
          summary.record_count,
          JSON.stringify(summary.tags),
          summary.created_at
        ]
      )
    }
    message.value = '✅ 成功插入4周周总结'
    loadStats()
  } catch (error) {
    message.value = `❌ 插入失败: ${error}`
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 插入月总结
async function insertMonthlySummaries() {
  if (!checkDb()) return
  
  loading.value = true
  message.value = ''
  try {
    const summaries = generateMonthlySummaries(3)
    for (const summary of summaries) {
      db!.run(
        `INSERT OR REPLACE INTO summaries (board, date, content, record_count, tags, created_at)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [
          summary.board,
          summary.date,
          summary.content,
          summary.record_count,
          JSON.stringify(summary.tags),
          summary.created_at
        ]
      )
    }
    message.value = '✅ 成功插入3个月月总结'
    loadStats()
  } catch (error) {
    message.value = `❌ 插入失败: ${error}`
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 一键插入所有数据
async function insertAllData() {
  if (!checkDb()) return
  
  loading.value = true
  message.value = ''
  try {
    await insertWorkRecords()
    await insertLifeRecords()
    await insertExpenseRecords()
    await insertHabits()
    await insertDailySummaries()
    await insertWeeklySummaries()
    await insertMonthlySummaries()
    message.value = '🎉 所有测试数据插入完成！'
  } catch (error) {
    message.value = `❌ 插入失败: ${error}`
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 清空所有数据
async function clearAllData() {
  if (!checkDb()) return
  
  if (!confirm('确定要清空所有数据吗？此操作不可恢复！')) return
  
  loading.value = true
  message.value = ''
  try {
    db!.run("DELETE FROM records")
    db!.run("DELETE FROM habits")
    db!.run("DELETE FROM habit_logs")
    db!.run("DELETE FROM summaries")
    db!.run("DELETE FROM deleted_items")
    db!.run("DELETE FROM tags")
    db!.run("DELETE FROM sqlite_sequence WHERE name IN ('records', 'habits', 'habit_logs', 'summaries', 'deleted_items', 'tags')")
    
    message.value = '✅ 所有数据已清空'
    loadStats()
  } catch (error) {
    message.value = `❌ 清空失败: ${error}`
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 返回首页
function goBack() {
  router.push('/')
}

// 角色测试函数
function executeTest(fn: () => void, resultText: string) {
  try {
    fn()
    showTestResult(resultText)
  } catch (e) {
    showTestResult(`执行失败: ${e}`)
  }
}

function showTestResult(text: string) {
  testResult.value = text
  if (testResultTimer.value) {
    clearTimeout(testResultTimer.value)
  }
  testResultTimer.value = window.setTimeout(() => {
    testResult.value = ''
  }, 2000)
}

function setLevel(module: 'work' | 'life' | 'habit', level: number) {
  executeTest(
    () => (window as any).setLevel?.(module, level),
    `${module === 'work' ? '工作' : module === 'life' ? '生活' : '习惯'}异化体已设为 Lv.${level}`
  )
}

function addGold(module: 'work' | 'life' | 'habit', amount: number) {
  executeTest(
    () => (window as any).addGold?.(module, amount),
    `${module === 'work' ? '工作' : module === 'life' ? '生活' : '习惯'}异化体 +${amount}金币`
  )
}

function resetModule(module: 'work' | 'life' | 'habit') {
  executeTest(
    () => (window as any).resetToLevel1?.(module),
    `${module === 'work' ? '工作' : module === 'life' ? '生活' : '习惯'}异化体已重置`
  )
}

function setAllMax() {
  executeTest(
    () => (window as any).setAllLevels?.(20),
    '全部角色已设为 Lv.20'
  )
}

function resetAll() {
  executeTest(() => {
    (window as any).resetToLevel1?.('work')
    (window as any).resetToLevel1?.('life')
    (window as any).resetToLevel1?.('habit')
  }, '全部角色已重置')
}

function showStatus() {
  executeTest(
    () => (window as any).showAllStatus?.(),
    '状态已在控制台显示'
  )
}

// 初始化加载统计
loadStats()
</script>

<template>
  <div class="test-data-page">
    <!-- 头部 -->
    <header class="page-header">
      <button class="back-btn" @click="goBack">← 返回</button>
      <h1>🧪 测试数据管理</h1>
      <div class="header-spacer"></div>
    </header>

    <!-- 主内容区 -->
    <main class="main-content">
      <!-- 数据统计卡片 -->
      <section class="stats-section">
        <h2>📊 当前数据统计</h2>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-value">{{ stats.workRecords }}</div>
            <div class="stat-label">工作记录</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ stats.lifeRecords }}</div>
            <div class="stat-label">生活记录</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ stats.expenseRecords }}</div>
            <div class="stat-label">记账记录</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ stats.habits }}</div>
            <div class="stat-label">习惯</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ stats.habitLogs }}</div>
            <div class="stat-label">习惯打卡</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ stats.dailySummaries }}</div>
            <div class="stat-label">日总结</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ stats.weeklySummaries }}</div>
            <div class="stat-label">周总结</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ stats.monthlySummaries }}</div>
            <div class="stat-label">月总结</div>
          </div>
        </div>
      </section>

      <!-- 角色数据统计卡片 -->
      <section class="stats-section character-stats">
        <h2>🎮 角色数据统计</h2>
        <div v-if="characterStats.exists" class="character-stats-grid">
          <div class="character-stat-card coins">
            <div class="stat-icon">💰</div>
            <div class="stat-value">{{ characterStats.coins }}</div>
            <div class="stat-label">金币</div>
          </div>
          <div class="character-stat-card knowledge">
            <div class="stat-icon">📚</div>
            <div class="stat-value">Lv.{{ characterStats.knowledgeLevel }}</div>
            <div class="stat-label">知识</div>
          </div>
          <div class="character-stat-card sports">
            <div class="stat-icon">💪</div>
            <div class="stat-value">Lv.{{ characterStats.sportsLevel }}</div>
            <div class="stat-label">运动</div>
          </div>
          <div class="character-stat-card wealth">
            <div class="stat-icon">💎</div>
            <div class="stat-value">Lv.{{ characterStats.wealthLevel }}</div>
            <div class="stat-label">财富</div>
          </div>
          <div class="character-stat-card health">
            <div class="stat-icon">❤️</div>
            <div class="stat-value">Lv.{{ characterStats.healthLevel }}</div>
            <div class="stat-label">健康</div>
          </div>
        </div>
        <div v-else class="no-character">
          <span class="no-character-icon">👤</span>
          <span class="no-character-text">角色数据未初始化，请点击下方按钮创建角色</span>
        </div>
      </section>

      <!-- 消息提示 -->
      <div v-if="message" :class="['message', message.includes('✅') || message.includes('🎉') ? 'success' : 'error']">
        {{ message }}
      </div>

      <!-- 操作按钮区 -->
      <section class="actions-section">
        <h2>🎯 数据注入</h2>
        
        <!-- 分类按钮 -->
        <div class="action-grid">
          <button class="action-btn work-btn" @click="insertWorkRecords" :disabled="loading">
            <span class="btn-icon">📋</span>
            <span class="btn-text">工作记录 (30条)</span>
          </button>
          
          <button class="action-btn life-btn" @click="insertLifeRecords" :disabled="loading">
            <span class="btn-icon">🏠</span>
            <span class="btn-text">生活记录 (30条)</span>
          </button>
          
          <button class="action-btn expense-btn" @click="insertExpenseRecords" :disabled="loading">
            <span class="btn-icon">💰</span>
            <span class="btn-text">记账记录 (20条)</span>
          </button>
          
          <button class="action-btn habit-btn" @click="insertHabits" :disabled="loading">
            <span class="btn-icon">✨</span>
            <span class="btn-text">习惯及打卡 (5个)</span>
          </button>
          
          <button class="action-btn summary-btn" @click="insertDailySummaries" :disabled="loading">
            <span class="btn-icon">📅</span>
            <span class="btn-text">日总结 (14天)</span>
          </button>
          
          <button class="action-btn summary-btn" @click="insertWeeklySummaries" :disabled="loading">
            <span class="btn-icon">📆</span>
            <span class="btn-text">周总结 (4周)</span>
          </button>
          
          <button class="action-btn summary-btn" @click="insertMonthlySummaries" :disabled="loading">
            <span class="btn-icon">📈</span>
            <span class="btn-text">月总结 (3月)</span>
          </button>
        </div>

        <!-- 一键操作 -->
        <div class="quick-actions">
          <button class="quick-btn primary" @click="insertAllData" :disabled="loading">
            ⚡ 一键插入所有数据
          </button>
          
          <button class="quick-btn danger" @click="clearAllData" :disabled="loading">
            🗑️ 清空所有数据
          </button>
        </div>
      </section>

      <!-- 角色测试区域 -->
      <section class="character-test-section">
        <h2>🎮 角色测试</h2>
        
        <!-- 测试结果提示 -->
        <div v-if="testResult" class="test-result">{{ testResult }}</div>
        
        <!-- 工作模块 -->
        <div class="test-section">
          <div class="test-section-title">工作异化体</div>
          <div class="test-buttons">
            <button class="test-btn work" @click="setLevel('work', 1)">Lv.1</button>
            <button class="test-btn work" @click="setLevel('work', 5)">Lv.5</button>
            <button class="test-btn work" @click="setLevel('work', 10)">Lv.10</button>
            <button class="test-btn work" @click="setLevel('work', 20)">Lv.20</button>
            <button class="test-btn gold" @click="addGold('work', 1000)">+1000金币</button>
            <button class="test-btn reset" @click="resetModule('work')">重置</button>
          </div>
        </div>
        
        <!-- 生活模块 -->
        <div class="test-section">
          <div class="test-section-title">生活异化体</div>
          <div class="test-buttons">
            <button class="test-btn life" @click="setLevel('life', 1)">Lv.1</button>
            <button class="test-btn life" @click="setLevel('life', 5)">Lv.5</button>
            <button class="test-btn life" @click="setLevel('life', 10)">Lv.10</button>
            <button class="test-btn life" @click="setLevel('life', 20)">Lv.20</button>
            <button class="test-btn gold" @click="addGold('life', 1000)">+1000金币</button>
            <button class="test-btn reset" @click="resetModule('life')">重置</button>
          </div>
        </div>
        
        <!-- 习惯模块 -->
        <div class="test-section">
          <div class="test-section-title">习惯异化体</div>
          <div class="test-buttons">
            <button class="test-btn habit" @click="setLevel('habit', 1)">Lv.1</button>
            <button class="test-btn habit" @click="setLevel('habit', 5)">Lv.5</button>
            <button class="test-btn habit" @click="setLevel('habit', 10)">Lv.10</button>
            <button class="test-btn habit" @click="setLevel('habit', 20)">Lv.20</button>
            <button class="test-btn gold" @click="addGold('habit', 1000)">+1000金币</button>
            <button class="test-btn reset" @click="resetModule('habit')">重置</button>
          </div>
        </div>
        
        <!-- 全局操作 -->
        <div class="test-section global">
          <div class="test-section-title">全局操作</div>
          <div class="test-buttons">
            <button class="test-btn max" @click="setAllMax()">全部满级</button>
            <button class="test-btn reset" @click="resetAll()">全部重置</button>
            <button class="test-btn status" @click="showStatus()">显示状态</button>
          </div>
        </div>
      </section>

      <!-- 使用说明 -->
      <section class="instructions-section">
        <h2>📖 使用说明</h2>
        <ul class="instruction-list">
          <li><strong>工作记录</strong>：生成最近30天的工作相关记录，包含会议、开发、文档等标签</li>
          <li><strong>生活记录</strong>：生成最近30天的生活相关记录，包含餐饮、娱乐、购物等标签</li>
          <li><strong>记账记录</strong>：生成最近30天的收入和支出记录（70%支出，30%收入）</li>
          <li><strong>习惯及打卡</strong>：生成5个习惯（早起、阅读、健身、冥想、写日记）及最近14天的打卡记录</li>
          <li><strong>日/周/月总结</strong>：生成对应的总结数据，可用于测试总结查看功能</li>
          <li><strong>一键插入</strong>：快速插入所有类型的测试数据</li>
          <li><strong>清空数据</strong>：重置所有数据（谨慎使用）</li>
        </ul>

        <div class="tips">
          <strong>💡 测试建议：</strong>
          <p>1. 点击「一键插入所有数据」生成完整测试数据</p>
          <p>2. 返回首页，查看「昨日总结」「周总结」「月总结」功能</p>
          <p>3. 测试回收站功能：删除一些记录，然后从回收站恢复</p>
          <p>4. 测试记账功能：查看月度统计和分类统计</p>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.test-data-page {
  min-height: 100vh;
  background: var(--bg-color);
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-page);
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.back-btn {
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.2);
  border: none;
  border-radius: var(--radius-button);
  color: white;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.2s;
}

.back-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

.page-header h1 {
  margin: 0;
  font-size: 18px;
}

.header-spacer {
  width: 80px;
}

.main-content {
  padding: var(--spacing-page);
  max-width: 800px;
  margin: 0 auto;
}

section {
  background: white;
  border-radius: var(--radius-card);
  padding: var(--spacing-medium);
  margin-bottom: var(--spacing-medium);
  box-shadow: var(--shadow-card);
}

section h2 {
  margin: 0 0 var(--spacing-medium) 0;
  font-size: 16px;
  color: var(--text-primary);
}

/* 统计卡片 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--spacing-small);
}

.stat-card {
  background: var(--bg-color);
  border-radius: var(--radius-button);
  padding: var(--spacing-small);
  text-align: center;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: var(--text-primary);
}

.stat-label {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 4px;
}

/* 消息提示 */
.message {
  padding: var(--spacing-small) var(--spacing-medium);
  border-radius: var(--radius-button);
  margin-bottom: var(--spacing-medium);
  text-align: center;
  font-weight: 500;
}

.message.success {
  background: #d4edda;
  color: #155724;
}

.message.error {
  background: #f8d7da;
  color: #721c24;
}

/* 操作按钮 */
.action-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--spacing-small);
}

.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: var(--spacing-small) var(--spacing-medium);
  border: none;
  border-radius: var(--radius-button);
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.action-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.action-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: var(--shadow-card);
}

.btn-icon {
  font-size: 18px;
}

.btn-text {
  font-weight: 500;
}

.work-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.life-btn {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
}

.expense-btn {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  color: white;
}

.habit-btn {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
  color: white;
}

.summary-btn {
  background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);
  color: white;
}

/* 快速操作按钮 */
.quick-actions {
  display: flex;
  gap: var(--spacing-medium);
  margin-top: var(--spacing-medium);
}

.quick-btn {
  flex: 1;
  padding: var(--spacing-small) var(--spacing-medium);
  border: none;
  border-radius: var(--radius-button);
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.2s;
}

.quick-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.quick-btn.primary {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  color: white;
}

.quick-btn.danger {
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a5a 100%);
  color: white;
}

.quick-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: var(--shadow-card);
}

/* 使用说明 */
.instruction-list {
  margin: 0;
  padding-left: 20px;
  font-size: 14px;
  line-height: 1.8;
}

.instruction-list li {
  margin-bottom: 8px;
  color: var(--text-secondary);
}

.instruction-list li strong {
  color: var(--text-primary);
}

.tips {
  margin-top: var(--spacing-medium);
  padding: var(--spacing-medium);
  background: var(--bg-color);
  border-radius: var(--radius-button);
}

.tips strong {
  color: var(--text-primary);
}

.tips p {
  margin: 8px 0 0 0;
  font-size: 14px;
  color: var(--text-secondary);
}

/* 角色测试区域 */
.character-test-section {
  margin-top: var(--spacing-large);
  padding-top: var(--spacing-large);
  border-top: 2px dashed var(--border-color);
}

.character-test-section h2 {
  font-size: 20px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: var(--spacing-medium);
}

.test-result {
  padding: 8px 12px;
  margin-bottom: 12px;
  background: rgba(76, 175, 80, 0.1);
  border: 1px solid rgba(76, 175, 80, 0.3);
  border-radius: 4px;
  color: #4CAF50;
  font-size: 14px;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.test-section {
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px dashed var(--border-color);
}

.test-section:last-child {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: none;
}

.test-section.global {
  border-top: 1px solid var(--border-color);
  padding-top: 12px;
  margin-top: 12px;
}

.test-section-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.test-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.test-btn {
  padding: 4px 12px;
  font-size: 12px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.test-btn.work {
  background: #2E7CE6;
  color: white;
}

.test-btn.work:hover {
  background: #1A5BC4;
}

.test-btn.life {
  background: #FF7A00;
  color: white;
}

.test-btn.life:hover {
  background: #E8943A;
}

.test-btn.habit {
  background: #4CAF50;
  color: white;
}

.test-btn.habit:hover {
  background: #388E3C;
}

.test-btn.gold {
  background: #FFD700;
  color: #333;
}

.test-btn.gold:hover {
  background: #FFB300;
}

.test-btn.reset {
  background: #FF4D4F;
  color: white;
}

.test-btn.reset:hover {
  background: #D32F2F;
}

.test-btn.max {
  background: linear-gradient(135deg, #2E7CE6, #FF7A00, #4CAF50);
  color: white;
}

.test-btn.max:hover {
  filter: brightness(1.1);
}

.test-btn.status {
  background: #9E9E9E;
  color: white;
}

.test-btn.status:hover {
  background: #757575;
}

/* 角色统计卡片 */
.character-stats-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: var(--spacing-small);
}

.character-stat-card {
  background: var(--bg-color);
  border-radius: var(--radius-button);
  padding: var(--spacing-small);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.character-stat-card .stat-icon {
  font-size: 20px;
}

.character-stat-card .stat-value {
  font-size: 18px;
  font-weight: bold;
}

.character-stat-card .stat-label {
  font-size: 11px;
}

.character-stat-card.coins .stat-value {
  color: #ffd700;
}

.character-stat-card.knowledge .stat-value {
  color: #007aff;
}

.character-stat-card.sports .stat-value {
  color: #ff3b30;
}

.character-stat-card.wealth .stat-value {
  color: #ff9500;
}

.character-stat-card.health .stat-value {
  color: #34c759;
}

.no-character {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 20px;
  background: var(--bg-color);
  border-radius: var(--radius-button);
}

.no-character-icon {
  font-size: 24px;
}

.no-character-text {
  font-size: 14px;
  color: var(--text-secondary);
}

/* 响应式设计 */
@media (max-width: 600px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .character-stats-grid {
    grid-template-columns: repeat(3, 1fr);
  }
  
  .action-grid {
    grid-template-columns: 1fr;
  }
  
  .quick-actions {
    flex-direction: column;
  }
}
</style>