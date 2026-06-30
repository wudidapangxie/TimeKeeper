<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  tags: string[]
}>()

const emit = defineEmits<{
  submit: [content: string, tags: string[]]
}>()

const inputContent = ref('')

function handleSubmit() {
  const content = inputContent.value.trim()
  if (!content) return
  
  // 新建模式：添加记录
  emit('submit', content, [...props.tags])
  
  // 清空输入框
  inputContent.value = ''
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    handleSubmit()
  }
}
</script>

<template>
  <div class="input-area">
    <div class="input-container">
      <span class="input-icon">🎤</span>
      <textarea
        v-model="inputContent"
        class="input-textarea"
        placeholder="输入内容，按 Enter 发送..."
        rows="1"
        @keydown="handleKeydown"
      />
      <div class="button-group">
        <button 
          class="send-button" 
          :disabled="!inputContent.trim()"
          @click="handleSubmit"
        >
          发送
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.input-area {
  background: var(--card-bg);
  padding: var(--spacing-small) var(--spacing-page);
  padding-bottom: calc(var(--spacing-small) + env(safe-area-inset-bottom));
}

.input-container {
  display: flex;
  align-items: flex-end;
  gap: var(--spacing-small);
}

.input-icon {
  font-size: 20px;
  color: var(--text-secondary);
  margin-bottom: 8px;
  flex-shrink: 0;
}

.input-textarea {
  flex: 1;
  min-height: 40px;
  max-height: 120px;
  padding: 8px 16px;
  border: 1px solid var(--input-border);
  border-radius: var(--radius-input);
  background: var(--input-bg);
  color: var(--text-primary);
  font-size: var(--font-size-body);
  line-height: 1.4;
  resize: none;
  outline: none;
  transition: border-color 0.2s ease;
}

.input-textarea::placeholder {
  color: var(--text-secondary);
}

.input-textarea:focus {
  border-color: var(--primary-color);
}

.input-textarea.editing-mode {
  border-color: var(--primary-color);
  background: var(--input-bg);
}

.button-group {
  display: flex;
  gap: var(--spacing-small);
}

.cancel-button {
  height: 40px;
  padding: 0 var(--spacing-medium);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-input);
  background: var(--card-bg);
  color: var(--text-secondary);
  font-size: var(--font-size-body);
  cursor: pointer;
  transition: background 0.2s ease;
}

.cancel-button:hover {
  background: var(--bg-color);
  color: var(--text-primary);
}

.send-button {
  height: 40px;
  padding: 0 var(--spacing-medium);
  border: none;
  border-radius: var(--radius-input);
  background: var(--primary-color);
  color: #fff;
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-card-title);
  cursor: pointer;
  transition: opacity 0.2s ease, transform 0.1s;
}

.send-button:hover:not(:disabled) {
  opacity: 0.9;
}

.send-button:active:not(:disabled) {
  transform: scale(0.96);
}

.send-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>