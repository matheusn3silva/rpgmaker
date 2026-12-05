<template>
  <!-- Dados rolando no meio da mesa; ao chegar o resultado (do servidor), eles param e mostram o total -->
  <button
    type="button"
    class="pointer-events-auto absolute top-[40%] left-1/2 z-20 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 rounded-2xl border border-line-strong bg-hud px-5 py-4 shadow-2xl"
    :aria-label="show.rolling ? 'Rolando os dados' : `${show.title}: ${show.label}, total ${show.total}. Toque para fechar`"
    @click="$emit('close')"
  >
    <p class="max-w-72 truncate text-sm text-fg-muted">
      <strong class="text-fg">{{ show.title }}</strong> · {{ show.label }}
    </p>

    <div class="flex max-w-[26rem] flex-wrap items-center justify-center gap-1.5" aria-hidden="true">
      <span
        v-for="(face, i) in visible"
        :key="`${show.key}-${i}`"
        class="inline-block"
        :class="show.rolling ? 'motion-safe:animate-dice-roll' : 'motion-safe:animate-dice-land'"
        :style="{ animationDelay: `${(i % 6) * 45}ms` }"
      >
        <DieFaceView
          :sides="face.sides"
          :value="show.rolling ? spinning[i] ?? face.sides : face.value"
          :tone="show.rolling ? null : !face.kept ? 'dropped' : faceTone(face)"
          :size="visible.length > 6 ? 44 : 56"
        />
      </span>
      <span v-if="hidden > 0" class="text-sm font-semibold text-fg-muted">+{{ hidden }}</span>
    </div>

    <p v-if="!show.rolling" class="flex items-baseline gap-2 motion-safe:animate-dice-land">
      <span class="text-sm text-fg-muted">Total</span>
      <span class="font-display text-3xl font-bold text-fg tabular-nums">{{ show.total }}</span>
    </p>
    <p v-if="!show.rolling && outcome" class="font-display text-sm font-bold" :class="TONE_TEXT[outcome.tone]">{{ outcome.label }}</p>
    <p v-if="!show.rolling && show.damage !== null" class="text-sm text-fg-muted">
      Dano <strong class="font-display text-lg text-fg tabular-nums">{{ show.damage }}</strong>
    </p>
  </button>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import DieFaceView from './DieFaceView.vue'
import { faceTone, MAX_ANIMATED_DICE, randomFace, type DieFace } from '@/domain/dice-tray'
import { TEST_OUTCOMES, type TestOutcome } from '@/domain/test-rules'

export interface DiceShow {
  /** Muda a cada rolagem (reinicia a animação). */
  key: number
  title: string
  label: string
  faces: DieFace[]
  total: number | null
  outcome: TestOutcome | null
  /** Dano da habilidade (quando houve). */
  damage: number | null
  rolling: boolean
}

const props = defineProps<{ show: DiceShow }>()
defineEmits<{ close: [] }>()

const visible = computed(() => props.show.faces.slice(0, MAX_ANIMATED_DICE))
const hidden = computed(() => props.show.faces.length - visible.value.length)
const outcome = computed(() => (props.show.outcome ? TEST_OUTCOMES[props.show.outcome] : null))

const TONE_TEXT = { success: 'text-success', info: 'text-info', accent: 'text-accent', muted: 'text-fg-muted', danger: 'text-danger' } as const

/** Números trocando enquanto os dados rolam (só enfeite: o resultado vem do servidor). */
const spinning = ref<number[]>([])
let timer = 0
function spin() {
  spinning.value = visible.value.map((f) => randomFace(f.sides))
}
watch(
  () => props.show.rolling,
  (rolling) => {
    clearInterval(timer)
    if (!rolling) return
    spin()
    timer = window.setInterval(spin, 80)
  },
  { immediate: true },
)
onBeforeUnmount(() => clearInterval(timer))
</script>
