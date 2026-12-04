<template>
  <BaseModal :title="table ? 'Editar mesa' : 'Criar mesa'" :description="table ? undefined : 'Você será o Mestre. Depois é só mandar o link de convite aos jogadores.'" @close="$emit('close')">
    <form :id="formId" class="space-y-4" @submit.prevent="submit">
      <BaseInput v-model="name" label="Nome da mesa" required :maxlength="80" placeholder="Ex.: A Queda de Vael" :error="nameError" />
      <BaseTextarea v-model="description" label="Descrição" :rows="3" :maxlength="500" placeholder="Opcional: tema, horário das sessões…" />

      <!-- Tamanho do tabuleiro (só na edição: a mesa nasce com 20 × 14) -->
      <fieldset v-if="table?.board">
        <legend class="mb-1.5 text-sm text-fg-muted">Tamanho do tabuleiro (casas)</legend>
        <div class="grid grid-cols-2 gap-3">
          <BaseInput v-model="cols" type="number" label="Colunas" :min="GRID_LIMITS.min" :max="GRID_LIMITS.max" />
          <BaseInput v-model="rows" type="number" label="Linhas" :min="GRID_LIMITS.min" :max="GRID_LIMITS.max" />
        </div>
        <p class="mt-1 text-xs text-fg-faint">
          De {{ GRID_LIMITS.min }} a {{ GRID_LIMITS.max }}. Ao diminuir, as peças que ficarem de fora voltam para dentro.
        </p>
      </fieldset>
    </form>
    <template #footer>
      <BaseButton variant="secondary" class="flex-1" @click="$emit('close')">Cancelar</BaseButton>
      <BaseButton type="submit" :form="formId" class="flex-1" :loading="saving">
        {{ table ? 'Salvar' : 'Criar mesa' }}
      </BaseButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, useId } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import { clampGridSize, GRID_LIMITS } from '@/domain/board'
import type { TableUpdateInput } from '@/types/table.types'

/** Sem `table` = criar; com `table` = editar (campos preenchidos, inclusive a grade). */
const props = defineProps<{
  table?: { name: string; description: string | null; board?: { cols: number; rows: number } }
  saving?: boolean
}>()
const emit = defineEmits<{ close: []; submit: [input: TableUpdateInput] }>()

const formId = useId()
const name = ref<string | number>(props.table?.name ?? '')
const description = ref(props.table?.description ?? '')
const cols = ref<string | number>(props.table?.board?.cols ?? 20)
const rows = ref<string | number>(props.table?.board?.rows ?? 14)
const nameError = ref('')

function submit() {
  const trimmed = String(name.value).trim()
  if (!trimmed) {
    nameError.value = 'Dê um nome para a mesa.'
    return
  }
  nameError.value = ''
  const input: TableUpdateInput = { name: trimmed, description: String(description.value ?? '').trim() }
  if (props.table?.board) {
    input.gridCols = clampGridSize(Number(cols.value))
    input.gridRows = clampGridSize(Number(rows.value))
  }
  emit('submit', input)
}
</script>
