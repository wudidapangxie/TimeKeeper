<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue';
import { getTagsByBoard, addCustomTag, deleteCustomTag } from '@/db/operations';
import type { Tag } from '@/db/schema';

const props = defineProps<{
 board: 'work' | 'life';
 modelValue: string[];
}>();

const emit = defineEmits<{
 'update:modelValue': [
 value: string[]
 ];
 'tagAdded': [
 tagName: string
 ];
}>();

// 所有可用标签（系统预设 + 用户自定义）
const availableTags = ref<Tag[]>([]);

// 是否显示添加标签输入框
const showAddInput = ref(false);

// 新标签输入内容
const newTagInput = ref('');

// 输入框引用
const inputRef = ref<HTMLInputElement | null>(null);

// 是否显示更多标签弹出层
const showMoreTagsPopup = ref(false);

// 最大显示标签数量
const MAX_VISIBLE_TAGS = 10;

// 显示在标签栏的标签（前10个）
const visibleTags = computed(() => {
 return availableTags.value.slice(0, MAX_VISIBLE_TAGS);
});

// 是否有溢出标签（超过10个）
const hasOverflow = computed(() => {
 return availableTags.value.length > MAX_VISIBLE_TAGS;
});

// 加载标签
onMounted(() => {
 loadTags();
});

function loadTags() {
 availableTags.value = getTagsByBoard(props.board);
}

// 监听板块变化，重新加载标签
watch(() => props.board, () => {
 loadTags();
});

// 当前选中的标签名称列表（通过 props.modelValue 直接访问）
function toggleTag(tag: string) {
 const currentTags = [...props.modelValue];
 const index = currentTags.indexOf(tag);
 if (index > -1) {
   currentTags.splice(index, 1);
 }
 else {
   currentTags.push(tag);
 }
 emit('update:modelValue', currentTags);
 // 关闭弹出层
 showMoreTagsPopup.value = false;
}

function isSelected(tag: string): boolean {
 return props.modelValue.includes(tag);
}

// 显示添加标签输入框
function showAddTagInput() {
 showAddInput.value = true;
 setTimeout(() => {
   inputRef.value?.focus();
 }, 100);
}

// 隐藏添加标签输入框
function hideAddTagInput() {
 showAddInput.value = false;
 newTagInput.value = '';
}

// 添加新标签
function addNewTag() {
 const tagName = newTagInput.value.trim();
 if (!tagName)
   return;

 // 检查标签是否已存在
 const exists = availableTags.value.some(t => t.name === tagName);
 if (exists) {
   // 如果已存在，直接选中
   if (!isSelected(tagName)) {
     toggleTag(tagName);
   }
 }
 else {
   // 添加到数据库
   const success = addCustomTag(tagName, props.board);
   if (success) {
     // 重新加载标签列表
     loadTags();
     // 选中新添加的标签
     toggleTag(tagName);
     // 触发事件通知父组件
     emit('tagAdded', tagName);
   }
 }
 hideAddTagInput();
}

// 处理输入框键盘事件
function handleInputKeydown(e: KeyboardEvent) {
 if (e.key === 'Enter') {
   e.preventDefault();
   addNewTag();
 }
 else if (e.key === 'Escape') {
   hideAddTagInput();
 }
}

// 关闭弹出层
function closePopup() {
 showMoreTagsPopup.value = false;
}

// 删除自定义标签
function removeTag(tag: Tag) {
 if (tag.type !== 'custom') {
 return; // 系统标签不能删除
 }
 
 // 如果当前选中了这个标签，先取消选中
 if (isSelected(tag.name)) {
 toggleTag(tag.name);
 }
 
 // 删除标签（确保 id 存在）
 if (tag.id !== undefined) {
 const success = deleteCustomTag(tag.id);
 if (success) {
 loadTags();
 }
 }
}
</script>

