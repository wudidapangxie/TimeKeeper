<script setup lang="ts">
import { ref, computed, nextTick, watch, onMounted } from 'vue'
import type { Record } from '@/db/schema'
import { getTagsByBoard, addCustomTag } from '@/db/operations'
import { formatDateTime } from '@/utils/date'

const props = defineProps<{
  record: Record
  isEditing: boolean
}>()

const emit = defineEmits<{
  edit: [id: number]
  save: [id: number, content: string, tags: string[]]
  cancel: []
  delete: [id: number]
  toggleCompleted: [id: number]
}>()

const editContent = ref('')
const textareaRef = ref<HTMLTextAreaElement | null>(null)

// 当前编辑的标签列表
const editingTags = ref<string[]>([])

// 可用标签列表
const availableTags = ref<string[]>([])

// 是否显示添加标签输入框
const showAddTagInput = ref(false)
const newTagInput = ref('')
const newTagInputRef = ref<HTMLInputElement | null>(null)

// 记录时间（创建时间）- 使用格式化函数
const recordTime = computed(() => formatDateTime(props.record.created_at))

// 是否已完成
const isCompleted = computed(() => props.record.completed === 1)

// 显示内容（事件时间 + 原始内容）
const displayContent = computed(() => {
  if (props.record.event_time) {
    return `${props.record.event_time} ${props.record.content_raw}`
  }
  return props.record.content_raw
})

// 加载可用标签
onMounted(() => {
  loadAvailableTags()
})

function loadAvailableTags() {
  const tags = getTagsByBoard(props.record.board)
  availableTags.value = tags.map(t => t.name)
}

// 进入编辑模式
function startEdit() {
  editContent.value = props.record.content_raw
  editingTags.value = [...(props.record.tags || [])]
  emit('edit', props.record.id!)
  nextTick(() => {
    if (textareaRef.value) {
      textareaRef.value.focus()
      autoResize(textareaRef.value)
    }
  })
}

// 保存编辑
function saveEdit() {
  const content = editContent.value.trim()
  if (!content) {
    emit('cancel')
    return
  }
  
  emit('save', props.record.id!, content, [...editingTags.value])
}

// 取消编辑
function cancelEdit() {
  emit('cancel')
}

// 自动调整 textarea 高度
function autoResize(el: HTMLTextAreaElement) {
  el.style.height = 'auto'
  el.style.height = el.scrollHeight + 'px'
}

// 处理键盘事件
function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    saveEdit()
  } else if (e.key === 'Escape') {
    cancelEdit()
  }
}

// textarea 输入时自动调整高度
function handleInput(e: Event) {
  const target = e.target as HTMLTextAreaElement
  autoResize(target)
}

// 监听编辑状态变化，重置编辑内容
watch(() => props.isEditing, (newVal) => {
  if (newVal) {
    editContent.value = props.record.content_raw
    editingTags.value = [...(props.record.tags || [])]
  }
})

// 切换标签选择
function toggleTag(tag: string) {
  const index = editingTags.value.indexOf(tag)
  if (index > -1) {
    editingTags.value.splice(index, 1)
  } else {
    editingTags.value.push(tag)
  }
}

// 检查标签是否已选中
function isTagSelected(tag: string) {
  return editingTags.value.includes(tag)
}

// 显示添加标签输入框
function showAddTagInputHandler() {
  showAddTagInput.value = true
  setTimeout(() => {
    newTagInputRef.value?.focus()
  }, 100)
}

// 隐藏添加标签输入框
function hideAddTagInputHandler() {
  showAddTagInput.value = false
  newTagInput.value = ''
}

// 添加新标签
function addNewTag() {
  const tagName = newTagInput.value.trim()
  if (!tagName) return
  
  if (availableTags.value.includes(tagName)) {
    if (!isTagSelected(tagName)) {
      toggleTag(tagName)
    }
  } else {
    const success = addCustomTag(tagName, props.record.board)
    if (success) {
      // 关键修复：添加新标签后刷新可用标签列表
      loadAvailableTags()
      toggleTag(tagName)
    }
  }
  hideAddTagInputHandler()
}

