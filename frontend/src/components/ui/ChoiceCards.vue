<template>
  <!-- Escolha única em cartões (rádio com título e explicação curta). Cada opção pode ter a sua cor (`selectedClass`, `dotClass`). -->
  <fieldset>
    <legend class="mb-2 text-sm font-semibold text-fg">{{ legend }}</legend>
    <div class="grid gap-2" :class="COLUMNS[options.length] ?? 'sm:grid-cols-3'">
      <label
        v-for="option in options"
        :key="option.value"
        class="flex cursor-pointer flex-col gap-1 rounded-lg border p-3 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-accent/60"
        :class="model === option.value ? (option.selectedClass ?? 'border-accent-bg bg-accent-soft') : 'border-line hover:border-line-strong'"
      >
        <span class="flex items-center gap-2 font-semibold text-fg">
          <input
            type="radio"
            :name="name"
            class="size-4 accent-accent-bg"
            :value="option.value"
            :checked="model === option.value"
            @change="model = option.value"
          />
          <span v-if="option.dotClass" class="size-2.5 shrink-0 rounded-full" :class="option.dotClass" aria-hidden="true" />
          {{ option.label }}
        </span>
        <span v-if="option.hint" class="text-xs text-fg-muted">{{ option.hint }}</span>
      </label>
    </div>
  </fieldset>
</template>

<script setup lang="ts" generic="T extends string">
defineProps<{
  legend: string
  /** Nome do grupo de rádios (único na tela). */
  name: string
  options: { value: T; label: string; hint?: string; selectedClass?: string; dotClass?: string }[]
}>()
const model = defineModel<T>({ required: true })

const COLUMNS: Record<number, string> = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3' }
</script>
