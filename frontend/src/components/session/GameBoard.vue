<template>
  <div
    class="grid gap-px bg-slate-950 border-2 border-slate-700 rounded-lg overflow-auto p-1 select-none relative"
    :style="gridStyle"
  >
    <div
      v-for="cell in cells"
      :key="`${cell.x}-${cell.y}`"
      class="aspect-square bg-slate-800 hover:bg-slate-700 transition-colors flex items-center justify-center relative"
      @click="$emit('cellClick', cell.x, cell.y)"
    >
      <div
        v-if="tokenAt(cell.x, cell.y)"
        class="w-[80%] h-[80%] rounded-full bg-amber-600 border-2 border-amber-400
               flex items-center justify-center text-[10px] font-bold text-white truncate px-1"
        :title="tokenAt(cell.x, cell.y)!.characterName"
      >
        {{ tokenAt(cell.x, cell.y)!.characterName.slice(0, 3) }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { SessionCharacterToken } from '@/types/session.types'

const props = withDefaults(defineProps<{
  rows?: number
  cols?: number
  tokens: SessionCharacterToken[]
}>(), {
  rows: 8,
  cols: 12
})

defineEmits<{ cellClick: [x: number, y: number] }>()

const cells = computed(() => {
  const list = []
  for (let y = 0; y < props.rows; y++) {
    for (let x = 0; x < props.cols; x++) {
      list.push({ x, y })
    }
  }
  return list
})

const gridStyle = computed(() => ({
  gridTemplateColumns: `repeat(${props.cols}, minmax(32px, 1fr))`,
  gridTemplateRows: `repeat(${props.rows}, minmax(32px, 1fr))`
}))

function tokenAt(x: number, y: number) {
  return props.tokens.find(t => t.positionX === x && t.positionY === y)
}
</script>