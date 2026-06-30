<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useRecordStore } from '@/stores/record'
import { useCharacterStore } from '@/stores/characterStore'
import RecordInput from '@/components/RecordInput.vue'
import RecordList from '@/components/RecordList.vue'
import TagBar from '@/components/TagBar.vue'
import SearchModal from '@/components/SearchModal.vue'
import DeletedItemsPanel from '@/components/DeletedItemsPanel.vue'
import PixelCharacter from '@/components/PixelCharacter.vue'
import { injectVisualEffectsCSS, showAttributeFloatText, triggerScreenShake } from '@/utils/visualEffects'

const router = useRouter()
const recordStore = useRecordStore()
const characterStore = useCharacterStore()
const { filteredRecords } = storeToRefs(recordStore)
const { awakenCssClasses, modificationCssClasses } = storeToRefs(characterStore)

// 像素小人引用
const pixelCharacterRef = ref<InstanceType<typeof PixelCharacter> | null>(null)

// 当前选中的标签（多选）
const selectedTags = ref<string[]>([])

// 编辑状态
const editingRecordId = ref<number | null>(null)
const editingContent = ref<string>('')

// 搜索弹窗
const showSearch = ref(false)

// 回收站弹窗
const showRecycleBin = ref(false)

onMounted(() => {
  console.log('[WorkView] 组件挂载, 设置板块为 work')
  recordStore.setCurrentBoard('work')
  recordStore.loadRecords()
  injectVisualEffectsCSS()
})

// 返回首页
function goBack() {
  router.push('/')
}

// 处理发送记录
function handleSubmit(content: string, tags: string[]) {
  console.log('[WorkView] 发送记录:', content, tags)
  const id = recordStore.addRecord(content, tags)
  selectedTags.value = []
  
  if (id) {
    console.log('[WorkView] 记录添加成功, 触发属性增长')
    triggerReward(tags)
  }
}

// 触发奖励逻辑
function triggerReward(tags: string[]) {
  // 基础奖励：财富经验 +10，金币 +10
  characterStore.addExp('wealth', 10)
  characterStore.updateCoins(10)
  
  // 触发金币动画和飘字
  pixelCharacterRef.value?.addCoinAnimation()
  pixelCharacterRef.value?.addFloatText('+10 金币', '#ffd700')
  
  // 额外奖励根据标签类型
  const tagStr = tags.join('')
  
  // 标签包含"开发"或"编码"：知识经验 +5
  if (tagStr.includes('开发') || tagStr.includes('编码')) {
    characterStore.addExp('knowledge', 5)
    pixelCharacterRef.value?.addFloatText('+5 知识', '#007aff')
    pixelCharacterRef.value?.addGlowEffect('knowledge')
  }
  
  // 标签包含"文档"：知识经验 +5
  if (tagStr.includes('文档')) {
    characterStore.addExp('knowledge', 5)
    pixelCharacterRef.value?.addFloatText('+5 知识', '#007aff')
    pixelCharacterRef.value?.addGlowEffect('knowledge')
  }
  
  // 标签包含"会议"或"沟通"：健康经验 +3
  if (tagStr.includes('会议') || tagStr.includes('沟通')) {
    characterStore.addExp('health', 3)
    pixelCharacterRef.value?.addFloatText('+3 健康', '#34c759')
    pixelCharacterRef.value?.addGlowEffect('health')
  }
}

// 处理更新记录（通过输入框或编辑模式）
function handleUpdate(id: number, content: string, tags?: string[]) {
  console.log('[WorkView] 更新记录:', id, content, tags)
  const updateData: { content_raw: string, tags?: string[], category?: string } = { content_raw: content }
  if (tags !== undefined) {
    updateData.tags = tags
    updateData.category = tags.length > 0 ? tags[0] : '其他'
  }
  recordStore.updateRecord(id, updateData)
  editingRecordId.value = null
  editingContent.value = ''
}

// 处理删除记录
function handleDelete(id: number) {
  console.log('[WorkView] 删除记录:', id)
  recordStore.deleteRecord(id)
  // 如果删除的是正在编辑的记录，取消编辑状态
  if (editingRecordId.value === id) {
    editingRecordId.value = null
    editingContent.value = ''
  }
}

// 处理标签选择（给已有记录打标签）
function handleTagSelect(id: number, tags: string[]) {
  console.log('[WorkView] 设置记录标签:', id, tags)
  const category = tags.length > 0 ? tags[0] : '其他'
  recordStore.updateRecord(id, { tags, category })
}

