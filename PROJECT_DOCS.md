# Time Keeper 项目文档

## 项目概述

Time Keeper 是一个基于 Vue 3 + TypeScript + SQLite 的时间记录应用，支持工作和生活两个板块的记录管理。

---

## 技术栈

- **框架**: Vue 3 + TypeScript
- **状态管理**: Pinia
- **路由**: Vue Router
- **数据库**: sql.js (纯前端 SQLite)
- **构建工具**: Vite

---

## 项目结构

```
src/
├── db/                    # 数据库相关
│   ├── schema.ts          # 表结构定义和类型接口
│   ├── index.ts           # 数据库初始化
│   └── operations.ts      # 数据库操作函数
├── stores/                # Pinia 状态管理
│   └── settings.ts        # 设置相关状态
├── views/                 # 页面组件
│   ├── home/              # 首页
│   ├── work/              # 工作板块
│   ├── life/              # 生活板块
│   ├── overview/          # 总览页面
│   └── settings/          # 设置页面
├── components/            # 公共组件
│   ├── YesterdaySummary.vue    # 昨天总结卡片
│   ├── RecordList.vue          # 记录列表
│   ├── TagBar.vue              # 标签栏
│   ├── RecordInput.vue         # 记录输入框
│   └── ThemeSwitch.vue         # 主题切换
├── router/                # 路由配置
│   └── index.ts
├── styles/                # 样式文件
│   └── global.scss        # 全局样式和主题变量
├── App.vue
└── main.ts
```

---

## 已实现功能

### 1. 首页布局 (`/`)
- 三个大入口按钮：工作、生活、总览
- 右上角设置图标和日夜切换图标

### 2. 工作板块 (`/work`)
- 返回首页按钮
- 昨天总结卡片（可折叠）
- 视图切换：时间视图 / 类型归纳视图
- 记录列表（支持编辑、删除）
- 底部标签栏和输入框

### 3. 生活板块 (`/life`)
- 同工作板块结构
- 使用生活主题色（橙色系）
- 夜间模式使用深棕色系

### 4. 总览页面 (`/overview`)
- 返回首页按钮
- 工作板块摘要卡片（今日记录数、本周记录数）
- 生活板块摘要卡片（今日记录数、本周记录数）

### 5. 设置页面 (`/settings`)
- 返回首页按钮
- **显示昨天总结**：开关（默认开启）
- **日夜模式**：单选（跟随系统 / 日间 / 夜间）
- **总结风格**：单选（温暖 / 理性 / 关闭）— 预留UI

### 6. 昨天总结功能
- 数据生成：每天自动生成昨天总结（模板方式）
- 内容格式："昨天记录了 X 条工作/生活记录，涵盖标签：xxx、xxx"
- 可折叠卡片设计，默认展开
- 空状态显示："昨天没有记录，今天继续加油~"

### 7. 主题系统
- 日间模式：蓝白配色
- 夜间模式：蓝黑/深棕配色（根据板块）
- 跟随系统：自动检测系统主题

---

## 数据库表结构

### records 表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| content | TEXT | 记录内容 |
| board | TEXT | 板块（work/life） |
| tags | TEXT | 标签列表（JSON数组） |
| created_at | TEXT | 创建时间 |
| updated_at | TEXT | 更新时间 |

### tags 表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| name | TEXT | 标签名称 |
| board | TEXT | 所属板块 |
| color | TEXT | 标签颜色 |
| created_at | TEXT | 创建时间 |

### summaries 表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| board | TEXT | 板块（work/life） |
| date | TEXT | 总结日期 |
| content | TEXT | 总结内容 |
| record_count | INTEGER | 记录数量 |
| tags | TEXT | 标签列表（JSON数组） |
| created_at | TEXT | 创建时间 |

### settings 表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| key | TEXT | 设置键名（唯一） |
| value | TEXT | 设置值 |
| created_at | TEXT | 创建时间 |
| updated_at | TEXT | 更新时间 |

---

## 核心方法

### 数据库操作 (`src/db/operations.ts`)

**记录相关**
- `createRecord(record)` - 创建记录
- `updateRecord(id, content, tags)` - 更新记录
- `deleteRecord(id)` - 删除记录
- `getRecords(board, limit, offset)` - 获取记录列表
- `getRecordsByDate(board, date)` - 按日期获取记录

**标签相关**
- `createTag(tag)` - 创建标签
- `getTags(board)` - 获取板块标签列表
- `initSystemTags(database)` - 初始化系统标签

**总结相关**
- `getSummaryByDate(board, date)` - 获取指定日期的总结
- `upsertSummary(summary)` - 插入或更新总结
- `generateYesterdaySummary(board)` - 生成昨天的总结

**设置相关**
- `getSetting(key, defaultValue)` - 获取设置值
- `getSettingBoolean(key, defaultValue)` - 获取布尔类型设置
- `setSetting(key, value)` - 设置字符串类型设置
- `setSettingBoolean(key, value)` - 设置布尔类型设置

### 设置状态管理 (`src/stores/settings.ts`)

- `themeMode` - 主题模式（light/dark/system）
- `currentTheme` - 当前实际主题
- `showYesterdaySummary` - 是否显示昨天总结
- `summaryStyle` - 总结风格（warm/rational/off）
- `setThemeMode(mode)` - 设置主题模式
- `setShowYesterdaySummary(show)` - 设置是否显示总结
- `setSummaryStyle(style)` - 设置总结风格
- `initSettings()` - 初始化设置

---

## 路由配置

| 路径 | 组件 | 说明 |
|------|------|------|
| `/` | HomeView | 首页 |
| `/work` | WorkView | 工作板块 |
| `/life` | LifeView | 生活板块 |
| `/overview` | OverviewView | 总览页面 |
| `/settings` | SettingsView | 设置页面 |

---

## 设置键名常量

```typescript
SETTING_KEYS = {
  THEME_MODE: 'theme_mode',              // 主题模式
  SHOW_YESTERDAY_SUMMARY: 'show_yesterday_summary',  // 显示昨天总结
  SUMMARY_STYLE: 'summary_style'         // 总结风格
}
```

---

## 主题变量

### 工作板块
- `--wk-bg`: 背景色
- `--wk-text`: 文字色
- `--wk-card-bg`: 卡片背景
- `--wk-tag-border`: 标签边框
- `--wk-tag-text`: 标签文字
- `--wk-tag-active-bg`: 选中标签背景
- `--wk-tag-active-text`: 选中标签文字

### 生活板块
- `--lf-bg`: 背景色
- `--lf-text`: 文字色
- `--lf-card-bg`: 卡片背景
- `--lf-tag-border`: 标签边框
- `--lf-tag-text`: 标签文字
- `--lf-tag-active-bg`: 选中标签背景
- `--lf-tag-active-text`: 选中标签文字

---

## 待实现功能

- [ ] 总结风格功能（温暖/理性）
- [ ] 每日 23:59 自动生成总结的定时任务
- [ ] 数据导出功能
- [ ] 记录统计图表
- [ ] 标签管理功能（编辑、删除标签）
