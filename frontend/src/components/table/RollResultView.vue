<template>
  <!-- Rolagem repetida (3#1d20+3): uma linha por resultado, numeradas -->
  <template v-if="roll.repeat?.length">
    <p class="mb-1.5 text-xs font-semibold text-fg-muted">{{ roll.repeat.length }} rolagens</p>
    <ol class="space-y-1.5" :aria-label="describeRoll(roll)" data-testid="roll-repeat">
      <li v-for="(r, i) in roll.repeat" :key="i" class="flex items-start gap-2">
        <span class="mt-1 w-5 shrink-0 text-right text-sm font-semibold text-fg-muted tabular-nums" aria-hidden="true">{{ i + 1 }}.</span>
        <div class="min-w-0 flex-1"><RollResultView :roll="r" compact /></div>
      </li>
    </ol>
  </template>

  <!-- Resultado de uma rolagem (imagem de referência do autor, 2026-12-13): o dado desenhado
       com o número (o descartado da vantagem/desvantagem, pequeno e apagado, ao lado),
       "Resultado" (com Vantagem/Desvantagem ao lado, quando houver) e o total grande em azul,
       com o nível do teste. A fórmula não aparece (pedido do autor). Com mais dados ou com
       somas (2d6, 1d20+5), os números de cada dado ficam pequenos embaixo. Na linha de uma
       rolagem repetida (`compact`), só os dados e o total.
       Habilidade sem teste: a rolagem é o dano e aparece no bloco da habilidade, embaixo. -->
  <div v-else-if="!skillWithoutTest">
    <div v-if="!compact" class="flex items-center gap-3" data-testid="roll-total">
      <!-- O descartado fica no canto do dado (como um selo), para o resultado caber ao lado -->
      <span v-if="face" class="relative shrink-0" :class="face.dropped.length > 0 && 'mr-2'" :aria-label="describeRoll(roll)" role="img">
        <DieFaceView :sides="face.sides" :value="face.value" :tone="face.tone" :size="48" plain />
        <span v-if="face.dropped.length" class="absolute -right-3 -bottom-1.5 flex">
          <DieFaceView v-for="(value, i) in face.dropped" :key="i" :sides="face.sides" :value="value" tone="dropped" :size="24" data-testid="dropped-die" />
        </span>
      </span>
      <!-- Vários dados (2d6, 1d20+1d4): o desenho do primeiro dado, sem número, com "×N" no canto -->
      <span v-else-if="many" class="relative mr-2 shrink-0" aria-hidden="true" data-testid="many-dice">
        <DieFaceView :sides="many.sides" :value="0" label="" :size="48" plain />
        <span class="absolute -right-3 -bottom-1 rounded-full border border-line-strong bg-surface px-1.5 text-xs leading-5 font-bold text-fg tabular-nums">
          ×{{ many.count }}
        </span>
      </span>
      <span v-else class="flex size-12 shrink-0 items-center justify-center rounded-lg border-2 border-fg/70 text-fg" aria-hidden="true">
        <AppIcon name="dice" :size="24" />
      </span>
      <div class="min-w-0 flex-1">
        <p class="text-xs font-semibold text-fg-muted" data-testid="roll-label">
          {{ totalLabel
          }}<template v-if="modeLabel">
            · <span :class="test?.mode === 'VANTAGEM' ? 'text-success' : 'text-danger'" data-testid="roll-mode">{{ modeLabel }}</span></template
          ><template v-if="test?.effects?.length"> ({{ test.effects.join(', ') }})</template>
        </p>
        <div class="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <p class="text-3xl leading-none font-bold tabular-nums" :class="totalText">{{ roll.total }}</p>
          <!-- Teste de perícia/atributo: só o nível de sucesso pela regra do sistema da mesa
               (o valor e a tabela do teste saíram a pedido do autor: o chat mostra o dado e o resultado) -->
          <p
            v-if="test"
            class="inline-flex items-center rounded-md border px-2 py-0.5 text-sm font-bold"
            :class="[TONE_BOX[outcome.tone], TONE_TEXT[outcome.tone]]"
            data-testid="test-outcome"
          >
            {{ outcome.label }}
          </p>
        </div>
      </div>
    </div>

    <div v-if="compact || showDice" class="flex items-center gap-3" :class="!compact && 'mt-2'">
      <div class="min-w-0 flex-1">
        <p class="flex flex-wrap items-center gap-1" :aria-label="describeRoll(roll)">
          <template v-for="(term, i) in roll.terms" :key="i">
            <span v-if="i > 0 || term.sign < 0" class="px-0.5 font-semibold text-fg-muted" aria-hidden="true">{{ term.sign < 0 ? '−' : '+' }}</span>
            <template v-if="term.kind === 'dice'">
              <span
                v-for="(value, j) in term.rolls"
                :key="j"
                class="inline-flex min-w-6 items-center justify-center rounded-md border px-1 font-bold tabular-nums"
                :class="[compact ? 'h-7 min-w-7 text-sm' : 'h-6 text-xs', term.kept[j] ? dieClass(term.sides, value) : 'border-line text-fg-muted line-through']"
                :title="`d${term.sides}`"
                aria-hidden="true"
              >
                {{ value }}
              </span>
            </template>
            <span v-else class="font-bold text-fg" :class="compact ? 'text-sm' : 'text-xs'" aria-hidden="true">{{ term.value }}</span>
          </template>
        </p>
      </div>
      <span v-if="compact" class="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-lg border-2 px-2 text-lg font-bold tabular-nums" :class="totalClass">
        {{ roll.total }}
      </span>
    </div>
  </div>

  <!-- Habilidade: Centelha (e Brasa, se aprimorada) ou o Recurso do sistema gastos e o dano.
       Mensagens antigas tinham teste, e o dano só saía se ele desse certo. -->
  <div v-if="roll.skill" class="space-y-1.5" :class="{ 'mt-2': !skillWithoutTest }">
    <p v-if="roll.skill.sparkCost || roll.skill.upgraded || roll.skill.resource" class="flex flex-wrap gap-x-2 text-xs font-semibold">
      <span v-if="roll.skill.sparkCost" class="text-spark">−{{ roll.skill.sparkCost }} Centelha</span>
      <span v-if="roll.skill.resource" class="text-accent" data-testid="skill-resource">−{{ roll.skill.resource.cost }} {{ roll.skill.resource.label }}</span>
      <span v-if="roll.skill.upgraded" class="text-ember" data-testid="skill-upgraded">Aprimorada<template v-if="roll.skill.emberCost"> · −{{ roll.skill.emberCost }} Brasa</template></span>
    </p>
    <div v-if="skillDamage" class="rounded-md border border-line-strong bg-surface px-2.5 py-2" data-testid="skill-damage">
      <RollResultView :roll="skillDamage" :total-label="roll.skill.targetRoll === 'CURA' ? 'Cura' : 'Dano'" />
    </div>
    <p v-else-if="test && roll.skill.damageFormula" class="text-xs text-fg-muted">Sem dano: a habilidade falhou ({{ roll.skill.damageFormula }} não foi rolado).</p>
    <!-- Habilidade com alvos: o efeito que entrou neles (os nomes dos alvos estão no texto da mensagem) -->
    <p v-if="roll.skill.effect && effectLanded" class="flex items-center gap-1.5 text-xs font-semibold text-fg-muted" data-testid="skill-effect">
      <EffectBadge :effect="{ ...roll.skill.effect, perTurn: 0 }" size="xs" />
      {{ roll.skill.effect.name }} nos alvos
    </p>
  </div>

  <p v-else-if="natural && !roll.repeat?.length" class="mt-1 text-xs font-bold" :class="natural === 'critical' ? 'text-success' : 'text-danger'">
    {{ natural === 'critical' ? '20 natural!' : '1 natural…' }}
  </p>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import DieFaceView from './DieFaceView.vue'
import EffectBadge from './EffectBadge.vue'
import { describeRoll, naturalResult } from '@/domain/dice'
import { TEST_MODE_LABELS, TEST_OUTCOMES } from '@/domain/test-rules'
import type { RollResult } from '@/types/play.types'

const props = withDefaults(
  defineProps<{
    roll: RollResult
    /** Linha de uma rolagem repetida: total menor e sem repetir a fórmula. */
    compact?: boolean
    /** Nome do total ("Dano" no bloco da habilidade). */
    totalLabel?: string
  }>(),
  { totalLabel: 'Resultado' },
)
const natural = computed(() => naturalResult(props.roll))
const test = computed(() => props.roll.test ?? null)
/** Habilidade usada sem teste (desde 2026-12-10): a rolagem da mensagem é o dano. */
const skillWithoutTest = computed(() => Boolean(props.roll.skill) && !props.roll.test)
/** Dano da habilidade: a própria rolagem (sem teste) ou o `damage` das mensagens antigas. */
const skillDamage = computed<RollResult | null>(() => {
  if (!props.roll.skill) return null
  if (!skillWithoutTest.value) return props.roll.damage ?? null
  const { formula, terms, total } = props.roll
  return terms.length ? { formula, terms, total } : null
})
/** O efeito da habilidade entrou em pelo menos um alvo (vivo e com espaço para mais um efeito). */
const effectLanded = computed(() => props.roll.skill?.targets?.some((t) => !t.dead && !t.full) ?? false)
/** Sem nível (d20 + valor): o Mestre compara o total com a dificuldade. */
const UNDECIDED = { label: 'Compare com a dificuldade', tone: 'muted' } as const
const outcome = computed(() => (test.value?.outcome ? TEST_OUTCOMES[test.value.outcome] : UNDECIDED))

type Tone = (typeof TEST_OUTCOMES)[keyof typeof TEST_OUTCOMES]['tone']
const TONE_TEXT: Record<Tone, string> = {
  success: 'text-success',
  info: 'text-info',
  accent: 'text-accent',
  muted: 'text-fg-muted',
  danger: 'text-danger',
}
const TONE_BOX: Record<Tone, string> = {
  success: 'border-success/40 bg-success-soft',
  info: 'border-info/40 bg-info-soft',
  accent: 'border-accent/30 bg-accent-soft',
  muted: 'border-line bg-raised',
  danger: 'border-danger/40 bg-danger-soft',
}

/**
 * Dado desenhado ao lado do total: quando a rolagem tem um dado só que conta (1d20,
 * 2d20 com vantagem, 1d8+2). Com mais dados (2d6), um ícone de dados no lugar.
 */
const face = computed(() => {
  const dice = props.roll.terms.filter((t) => t.kind === 'dice')
  const term = dice.length === 1 ? dice[0] : null
  if (!term || term.kind !== 'dice') return null
  const kept = term.rolls.filter((_, i) => term.kept[i])
  if (kept.length !== 1) return null
  const value = kept[0]!
  const tone = value === term.sides ? ('critical' as const) : value === 1 ? ('fumble' as const) : null
  /** Os descartados (vantagem/desvantagem): desenhados pequenos e apagados ao lado. */
  const dropped = term.rolls.filter((_, i) => !term.kept[i])
  return { sides: term.sides, value, tone, dropped }
})
/** Vários dados que contam: o desenho do primeiro e quantos foram rolados ao todo. */
const many = computed(() => {
  const dice = props.roll.terms.filter((t) => t.kind === 'dice')
  const first = dice[0]
  if (!first || first.kind !== 'dice') return null
  return { sides: first.sides, count: dice.reduce((sum, t) => sum + (t.kind === 'dice' ? t.rolls.length : 0), 0) }
})
/** Os números de cada dado só aparecem quando dizem algo além do desenho (mais dados ou somas). */
const showDice = computed(() => !face.value || props.roll.terms.length > 1)
/** Vantagem ou Desvantagem do teste, ao lado de "Resultado". */
const modeLabel = computed(() => (test.value && test.value.mode !== 'NORMAL' ? TEST_MODE_LABELS[test.value.mode].label : null))

/** Cor do total grande: azul; crítico em verde e desastre em vermelho. */
const totalText = computed(() => {
  const o = test.value?.outcome
  if (o === 'CRITICO' || (!test.value && natural.value === 'critical')) return 'text-success'
  if (o === 'DESASTRE' || (!test.value && natural.value === 'fumble')) return 'text-danger'
  return 'text-accent'
})

const totalClass = computed(() => {
  const o = test.value?.outcome
  if (o === 'CRITICO' || (!test.value && natural.value === 'critical')) return 'border-success bg-success-soft text-success'
  if (o === 'DESASTRE' || (!test.value && natural.value === 'fumble')) return 'border-danger bg-danger-soft text-danger'
  return 'border-accent-bg bg-accent-soft text-fg'
})

function dieClass(sides: number, value: number) {
  if (value === sides) return 'border-success text-success'
  if (value === 1) return 'border-danger text-danger'
  return 'border-line-strong text-fg'
}
</script>
