<template>
  <!--
    Dados rolando no meio da mesa; ao chegar o resultado (do servidor), eles param e mostram o total.
    Fica acima dos painéis (no celular, as gavetas cobrem a mesa): z-35, abaixo só do menu e das janelas.
    Com "reduzir movimento" no aparelho (`still`), os dados aparecem parados, com o aviso e o botão
    "Ver animação" embaixo; `motion` anima mesmo assim.
    Com os Dados 3D (`show.dice3d`), o cartão espera os dados pararem e aparece embaixo deles,
    sem repetir os dados que já estão na tela.
  -->
  <div
    v-if="!(show.rolling && show.dice3d)"
    class="pointer-events-none absolute left-1/2 z-35 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2"
    :class="show.dice3d ? 'top-[74%]' : 'top-[40%]'"
    data-testid="dice-overlay"
  >
    <button
      type="button"
      class="pointer-events-auto flex max-w-full flex-col items-center gap-2 rounded-2xl border border-line-strong bg-hud px-5 py-4 shadow-2xl"
      :aria-label="ariaLabel"
      @click="$emit('close')"
    >
      <p class="max-w-72 truncate text-sm text-fg-muted">
        <strong class="text-fg">{{ show.title }}</strong> · {{ show.label }}
      </p>

      <!-- Rolagem repetida (3#1d20+3), já parada: uma linha por repetição, cada uma com o seu total -->
      <ol v-if="!show.rolling && lines" class="flex max-w-[26rem] flex-col gap-1.5" aria-hidden="true" data-testid="dice-lines">
        <li v-for="(line, i) in shownLines" :key="`${show.key}-l${i}`" class="flex items-center gap-2" :class="animation.land" :style="{ animationDelay: `${i * 60}ms` }">
          <span class="w-5 shrink-0 text-right text-sm font-semibold text-fg-muted tabular-nums">{{ i + 1 }}.</span>
          <span class="flex flex-wrap items-center gap-1">
            <DieFaceView
              v-for="(face, j) in line.faces.slice(0, MAX_LINE_DICE)"
              :key="j"
              :sides="face.sides"
              :value="face.value"
              :tone="!face.kept ? 'dropped' : faceTone(face)"
              :size="34"
            />
            <span v-if="line.faces.length > MAX_LINE_DICE" class="text-xs font-semibold text-fg-muted">+{{ line.faces.length - MAX_LINE_DICE }}</span>
          </span>
          <span class="ml-auto min-w-9 pl-2 text-right font-display text-xl font-bold text-fg tabular-nums">{{ line.total }}</span>
        </li>
        <li v-if="lines.length > shownLines.length" class="text-center text-xs text-fg-muted">+{{ lines.length - shownLines.length }} no chat</li>
      </ol>

      <div v-else-if="show.dice3d !== 'all'" class="flex max-w-[26rem] flex-wrap items-center justify-center gap-1.5" aria-hidden="true" data-testid="dice-faces">
        <span
          v-for="(face, i) in visible"
          :key="`${show.key}-${i}`"
          class="inline-block"
          :class="show.rolling ? animation.roll : animation.land"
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

      <p v-if="!show.rolling && !lines" class="flex items-baseline gap-2" :class="animation.land" data-testid="dice-total">
        <span class="text-sm text-fg-muted">Total</span>
        <span class="font-display text-3xl font-bold text-fg tabular-nums">{{ show.total }}</span>
      </p>
      <p v-if="!show.rolling && outcome" class="font-display text-sm font-bold" :class="TONE_TEXT[outcome.tone]">{{ outcome.label }}</p>
      <p v-if="!show.rolling && show.damage !== null" class="text-sm text-fg-muted">
        Dano <strong class="font-display text-lg text-fg tabular-nums">{{ show.damage }}</strong>
      </p>
    </button>
    <!-- Dados parados pelo aparelho: aviso + "Ver animação" (fora do cartão, que fecha ao toque) -->
    <p
      v-if="still"
      class="pointer-events-auto flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full border border-line-strong bg-hud py-1 pr-1 pl-3 text-xs text-fg-muted shadow-lg"
      data-testid="dice-still"
    >
      Animação reduzida pelo seu aparelho
      <button
        type="button"
        class="flex items-center gap-1 rounded-full border border-line-strong bg-raised px-2.5 py-1 text-xs font-semibold text-fg hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        title="O seu aparelho pede menos movimento (acessibilidade). Toque para ver os dados rolando mesmo assim."
        @click="$emit('motion')"
      >
        <AppIcon name="play" :size="11" />
        Ver animação
      </button>
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import DieFaceView from './DieFaceView.vue'
import { faceTone, MAX_ANIMATED_DICE, MAX_ANIMATED_LINES, MAX_LINE_DICE, randomFace, type DieFace, type RollLine } from '@/domain/dice-tray'
import { TEST_OUTCOMES, type TestOutcome } from '@/domain/test-rules'

export interface DiceShow {
  /** Muda a cada rolagem (reinicia a animação). */
  key: number
  title: string
  label: string
  faces: DieFace[]
  /** Rolagem repetida (`3#1d20+3`): uma linha por repetição; `null` = rolagem comum. */
  lines?: RollLine[] | null
  total: number | null
  outcome: TestOutcome | null
  /** Dano da habilidade (quando houve). */
  damage: number | null
  rolling: boolean
  /**
   * Dados 3D na tela: `all` = todos os dados estão lá (o cartão mostra só o total); `some` = parte
   * deles (d3, d7… ou dados demais: o cartão mostra todos). Sem isso, os dados são os desenhados.
   */
  dice3d?: 'all' | 'some'
}

/**
 * `still`: o aparelho pede "reduzir movimento" e a pessoa não pediu a animação (mostra o aviso).
 * `motion`: a pessoa tocou em "Ver animação" (os dados rolam mesmo com "reduzir movimento").
 */
const props = defineProps<{ show: DiceShow; still?: boolean; motion?: boolean }>()
defineEmits<{ close: []; motion: [] }>()

/** Classes da animação: `motion-safe:` respeita o aparelho; com `motion`, anima sempre. */
const animation = computed(() =>
  props.motion
    ? { roll: 'animate-dice-roll', land: 'animate-dice-land' }
    : { roll: 'motion-safe:animate-dice-roll', land: 'motion-safe:animate-dice-land' },
)

const visible = computed(() => props.show.faces.slice(0, MAX_ANIMATED_DICE))
const hidden = computed(() => props.show.faces.length - visible.value.length)
const lines = computed(() => props.show.lines ?? null)
/** Leitor de tela: o total (ou os totais da rolagem repetida). */
const ariaLabel = computed(() => {
  const { rolling, title, label, total } = props.show
  if (rolling) return 'Rolando os dados'
  const result = lines.value ? `totais ${lines.value.map((l) => l.total).join(', ')}` : `total ${total}`
  return `${title}: ${label}, ${result}. Toque para fechar`
})
const shownLines = computed(() => lines.value?.slice(0, MAX_ANIMATED_LINES) ?? [])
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
