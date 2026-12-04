<template>
  <!-- Resultado de uma rolagem: dados (os descartados riscados) e o total em destaque -->
  <div class="flex items-center gap-3">
    <div class="min-w-0 flex-1">
      <p class="flex flex-wrap items-center gap-1" :aria-label="describeRoll(roll)">
        <template v-for="(term, i) in roll.terms" :key="i">
          <span v-if="i > 0 || term.sign < 0" class="px-0.5 font-semibold text-fg-muted" aria-hidden="true">{{ term.sign < 0 ? '−' : '+' }}</span>
          <template v-if="term.kind === 'dice'">
            <span
              v-for="(value, j) in term.rolls"
              :key="j"
              class="inline-flex h-7 min-w-7 items-center justify-center rounded-md border px-1 text-sm font-bold tabular-nums"
              :class="term.kept[j] ? dieClass(term.sides, value) : 'border-line text-fg-muted line-through'"
              :title="`d${term.sides}`"
              aria-hidden="true"
            >
              {{ value }}
            </span>
          </template>
          <span v-else class="text-sm font-bold text-fg" aria-hidden="true">{{ term.value }}</span>
        </template>
      </p>
      <p class="mt-1 text-xs text-fg-muted">{{ roll.formula }}</p>
    </div>
    <span
      class="flex h-12 min-w-12 shrink-0 items-center justify-center rounded-lg border-2 px-2 font-display text-2xl font-bold tabular-nums"
      :class="natural === 'critical' ? 'border-success bg-success-soft text-success' : natural === 'fumble' ? 'border-danger bg-danger-soft text-danger' : 'border-accent-bg bg-accent-soft text-fg'"
    >
      {{ roll.total }}
    </span>
  </div>
  <p v-if="natural" class="mt-1 text-xs font-bold" :class="natural === 'critical' ? 'text-success' : 'text-danger'">
    {{ natural === 'critical' ? '20 natural!' : '1 natural…' }}
  </p>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { describeRoll, naturalResult } from '@/domain/dice'
import type { RollResult } from '@/types/play.types'

const props = defineProps<{ roll: RollResult }>()
const natural = computed(() => naturalResult(props.roll))

function dieClass(sides: number, value: number) {
  if (value === sides) return 'border-success text-success'
  if (value === 1) return 'border-danger text-danger'
  return 'border-line-strong text-fg'
}
</script>
