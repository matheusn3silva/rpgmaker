<template>
  <!-- Rolagem repetida (3#1d20+3): uma linha por resultado, numeradas -->
  <template v-if="roll.repeat?.length">
    <p class="mb-1.5 text-xs text-fg-muted">{{ roll.formula }} · {{ roll.repeat.length }} rolagens</p>
    <ol class="space-y-1.5" :aria-label="describeRoll(roll)" data-testid="roll-repeat">
      <li v-for="(r, i) in roll.repeat" :key="i" class="flex items-start gap-2">
        <span class="mt-1 w-5 shrink-0 text-right text-sm font-semibold text-fg-muted tabular-nums" aria-hidden="true">{{ i + 1 }}.</span>
        <div class="min-w-0 flex-1"><RollResultView :roll="r" compact /></div>
      </li>
    </ol>
  </template>

  <!-- Resultado de uma rolagem: dados (os descartados riscados) e o total em destaque.
       Habilidade sem teste: a rolagem é o dano e aparece no bloco da habilidade, embaixo. -->
  <div v-else-if="!skillWithoutTest" class="flex items-center gap-3">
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
      <p v-if="!compact" class="mt-1 text-xs text-fg-muted">
        {{ roll.formula }}
        <template v-if="test && test.mode !== 'NORMAL'"> · {{ TEST_MODE_LABELS[test.mode].label }}</template>
        <template v-if="test?.effects?.length"> · efeitos: {{ test.effects.join(', ') }}</template>
      </p>
    </div>
    <span
      class="flex shrink-0 items-center justify-center rounded-lg border-2 px-2 font-display font-bold tabular-nums"
      :class="[totalClass, compact ? 'h-9 min-w-9 text-lg' : 'h-12 min-w-12 text-2xl']"
    >
      {{ roll.total }}
    </span>
  </div>

  <!-- Teste de perícia/atributo: nível de sucesso pela regra do sistema da mesa -->
  <div v-if="test" class="mt-2 rounded-md border px-2.5 py-1.5" :class="TONE_BOX[outcome.tone]">
    <p class="font-display text-sm font-bold" :class="TONE_TEXT[outcome.tone]" data-testid="test-outcome">{{ outcome.label }}</p>
    <p class="text-xs text-fg-muted">
      {{ test.name }} {{ test.value }} · {{ describeTest(test.rule, test.value, { kind: test.kind, attribute: test.attribute }) }}
    </p>
  </div>
  <!-- Habilidade: Centelha (e Brasa, se aprimorada) ou o Recurso do sistema gastos e o dano.
       Mensagens antigas tinham teste, e o dano só saía se ele desse certo. -->
  <div v-if="roll.skill" class="space-y-1.5" :class="{ 'mt-2': !skillWithoutTest }">
    <p v-if="roll.skill.sparkCost || roll.skill.upgraded || roll.skill.resource" class="flex flex-wrap gap-x-2 text-xs font-semibold">
      <span v-if="roll.skill.sparkCost" class="text-spark">−{{ roll.skill.sparkCost }} Centelha</span>
      <span v-if="roll.skill.resource" class="text-accent" data-testid="skill-resource">−{{ roll.skill.resource.cost }} {{ roll.skill.resource.label }}</span>
      <span v-if="roll.skill.upgraded" class="text-ember" data-testid="skill-upgraded">Aprimorada<template v-if="roll.skill.emberCost"> · −{{ roll.skill.emberCost }} Brasa</template></span>
    </p>
    <div v-if="skillDamage" class="rounded-md border border-line-strong bg-raised px-2.5 py-1.5" data-testid="skill-damage">
      <p class="mb-1 text-xs font-semibold text-fg-muted">Dano</p>
      <RollResultView :roll="skillDamage" />
    </div>
    <p v-else-if="test && roll.skill.damageFormula" class="text-xs text-fg-muted">Sem dano: a habilidade falhou ({{ roll.skill.damageFormula }} não foi rolado).</p>
  </div>

  <p v-else-if="natural && !roll.repeat?.length" class="mt-1 text-xs font-bold" :class="natural === 'critical' ? 'text-success' : 'text-danger'">
    {{ natural === 'critical' ? '20 natural!' : '1 natural…' }}
  </p>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { describeRoll, naturalResult } from '@/domain/dice'
import { describeTest, TEST_MODE_LABELS, TEST_OUTCOMES } from '@/domain/test-rules'
import type { RollResult } from '@/types/play.types'

const props = defineProps<{
  roll: RollResult
  /** Linha de uma rolagem repetida: total menor e sem repetir a fórmula. */
  compact?: boolean
}>()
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
