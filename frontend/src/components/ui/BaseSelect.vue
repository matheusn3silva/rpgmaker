<template>
  <div>
    <label v-if="label" :for="id" class="flex items-center gap-1 text-sm text-fg-muted mb-1.5">
      {{ label }}
      <span v-if="required" class="text-danger" aria-hidden="true">*</span>
      <span v-if="$slots.aside" class="ml-auto"><slot name="aside" /></span>
    </label>
    <select
      :id="id"
      :value="modelValue"
      :aria-invalid="!!error || undefined"
      :aria-describedby="error || hint ? `${id}-msg` : undefined"
      :class="[fieldClasses, error ? 'border-danger' : 'border-line', 'cursor-pointer']"
      @change="onChange"
    >
      <option v-if="placeholder" :value="placeholderValue" disabled>{{ placeholder }}</option>
      <option v-for="option in options" :key="option.value" :value="option.value" :disabled="option.disabled">
        {{ option.label }}
      </option>
    </select>
    <p v-if="error" :id="`${id}-msg`" class="text-xs text-danger mt-1">{{ error }}</p>
    <p v-else-if="hint" :id="`${id}-msg`" class="text-xs text-fg-faint mt-1">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts" generic="T extends string | number">
import { useId } from 'vue'
import { fieldClasses } from './field-classes'

const props = defineProps<{
  modelValue: T
  options: { value: T; label: string; disabled?: boolean }[]
  label?: string
  placeholder?: string
  /** Valor que representa "nada selecionado" (ex.: 0 para ids). */
  placeholderValue?: T
  required?: boolean
  error?: string
  hint?: string
}>()

const emit = defineEmits<{ 'update:modelValue': [value: T] }>()

const id = useId()

function onChange(event: Event) {
  const index = (event.target as HTMLSelectElement).selectedIndex - (props.placeholder ? 1 : 0)
  const option = props.options[index]
  if (option) emit('update:modelValue', option.value)
}
</script>
