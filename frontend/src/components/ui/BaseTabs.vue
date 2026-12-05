<template>
  <div
    role="tablist"
    class="flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none]"
    @keydown="onKeydown"
  >
    <button
      v-for="tab in tabs"
      :key="tab.id"
      ref="buttons"
      role="tab"
      type="button"
      :aria-selected="tab.id === modelValue"
      :tabindex="tab.id === modelValue ? 0 : -1"
      class="relative shrink-0 whitespace-nowrap px-3 py-2.5 font-display text-[0.82rem] font-semibold tracking-wide transition-colors sm:px-3.5
             focus-visible:outline-none focus-visible:text-fg
             after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full"
      :class="tab.id === modelValue
        ? 'text-accent after:bg-accent'
        : 'text-fg-muted hover:text-fg after:bg-transparent'"
      @click="$emit('update:modelValue', tab.id)"
    >
      {{ tab.label }}
      <span v-if="tab.badge" class="ml-1 text-xs text-danger" aria-label="pendente">●</span>
    </button>
  </div>
</template>

<script setup lang="ts" generic="T extends string">
import { nextTick, useTemplateRef, watch } from 'vue'

export interface TabItem<Id extends string = string> {
  id: Id
  label: string
  /** Mostra um marcador (ex.: aba com campo obrigatório pendente). */
  badge?: boolean
}

const props = defineProps<{ tabs: TabItem<T>[]; modelValue: T }>()
const emit = defineEmits<{ 'update:modelValue': [value: T] }>()

const buttons = useTemplateRef<HTMLButtonElement[]>('buttons')

/** No celular a barra de abas rola na horizontal: mantém a aba escolhida visível. */
watch(
  () => props.modelValue,
  async (id) => {
    await nextTick()
    const index = props.tabs.findIndex((t) => t.id === id)
    buttons.value?.[index]?.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
  },
  { immediate: true },
)

/** Setas do teclado trocam de aba (padrão de acessibilidade de tabs). */
function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
  const current = props.tabs.findIndex((t) => t.id === props.modelValue)
  const step = event.key === 'ArrowRight' ? 1 : -1
  const next = (current + step + props.tabs.length) % props.tabs.length
  emit('update:modelValue', props.tabs[next]!.id)
  buttons.value?.[next]?.focus()
}
</script>
