<template>
  <!--
    Configurações → Atalhos: uma tecla para abrir/fechar cada aba da mesa.
    Toque no atalho e aperte a tecla nova (Esc cancela; Backspace tira o atalho).
  -->
  <BaseCard>
    <h2 class="font-semibold text-fg">Atalhos da mesa</h2>
    <p class="mt-0.5 mb-4 text-sm text-fg-muted">
      Na mesa, aperte a tecla para abrir ou fechar a aba (não vale enquanto você digita). Para trocar, toque no atalho e aperte a tecla nova.
    </p>

    <ul class="divide-y divide-line" data-testid="shortcut-list">
      <li v-for="id in TABLE_PANEL_IDS" :key="id" class="flex items-center gap-2 py-2">
        <span class="min-w-0 flex-1 text-sm font-medium text-fg">
          {{ PANEL_LABELS[id] }}
          <span v-if="MASTER_ONLY_PANELS.includes(id)" class="text-xs font-normal text-fg-muted">(só o Mestre)</span>
        </span>
        <button
          type="button"
          class="min-w-28 rounded-md border px-3 py-1.5 font-mono text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
          :class="recording === id ? 'border-accent bg-accent-soft text-fg' : store.shortcuts[id] ? 'border-line-strong bg-raised text-fg hover:border-accent' : 'border-dashed border-line-strong text-fg-muted hover:border-accent'"
          :aria-label="`Atalho de ${PANEL_LABELS[id]}: ${store.shortcuts[id] ?? 'nenhum'}. Toque e aperte a tecla nova.`"
          :data-testid="`shortcut-${id}`"
          @click="recording = recording === id ? null : id"
          @keydown="(event) => capture(event, id)"
          @blur="recording === id && (recording = null)"
        >
          {{ recording === id ? 'Aperte a tecla…' : (store.shortcuts[id] ?? 'Sem atalho') }}
        </button>
        <button
          type="button"
          class="rounded-md p-1.5 text-fg-muted hover:bg-raised hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none disabled:invisible"
          :disabled="!store.shortcuts[id]"
          :aria-label="`Tirar o atalho de ${PANEL_LABELS[id]}`"
          title="Tirar o atalho"
          @click="clear(id)"
        >
          <AppIcon name="x" :size="16" />
        </button>
      </li>
    </ul>

    <p v-if="message" class="mt-3 rounded-md bg-raised px-3 py-2 text-sm text-fg" role="status" data-testid="shortcut-message">{{ message }}</p>

    <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p class="text-xs text-fg-muted">
        Fixos na mesa: <strong class="text-fg">Ctrl+C</strong> e <strong class="text-fg">Ctrl+V</strong> duplicam as peças escolhidas;
        <strong class="text-fg">Ctrl+Z</strong> desfaz o último desenho. Não podem: Ctrl, Esc, Enter, Tab, Espaço e as setas.
      </p>
      <BaseButton variant="secondary" size="sm" data-testid="shortcut-reset" @click="reset">Voltar ao padrão</BaseButton>
    </div>
  </BaseCard>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import { comboFromEvent } from '@/domain/shortcuts'
import { MASTER_ONLY_PANELS, PANEL_LABELS, TABLE_PANEL_IDS, type TablePanelId } from '@/domain/table-panels'
import { useShortcutsStore } from '@/stores/shortcuts.store'

const store = useShortcutsStore()
/** Aba esperando a tecla nova. */
const recording = ref<TablePanelId | null>(null)
const message = ref('')

function capture(event: KeyboardEvent, id: TablePanelId) {
  if (recording.value !== id) return
  if (event.key === 'Tab') return // deixa sair do campo
  event.preventDefault()
  event.stopPropagation()
  if (event.key === 'Escape') {
    recording.value = null
    return
  }
  if (event.key === 'Backspace' || event.key === 'Delete') {
    clear(id)
    return
  }
  const combo = comboFromEvent(event)
  // Só Shift/Alt apertados: espera a tecla de verdade
  if (!combo && ['Shift', 'Alt', 'AltGraph'].includes(event.key)) return
  if (!combo) {
    message.value = 'Essa tecla não pode ser atalho. Escolha outra (sem Ctrl).'
    return
  }
  const displaced = store.set(id, combo)
  recording.value = null
  message.value = displaced
    ? `${PANEL_LABELS[id]}: ${combo}. ${PANEL_LABELS[displaced]} usava essa tecla e ficou sem atalho.`
    : `${PANEL_LABELS[id]}: ${combo}.`
}

function clear(id: TablePanelId) {
  store.set(id, null)
  recording.value = null
  message.value = `${PANEL_LABELS[id]} ficou sem atalho.`
}

function reset() {
  store.reset()
  recording.value = null
  message.value = 'Atalhos de volta ao padrão.'
}
</script>