<template>
  <div class="tag-bar-wrapper">
    <!-- 标签栏容器 -->
    <div class="tag-bar">
      <button
        v-for="tag in visibleTags"
        :key="tag.id"
        class="tag-button"
        :class="{ 
          selected: isSelected(tag.name),
          'system-tag': tag.type === 'system',
          'custom-tag': tag.type === 'custom'
        }"
        @click="toggleTag(tag.name)"
      >
        {{ tag.name }}
        <span 
          v-if="tag.type === 'custom'" 
          class="tag-delete"
          @click.stop="removeTag(tag)"
          title="删除标签"
        >×</span>
      </button>
      
      <!-- 更多标签按钮（当有溢出时显示） -->
      <button 
        v-if="hasOverflow && !showAddInput"
        class="tag-button more-btn"
        @click="showMoreTagsPopup = true"
      >
        ...
      </button>
      
      <!-- 添加标签按钮 -->
      <button 
        v-if="!showAddInput"
        class="tag-button add-tag-btn"
        @click="showAddTagInput"
      >
        +
      </button>
      
      <!-- 添加标签输入框 -->
      <div v-else class="add-tag-input-wrapper">
        <input
          ref="inputRef"
          v-model="newTagInput"
          type="text"
          class="add-tag-input"
          placeholder="输入标签名"
          @keydown="handleInputKeydown"
        />
        <button class="confirm-btn" @click="addNewTag">确定</button>
        <button class="cancel-btn" @click="hideAddTagInput">取消</button>
      </div>
    </div>

    <!-- 更多标签弹出层 -->
    <Teleport to="body">
      <div 
        v-if="showMoreTagsPopup" 
        class="tag-popup-overlay"
        @click.self="closePopup"
      >
        <div class="tag-popup-content">
          <div class="tag-popup-header">
            <h3>全部标签</h3>
            <button class="close-btn" @click="closePopup">✕</button>
          </div>
          
          <div class="tag-popup-list">
            <button
              v-for="tag in availableTags"
              :key="tag.id"
              class="tag-popup-item"
              :class="{ 
                selected: isSelected(tag.name),
                'system-tag': tag.type === 'system',
                'custom-tag': tag.type === 'custom'
              }"
              @click="toggleTag(tag.name)"
            >
              {{ tag.name }}
              <span 
                v-if="tag.type === 'custom'" 
                class="tag-delete"
                @click.stop="removeTag(tag)"
                title="删除标签"
              >×</span>
            </button>
          </div>
          
          <!-- 添加新标签入口 -->
          <div class="tag-popup-add">
            <button 
              v-if="!showAddInput"
              class="add-new-tag-btn"
              @click="showAddTagInput(); closePopup();"
            >
              + 添加新标签
            </button>
            <div v-else class="add-tag-input-wrapper popup-add-input">
              <input
                ref="inputRef"
                v-model="newTagInput"
                type="text"
                class="add-tag-input"
                placeholder="输入标签名"
                @keydown="handleInputKeydown"
              />
              <button class="confirm-btn" @click="addNewTag">确定</button>
              <button class="cancel-btn" @click="hideAddTagInput">取消</button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.tag-bar-wrapper {
  background: var(--card-bg);
  padding: var(--spacing-small) var(--spacing-page);
}

.tag-bar {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  overflow-y: hidden;
  white-space: nowrap;
  scrollbar-width: none;
}

.tag-bar::-webkit-scrollbar {
  display: none;
}

.tag-button {
  flex-shrink: 0;
  height: 28px;
  padding: 0 14px;
  border: 1px solid var(--tag-border);
  border-radius: var(--radius-tag);
  background: var(--tag-bg);
  color: var(--tag-text);
  font-size: var(--font-size-tag);
  font-weight: var(--font-weight-tag);
  cursor: pointer;
  transition: all 0.2s ease;
}

.tag-button:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
}

.tag-button.selected {
  background: var(--tag-active-bg);
  border-color: var(--tag-active-border);
  color: var(--tag-active-text);
}

/* 系统预设标签样式 */
.tag-button.system-tag:not(.selected) {
  background: var(--tag-bg);
}

/* 用户自定义标签样式 */
.tag-button.custom-tag:not(.selected) {
  background: var(--tag-bg);
  border-style: dashed;
}

/* 标签删除按钮 */
.tag-delete {
  margin-left: 4px;
  font-size: 14px;
  color: var(--text-hint);
  opacity: 0;
  transition: opacity 0.2s ease;
  cursor: pointer;
}

