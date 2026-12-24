<template>
  <div>
    <label v-if="label" :for="id" class="flex items-center gap-1 text-sm text-fg-muted mb-1.5">
      {{ label }}
      <span v-if="required" class="text-danger" aria-hidden="true">*</span>
      <span v-if="$slots.aside" class="ml-auto"><slot name="aside" /></span>
    </label>
    <input
      :id="id"
      :value="modelValue"
      :type="type"
      :placeholder="placeholder"
      :required="required"
      :min="min"
      :max="max"
      :step="step"
      :minlength="minlength"
      :maxlength="maxlength"
      :autocomplete="autocomplete"
      :aria-invalid="!!error || undefined"
      :aria-describedby="describedBy"
      :class="[fieldClasses, error ? 'border-danger' : 'border-line', inputClass]"
      @input="onInput"
      @change="onChange"
    />
    <p v-if="error" :id="`${id}-msg`" class="text-xs text-danger mt-1">{{ error }}</p>
    <p v-else-if="hint" :id="`${id}-msg`" class="text-xs text-fg-faint mt-1">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue'
import { fieldClasses } from './field-classes'

const props = withDefaults(
  defineProps<{
    modelValue?: string | number | null
    label?: string
    type?: 'text' | 'email' | 'password' | 'number'
    placeholder?: string
    required?: boolean
    min?: number
    max?: number
    step?: number | string
    minlength?: number
    maxlength?: number
    autocomplete?: string
    hint?: string
    error?: string
    inputClass?: string
    /** Número opcional: deixado vazio, devolve '' (= não tem) em vez de 0. */
    nullable?: boolean
  }>(),
  { type: 'text' },
)

const emit = defineEmits<{ 'update:modelValue': [value: string | number] }>()

const id = useId()
const describedBy = computed(() => (props.error || props.hint ? `${id}-msg` : undefined))

function onInput(event: Event) {
  const raw = (event.target as HTMLInputElement).value
  if (props.type !== 'number') {
    emit('update:modelValue', raw)
    return
  }
  // Durante a digitação de "1." o navegador devolve "" — não zera o valor no meio da digitação
  if (raw !== '') emit('update:modelValue', Number(raw))
}

/** Campo numérico deixado vazio vira 0 ao sair dele (ou '' no opcional, `nullable`). */
function onChange(event: Event) {
  if (props.type === 'number' && (event.target as HTMLInputElement).value === '') {
    emit('update:modelValue', props.nullable ? '' : 0)
  }
}
</script>
