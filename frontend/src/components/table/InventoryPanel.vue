<template>
  <FloatingPanel title="Inventário" icon="backpack" @close="$emit('close')">
    <SheetPicker v-model="tokenId" :options="options" />

    <StateMessage v-if="loading && !sheet" tone="loading">Abrindo o inventário…</StateMessage>
    <template v-else-if="sheet">
      <label :for="id" class="mb-1 block text-sm text-fg-muted">O que {{ sheet.name }} carrega</label>
      <textarea
        :id="id"
        v-model="text"
        rows="12"
        :maxlength="MAX"
        placeholder="Ex.:&#10;- Corda (10 m)&#10;- Lanterna e 2 pilhas&#10;- 35 Luminares"
        class="w-full resize-y rounded-md border border-line bg-surface px-3 py-2 text-base leading-relaxed text-fg placeholder:text-fg-muted focus:border-accent focus:outline-none"
        @input="queueSave"
        @blur="saveNow"
      />
      <p class="mt-1 flex justify-between text-xs text-fg-muted" aria-live="polite">
        <span>{{ status }}</span>
        <span class="tabular-nums">{{ text.length }}/{{ MAX }}</span>
      </p>
    </template>
  </FloatingPanel>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, useId, watch } from 'vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import FloatingPanel from './FloatingPanel.vue'
import SheetPicker from './SheetPicker.vue'
import type { TableSheet } from '@/types/play.types'
import type { BoardToken } from '@/types/table.types'

const props = defineProps<{ options: BoardToken[]; sheet: TableSheet | null; loading: boolean }>()
const emit = defineEmits<{ close: []; save: [tokenId: number, inventory: string, done: (ok: boolean) => void] }>()
const tokenId = defineModel<number | null>('tokenId', { required: true })

const MAX = 5000
const id = useId()
const text = ref(props.sheet?.inventory ?? '')
const status = ref('Salva sozinho enquanto você escreve.')
let timer = 0
let dirty = false

// Trocou de personagem, ou outro aparelho salvou (e não há edição pendente aqui)
watch(
  () => props.sheet,
  (sheet) => {
    if (sheet && !dirty) text.value = sheet.inventory
  },
)

function queueSave() {
  dirty = true
  status.value = 'Salvando…'
  clearTimeout(timer)
  timer = window.setTimeout(saveNow, 800)
}

function saveNow() {
  clearTimeout(timer)
  if (!dirty || !props.sheet) return
  dirty = false
  emit('save', props.sheet.tokenId, text.value, (ok) => {
    status.value = ok ? 'Salvo.' : 'Não foi possível salvar. Tente de novo.'
    if (!ok) dirty = true
  })
}

// Antes de trocar de personagem, salva o texto do anterior
watch(tokenId, () => saveNow())

onBeforeUnmount(saveNow)
</script>