// 处理新标签输入框键盘事件
function handleNewTagKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter') {
    e.preventDefault()
    addNewTag()
  } else if (e.key === 'Escape') {
    hideAddTagInputHandler()
  }
}

// 切换完成状态
function handleToggleCompleted() {
  emit('toggleCompleted', props.record.id!)
}
</script>

<template>
  <div class="record-item" :class="{ editing: isEditing }">
    <!-- 编辑模式 -->
    <div v-if="isEditing" class="edit-mode">
      <textarea
        ref="textareaRef"
        v-model="editContent"
        class="edit-textarea"
        rows="3"
        @keydown="handleKeydown"
        @input="handleInput"
      />
      
      <!-- 标签选择区域 -->
      <div class="edit-tags-section">
        <div class="tags-label">标签</div>
        
        <!-- 已选标签 -->
        <div v-if="editingTags.length > 0" class="selected-tags">
          <span
            v-for="tag in editingTags"
            :key="tag"
            class="selected-tag"
            @click="toggleTag(tag)"
          >
            {{ tag }}
            <span class="remove-icon">×</span>
          </span>
        </div>
        
        <!-- 可用标签列表 -->
        <div class="available-tags">
          <button
            v-for="tag in availableTags"
            :key="tag"
            class="available-tag"
            :class="{ selected: isTagSelected(tag) }"
            @click="toggleTag(tag)"
          >
            {{ tag }}
          </button>
          
          <!-- 添加新标签按钮/输入框 -->
          <template v-if="!showAddTagInput">
            <button class="add-tag-btn" @click="showAddTagInputHandler">
              + 添加标签
            </button>
          </template>
          <template v-else>
            <div class="new-tag-input-wrapper">
              <input
                ref="newTagInputRef"
                v-model="newTagInput"
                type="text"
                class="new-tag-input"
                placeholder="输入标签名"
                @keydown="handleNewTagKeydown"
              />
              <button class="confirm-btn" @click="addNewTag">确定</button>
              <button class="cancel-btn" @click="hideAddTagInputHandler">取消</button>
            </div>
          </template>
        </div>
      </div>
      
      <div class="edit-actions">
        <button class="btn-cancel" @click="cancelEdit">取消</button>
        <button class="btn-save" @click="saveEdit">保存</button>
      </div>
    </div>

    <!-- 显示模式 -->
    <template v-else>
      <!-- 时间 + 内容 -->
      <div class="time-content">
        <span class="record-time">{{ recordTime }}</span>
        <span class="content" :class="{ completed: isCompleted }">{{ displayContent }}</span>
      </div>

      <!-- 标签列表 -->
      <div class="tags-list">
        <!-- 完成状态标签 -->
        <span 
          class="status-tag"
          :class="{ completed: isCompleted }"
          @click="handleToggleCompleted"
          title="点击切换状态"
        >
          {{ isCompleted ? '已完成' : '未完成' }}
        </span>
        <span
          v-for="tag in record.tags"
          :key="tag"
          class="tag-item"
        >
          {{ tag }}
        </span>
      </div>

      <!-- 操作按钮 -->
      <div class="actions">
        <button class="btn-edit" @click="startEdit" title="编辑">✏️</button>
        <button class="btn-delete" @click="emit('delete', record.id!)" title="删除">🗑️</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.record-item {
  background: var(--card-bg);
  border-radius: var(--radius-card);
  padding: var(--spacing-card-padding);
  position: relative;
  box-shadow: var(--shadow-card);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}

.record-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
}

.record-item.editing {
  border: 2px solid var(--primary-color);
}

/* 时间 + 内容 */
.time-content {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-small);
}

.record-time {
  flex-shrink: 0;
  font-size: var(--font-size-hint);
  color: var(--text-secondary);
  padding-top: 2px;
}

.content {
  font-size: var(--font-size-body);
  line-height: 1.5;
  color: var(--text-primary);
  white-space: pre-wrap;
  word-break: break-word;
}

/* 标签列表 */
.tags-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: var(--spacing-small);
}

/* 完成状态标签 */
.status-tag {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  background: #f0f0f0;
  color: #999;
  font-size: var(--font-size-tag);
  font-weight: var(--font-weight-tag);
  border-radius: var(--radius-tag);
  cursor: pointer;
  transition: all 0.2s ease;
}