.tag-button:hover .tag-delete,
.tag-popup-item:hover .tag-delete {
  opacity: 1;
}

.tag-delete:hover {
  color: var(--danger-color);
}

/* 添加标签按钮 */
.tag-button.add-tag-btn {
  font-size: 16px;
  font-weight: bold;
  color: var(--primary-color);
  border-color: var(--primary-color);
  background: transparent;
}

.tag-button.add-tag-btn:hover {
  background: var(--primary-color);
  color: #fff;
}

/* 添加标签输入框 */
.add-tag-input-wrapper {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px;
  border: 1px solid var(--primary-color);
  border-radius: var(--radius-tag);
  background: #fff;
}

.add-tag-input {
  width: 100px;
  padding: 4px 8px;
  border: none;
  outline: none;
  font-size: var(--font-size-tag);
  background: transparent;
}

.add-tag-input::placeholder {
  color: var(--text-hint);
}

.confirm-btn,
.cancel-btn {
  padding: 4px 10px;
  border: none;
  border-radius: var(--radius-button);
  font-size: var(--font-size-tag);
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.confirm-btn {
  background: var(--primary-color);
  color: #fff;
}

.confirm-btn:hover {
  opacity: 0.9;
}

.cancel-btn {
  background: var(--bg-color);
  color: var(--text-secondary);
}

.cancel-btn:hover {
  background: var(--border-color);
}

/* 更多标签按钮 */
.tag-button.more-btn {
  font-size: 14px;
  font-weight: bold;
  color: var(--text-secondary);
  border-color: var(--border-color);
  background: var(--bg-color);
}

.tag-button.more-btn:hover {
  background: var(--primary-color);
  color: #fff;
  border-color: var(--primary-color);
}
</style>

<!-- 弹出层样式（非 scoped，使用全局样式） -->
<style>
/* 标签弹出层遮罩 */
.tag-popup-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 标签弹出层内容 */
.tag-popup-content {
  background: var(--card-bg);
  border-radius: var(--radius-card);
  width: 90%;
  max-width: 400px;
  max-height: 70vh;
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow-card);
}

/* 弹出层头部 */
.tag-popup-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-card-padding);
  border-bottom: 1px solid var(--border-color);
}

.tag-popup-header h3 {
  margin: 0;
  font-size: var(--font-size-card-title);
  color: var(--text-primary);
}

.tag-popup-header .close-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 20px;
  cursor: pointer;
  border-radius: var(--radius-button);
  transition: background 0.2s ease;
}

.tag-popup-header .close-btn:hover {
  background: var(--bg-color);
}

/* 弹出层标签列表 */
.tag-popup-list {
  flex: 1;
  padding: var(--spacing-card-padding);
  overflow-y: auto;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-content: flex-start;
}

/* 弹出层标签项 */
.tag-popup-item {
  height: 32px;
  padding: 0 16px;
  border: 1px solid var(--tag-border);
  border-radius: var(--radius-tag);
  background: var(--tag-bg);
  color: var(--tag-text);
  font-size: var(--font-size-tag);
  font-weight: var(--font-weight-tag);
  cursor: pointer;
  transition: all 0.2s ease;
}

.tag-popup-item:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
}

.tag-popup-item.selected {
  background: var(--tag-active-bg);
  border-color: var(--tag-active-border);
  color: var(--tag-active-text);
}

.tag-popup-item.custom-tag:not(.selected) {
  border-style: dashed;
}

/* 弹出层添加新标签 */
.tag-popup-add {
  padding: var(--spacing-card-padding);
  border-top: 1px solid var(--border-color);
}

.add-new-tag-btn {
  width: 100%;
  height: 36px;
  border: 1px dashed var(--primary-color);
  border-radius: var(--radius-button);
  background: transparent;
  color: var(--primary-color);
  font-size: var(--font-size-body);
  cursor: pointer;
  transition: all 0.2s ease;
}

.add-new-tag-btn:hover {
  background: var(--primary-color);
  color: #fff;
  border-style: solid;
}

.popup-add-input {
  width: 100%;
}

.popup-add-input .add-tag-input {
  flex: 1;
}
</style>