// 处理完成状态切换
function handleToggleCompleted(id: number) {
  console.log('[WorkView] 切换完成状态:', id)
  
  const record = recordStore.records.find(r => r.id === id)
  if (!record) return
  
  if (record.completed === 1) {
    recordStore.toggleRecordCompleted(id)
    return
  }
  
  recordStore.toggleRecordCompleted(id)
  
  characterStore.addExp('knowledge', 3)
  characterStore.addExp('sports', 1)
  characterStore.addExp('wealth', 2)
  
  window.dispatchEvent(new CustomEvent('pixel-character-celebrate', { 
    detail: { type: 'work' } 
  }))
  
  triggerScreenShake('light')
  
  const pixelEl = document.querySelector('.pixel-character')
  if (pixelEl) {
    const rect = pixelEl.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top - 50
    
    showAttributeFloatText([
      { name: '知识', value: 3, color: '#4A90D9' },
      { name: '运动', value: 1, color: '#FF4D4F' },
      { name: '财富', value: 2, color: '#FFD700' }
    ], 2, centerX, centerY)
  }
}

// 处理恢复记录
function handleRestored() {
  console.log('[WorkView] 记录已恢复，重新加载')
  recordStore.loadRecords()
}

// 处理删除记录（从回收站彻底删除）
function handleDeleted() {
  console.log('[WorkView] 记录已彻底删除')
  // 不需要重新加载，因为已经从列表中移除
}
</script>

<template>
  <div class="work-view">
    <!-- 顶部导航栏 -->
    <header class="view-header work-header">
      <button class="back-btn" @click="goBack">
        ← 返回
      </button>
      <h1 class="view-title">📋 工作</h1>
      <div class="header-actions">
        <button class="recycle-bin-btn" @click="showRecycleBin = true" title="回收站">
          🗑️
        </button>
        <button class="search-btn" @click="showSearch = true">
          🔍
        </button>
      </div>
    </header>

    <!-- 主内容区 -->
    <main class="view-content">
      <RecordList
        :records="filteredRecords"
        :board="'work'"
        @update="handleUpdate"
        @delete="handleDelete"
        @tag-select="handleTagSelect"
        @toggle-completed="handleToggleCompleted"
        v-model:editing-id="editingRecordId"
        v-model:editing-content="editingContent"
      />
    </main>
    
    <!-- 底部固定输入区域 -->
    <div class="input-footer">
      <TagBar board="work" v-model="selectedTags" />
      <RecordInput 
        :tags="selectedTags"
        @submit="handleSubmit"
      />
    </div>

    <!-- 像素小人 -->
    <PixelCharacter 
      ref="pixelCharacterRef" 
      module="work"
      :modification-css-classes="modificationCssClasses"
      :awaken-css-classes="awakenCssClasses"
    />

    <!-- 搜索弹窗 -->
    <SearchModal :visible="showSearch" @close="showSearch = false" />
    
    <!-- 回收站弹窗 -->
    <DeletedItemsPanel 
      :visible="showRecycleBin"
      :board="'work'"
      @close="showRecycleBin = false"
      @restored="handleRestored"
      @deleted="handleDeleted"
    />
  </div>
</template>

<style scoped>
.work-view {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: var(--bg-color);
}

/* 顶部导航栏 */
.view-header {
  display: flex;
  align-items: center;
  height: 48px;
  padding: 0 var(--spacing-page);
  background: var(--card-bg);
  border-bottom: 1px solid var(--border-color);
  position: sticky;
  top: 0;
  z-index: 100;
}

.work-header {
  background: linear-gradient(135deg, var(--primary-color) 0%, var(--accent-color) 100%);
}

.back-btn {
  padding: 6px 12px;
  border: none;
  background: rgba(255, 255, 255, 0.2);
  color: #ffffff;
  border-radius: var(--radius-button);
  font-size: var(--font-size-body);
  cursor: pointer;
  transition: background 0.2s ease;
}

.back-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

.view-title {
  flex: 1;
  text-align: center;
  font-size: var(--font-size-card-title);
  font-weight: var(--font-weight-card-title);
  color: #ffffff;
  margin: 0;
}

.search-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: rgba(255, 255, 255, 0.2);
  border-radius: var(--radius-button);
  font-size: 20px;
  cursor: pointer;
  transition: background 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.search-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

/* 顶部操作按钮组 */
.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.recycle-bin-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: rgba(255, 255, 255, 0.2);
  border-radius: var(--radius-button);
  font-size: 20px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.recycle-bin-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

/* 主内容区 */
.view-content {
  flex: 1;
  padding: var(--spacing-page);
  padding-bottom: 180px;
}

/* 底部固定输入区域 */
.input-footer {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 100;
  background: var(--card-bg);
  border-top: 1px solid var(--border-color);
  padding-bottom: env(safe-area-inset-bottom);
}
</style>