<template>
  <!-- Linhas de uma Lista da ficha do sistema, só leitura: nome da linha, as outras colunas e, na mesa, um botão por coluna Rolagem -->
  <div class="space-y-1" :data-testid="`sheet-list-${field.id}`">
    <p class="text-sm font-semibold text-fg">{{ field.label }}</p>
    <p v-if="!rows.length" class="text-sm text-fg-muted">—</p>
    <div
      v-for="(row, r) in rows"
      :key="r"
      class="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-line px-2 py-1.5"
      :data-testid="`sheet-list-${field.id}-${r}`"
    >
      <span class="min-w-0 flex-1 truncate text-sm text-fg">{{ listRowTitle(field, row, r) }}</span>
      <span v-for="column in details(row)" :key="column.id" class="text-xs text-fg-muted">
        {{ column.label }}: <span class="text-fg">{{ listCellText(row, column, context) }}</span>
      </span>
      <template v-for="column in rollColumns(row)" :key="column.id">
        <button
          v-if="rollable"
          type="button"
          class="inline-flex items-center gap-1 rounded-md border border-line px-1.5 py-0.5 text-xs text-fg hover:border-accent hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none disabled:opacity-50"
          :disabled="busy"
          :title="`Rolar ${listRowTitle(field, row, r)} · ${column.label}`"
          :data-testid="`list-roll-${field.id}-${r}-${column.id}`"
          @click="$emit('roll', r, column.id!)"
        >
          <AppIcon name="dice" :size="12" class="text-accent" />
          {{ column.label }} <code class="text-fg-muted">{{ listCellText(row, column, context) }}</code>
        </button>
        <span v-else class="text-xs text-fg-muted">
          {{ column.label }}: <code class="text-fg">{{ listCellText(row, column, context) }}</code>
        </span>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { listCellText, listRows, listRowTitle, type SheetContext } from '@/domain/system-sheet'
import type { ListRow, SavedSheetField, SheetColumn, SheetValues } from '@/types/system.types'

const props = defineProps<{
  field: SavedSheetField
  values: SheetValues
  /** Para mostrar as rolagens com os valores da ficha (`1d8 + {FOR}` → `1d8+3`). */
  context?: SheetContext
  /** Na mesa: cada coluna Rolagem vira um botão. */
  rollable?: boolean
  busy?: boolean
}>()
defineEmits<{ roll: [row: number, column: string] }>()

const rows = computed(() => listRows(props.values, props.field))

/** A coluna que dá nome à linha (a primeira Texto preenchida) não se repete ao lado. */
function titleColumn(row: ListRow): SheetColumn | undefined {
  return (props.field.columns ?? []).find((c) => c.type === 'TEXTO' && c.id && typeof row[c.id] === 'string' && row[c.id])
}

/** Colunas Texto e Número preenchidas, menos a do nome. */
function details(row: ListRow): SheetColumn[] {
  const title = titleColumn(row)
  return (props.field.columns ?? []).filter((c) => c !== title && c.type !== 'ROLAGEM' && c.id && row[c.id] !== undefined && row[c.id] !== '')
}

/** Colunas Rolagem com dados escritos. */
function rollColumns(row: ListRow): SheetColumn[] {
  return (props.field.columns ?? []).filter((c) => c.type === 'ROLAGEM' && c.id && typeof row[c.id] === 'string' && row[c.id])
}
</script>
