<template>
  <!-- Bandeja de dados: escolha quantos dados e de quantos lados, e role -->
  <form
    class="flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-hud p-1.5 shadow-lg"
    aria-label="Rolar dados"
    @submit.prevent="emitRoll"
  >
    <div class="flex items-center gap-0.5" role="group" aria-label="Quantidade de dados">
      <button type="button" :class="[btn, off]" aria-label="Menos um dado" :disabled="count <= DICE_TRAY.minCount" @click="count = clampDiceCount(count - 1)">
        <AppIcon name="minus" :size="16" />
      </button>
      <label class="sr-only" :for="countId">Quantidade de dados</label>
      <input
        :id="countId"
        :value="count"
        type="number"
        inputmode="numeric"
        :min="DICE_TRAY.minCount"
        :max="DICE_TRAY.maxCount"
        class="h-9 w-12 rounded-lg border border-line bg-raised px-1 text-center font-bold text-fg tabular-nums focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        @change="count = clampDiceCount(($event.target as HTMLInputElement).value)"
      />
      <button type="button" :class="[btn, off]" aria-label="Mais um dado" :disabled="count >= DICE_TRAY.maxCount" @click="count = clampDiceCount(count + 1)">
        <AppIcon name="plus" :size="16" />
      </button>
    </div>

    <span class="mx-0.5 h-6 w-px bg-line-strong" aria-hidden="true" />

    <div class="flex flex-wrap items-center gap-0.5" role="radiogroup" aria-label="Lados do dado">
      <button
        v-for="s in DICE_TRAY.sides"
        :key="s"
        type="button"
        role="radio"
        :aria-checked="sides === s"
        :class="[btn, sides === s ? on : off, 'font-bold']"
        :title="`Dado de ${s} lados`"
        @click="sides = s"
      >
        d{{ s }}
      </button>
    </div>

    <BaseButton type="submit" size="sm" :disabled="busy" class="ml-0.5">
      <AppIcon name="dice" :size="16" /> Rolar {{ trayFormula(count, sides) }}
    </BaseButton>
  </form>
</template>

<script setup lang="ts">
import { ref, useId } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { clampDiceCount, DICE_TRAY, trayFormula } from '@/domain/dice-tray'

defineProps<{ busy: boolean }>()
const emit = defineEmits<{ roll: [count: number, sides: number] }>()

/** A última escolha fica guardada no aparelho (quem rola 3d6 costuma rolar 3d6 de novo). */
const saved = JSON.parse(localStorage.getItem('dice-tray') ?? '{}') as { count?: number; sides?: number }
const count = ref(clampDiceCount(saved.count ?? 1))
const sides = ref<number>(DICE_TRAY.sides.includes(saved.sides as never) ? saved.sides! : 20)
const countId = useId()

function emitRoll() {
  localStorage.setItem('dice-tray', JSON.stringify({ count: count.value, sides: sides.value }))
  emit('roll', count.value, sides.value)
}

const btn =
  'flex h-9 min-w-9 items-center justify-center rounded-lg px-1.5 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none disabled:opacity-60'
const on = 'bg-accent-bg text-on-accent'
const off = 'text-fg-muted hover:bg-hud-hover hover:text-fg'
</script>
