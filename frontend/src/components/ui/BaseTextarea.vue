<template>
  <div>
    <label v-if="label" :for="id" class="flex items-center gap-1 text-sm text-fg-muted mb-1.5">
      {{ label }}
      <span v-if="required" class="text-danger" aria-hidden="true">*</span>
      <span v-if="$slots.aside" class="ml-auto"><slot name="aside" /></span>
    </label>
    <textarea
      :id="id"
      :value="modelValue ?? ''"
      :rows="rows"
      :placeholder="placeholder"
      :maxlength="maxlength"
      :aria-invalid="!!error || undefined"
      :class="[fieldClasses, error ? 'border-danger' : 'border-line', 'resize-y', mono && 'font-mono leading-relaxed']"
      @input="$emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
    />
    <p v-if="error" class="text-xs text-danger mt-1">{{ error }}</p>
    <p v-else-if="hint" class="text-xs text-fg-faint mt-1">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import { fieldClasses } from './field-classes'

withDefaults(
  defineProps<{
    modelValue?: string | null
    label?: string
    rows?: number
    placeholder?: string
    required?: boolean
    hint?: string
    error?: string
    mono?: boolean
    maxlength?: number
  }>(),
  { rows: 3 },
)

defineEmits<{ 'update:modelValue': [value: string] }>()

const id = useId()
</script>