.status-tag:hover {
  opacity: 0.85;
}

.status-tag.completed {
  background: #e6f7e6;
  color: #52c41a;
}

[data-theme="dark"] .status-tag.completed {
  background: rgba(82, 196, 26, 0.2);
  color: #73d13d;
}

/* 已完成内容的样式 */
.content.completed {
  color: #52c41a;
}

[data-theme="dark"] .content.completed {
  color: #73d13d;
}

.tag-item {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  background: var(--tag-active-bg);
  color: var(--tag-active-text);
  font-size: var(--font-size-tag);
  font-weight: var(--font-weight-tag);
  border-radius: var(--radius-tag);
  cursor: default;
  transition: opacity 0.2s ease;
}

.tag-item:hover {
  opacity: 0.85;
}

/* 操作按钮 */
.actions {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.record-item:hover .actions {
  opacity: 1;
}

.btn-edit,
.btn-delete {
  width: 28px;
  height: 28px;
  border: none;
  background: var(--bg-color);
  border-radius: var(--radius-button);
  cursor: pointer;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s ease;
}

.btn-edit:hover {
  background: #e6f7ff;
}

.btn-delete:hover {
  background: #fff1f0;
}

/* 编辑模式 */
.edit-mode {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-medium);
}

.edit-textarea {
  width: 100%;
  min-height: 80px;
  padding: 10px 12px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-input);
  background: var(--bg-color);
  color: var(--text-primary);
  font-size: var(--font-size-body);
  line-height: 1.5;
  resize: none;
  outline: none;
}

.edit-textarea:focus {
  border-color: var(--primary-color);
}

/* 标签选择区域 */
.edit-tags-section {
  padding: var(--spacing-small);
  background: var(--bg-color);
  border-radius: var(--radius-card);
}

.tags-label {
  font-size: var(--font-size-hint);
  color: var(--text-hint);
  margin-bottom: var(--spacing-small);
}

.selected-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: var(--spacing-small);
}

.selected-tag {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  background: var(--primary-color);
  color: #fff;
  font-size: var(--font-size-tag);
  border-radius: var(--radius-tag);
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.selected-tag:hover {
  opacity: 0.8;
}

.remove-icon {
  font-size: 14px;
  font-weight: bold;
}

.available-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.available-tag {
  padding: 4px 10px;
  border: 1px solid var(--border-color);
  background: var(--card-bg);
  color: var(--text-secondary);
  font-size: var(--font-size-tag);
  border-radius: var(--radius-tag);
  cursor: pointer;
  transition: all 0.2s ease;
}

.available-tag:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
}

.available-tag.selected {
  background: var(--primary-color);
  border-color: var(--primary-color);
  color: #fff;
}

.add-tag-btn {
  padding: 4px 10px;
  border: 1px dashed var(--border-color);
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--font-size-tag);
  border-radius: var(--radius-tag);
  cursor: pointer;
  transition: all 0.2s ease;
}

.add-tag-btn:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
}

/* 新标签输入框 */
.new-tag-input-wrapper {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px;
  border: 1px solid var(--primary-color);
  border-radius: var(--radius-tag);
}

.new-tag-input {
  width: 80px;
  padding: 2px 6px;
  border: none;
  outline: none;
  font-size: var(--font-size-tag);
}

.new-tag-input::placeholder {
  color: var(--text-hint);
}

.confirm-btn,
.cancel-btn {
  padding: 2px 8px;
  border: none;
  border-radius: var(--radius-button);
  font-size: 11px;
  cursor: pointer;
}

.confirm-btn {
  background: var(--primary-color);
  color: #fff;
}

.cancel-btn {
  background: var(--border-color);
  color: var(--text-secondary);
}

/* 编辑操作按钮 */
.edit-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--spacing-small);
}

.btn-cancel,
.btn-save {
  padding: 6px 16px;
  border: none;
  border-radius: var(--radius-tag);
  font-size: var(--font-size-body);
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.btn-cancel {
  background: var(--bg-color);
  color: var(--text-secondary);
}

.btn-cancel:hover {
  background: var(--border-color);
}

.btn-save {
  background: var(--primary-color);
  color: #fff;
}

.btn-save:hover {
  opacity: 0.9;
}
</style>