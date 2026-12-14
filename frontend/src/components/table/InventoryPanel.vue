<template>
  <TableDrawer title="Inventário" icon="backpack" @close="$emit('close')">
    <SheetPicker v-model="tokenId" :options="options" />

    <StateMessage v-if="loading && !sheet" tone="loading">Abrindo o inventário…</StateMessage>
    <template v-else-if="sheet">
      <label :for="id" class="vtt-label mb-1.5 block">O que {{ sheet.name }} carrega</label>
      <textarea
        :id="id"
        v-model="text"
        rows="12"
        :maxlength="MAX"
        placeholder="Ex.:&#10;- Corda (10 m)&#10;- Lanterna e 2 pilhas&#10;- 35 Luminares"
        :class="[fieldClasses, 'resize-y border-line leading-relaxed']"
        @input="queueSave"
        @blur="saveNow"
      />
      <p class="mt-1 flex justify-between text-xs text-fg-muted" aria-live="polite">
        <span>{{ status }}</span>
        <span class="tabular-nums">{{ text.length }}/{{ MAX }}</span>
      </p>
    </template>
  </TableDrawer>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, useId, watch } from 'vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { fieldClasses } from '@/components/ui/field-classes'
import TableDrawer from './TableDrawer.vue'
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
