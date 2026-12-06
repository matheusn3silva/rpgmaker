<template>
  <!-- Combate da peça: dano/cura (o escudo absorve primeiro), escudo e efeitos (buffs/debuffs) -->
  <div class="space-y-3">
    <!-- Peça morta: sem dano, cura nem escudo até o Mestre reviver -->
    <template v-if="canControl && showHp && !token.dead">
      <form class="flex items-center gap-2" aria-label="Dano ou cura" @submit.prevent="hit('DANO')">
        <input
          v-model="amount"
          type="number"
          inputmode="numeric"
          min="1"
          :max="EFFECT_LIMITS.amount"
          placeholder="0"
          class="w-20 rounded-md border border-line bg-surface px-2 py-1 text-center text-base text-fg tabular-nums focus:border-accent focus:outline-none sm:text-sm"
          aria-label="Quantos pontos de dano ou cura"
        />
        <BaseButton type="submit" variant="danger" size="sm" :disabled="value === null || busy" title="O escudo absorve primeiro">
          <AppIcon name="swords" :size="14" /> Dano
        </BaseButton>
        <BaseButton variant="secondary" size="sm" :disabled="value === null || busy" @click="hit('CURA')">
          <AppIcon name="heart" :size="14" /> Cura
        </BaseButton>
      </form>

      <div class="flex items-center gap-2">
        <AppIcon name="shield" :size="18" class="shrink-0 text-shield" />
        <span class="flex-1 text-sm font-semibold text-fg">Escudo</span>
        <button type="button" :class="stepButton" aria-label="Diminuir escudo" :disabled="token.shield <= 0" @click="setShield(token.shield - 1)">
          <AppIcon name="minus" :size="16" />
        </button>
        <input
          type="number"
          inputmode="numeric"
          min="0"
          :max="EFFECT_LIMITS.amount"
          :value="token.shield"
          class="w-16 rounded-md border border-line bg-surface px-2 py-1 text-center text-base text-fg tabular-nums focus:border-accent focus:outline-none"
          aria-label="Escudo atual"
          @change="onShieldTyped"
        />
        <button type="button" :class="stepButton" aria-label="Aumentar escudo" @click="setShield(token.shield + 1)">
          <AppIcon name="plus" :size="16" />
        </button>
      </div>
    </template>

    <section v-if="canControl || token.effects.length" aria-label="Efeitos">
      <div class="mb-1.5 flex items-center justify-between">
        <h3 class="text-sm font-semibold text-fg">Efeitos</h3>
        <button
          v-if="canControl && !adding && token.effects.length < EFFECT_LIMITS.perToken"
          type="button"
          class="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-sm font-semibold text-accent hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
          @click="startAdding"
        >
          <AppIcon name="plus" :size="14" /> Efeito
        </button>
      </div>

      <p v-if="!token.effects.length && !adding" class="text-sm text-fg-muted">Nenhum efeito.</p>
      <ul v-else-if="token.effects.length" class="flex flex-wrap gap-1.5">
        <li
          v-for="effect in token.effects"
          :key="effect.id"
          class="flex items-center gap-1 rounded-full border py-0.5 pr-1 pl-2.5 text-sm font-semibold"
          :class="effect.kind === 'BUFF' ? 'border-success/40 bg-success-soft text-success' : 'border-danger/40 bg-danger-soft text-danger'"
          :title="effectSummary(effect) || undefined"
        >
          <span>{{ effect.name }}</span>
          <span v-if="effectSummary(effect)" class="text-xs font-normal">({{ effectSummary(effect) }})</span>
          <button
            v-if="canControl"
            type="button"
            class="rounded-full p-0.5 hover:bg-surface focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
            :aria-label="`Tirar o efeito ${effect.name}`"
            :disabled="busy"
            @click="$emit('remove-effect', effect.id)"
          >
            <AppIcon name="x" :size="14" />
          </button>
          <span v-else class="pr-1.5" />
        </li>
      </ul>

      <!-- Efeito novo: um modelo pronto ou do zero -->
      <form v-if="adding" class="mt-2 space-y-2 rounded-lg border border-line bg-raised p-2.5" aria-label="Novo efeito" @submit.prevent="submit">
        <BaseSelect v-model="preset" label="Modelo" :options="presetOptions" @update:model-value="applyPreset" />
        <BaseInput v-model="form.name" label="Nome" :maxlength="EFFECT_LIMITS.name" required />
        <div class="grid grid-cols-2 gap-1" role="radiogroup" aria-label="Tipo do efeito">
          <button
            v-for="kind in (['BUFF', 'DEBUFF'] as const)"
            :key="kind"
            type="button"
            role="radio"
            :aria-checked="form.kind === kind"
            class="rounded-md px-2 py-1.5 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
            :class="form.kind === kind ? 'bg-accent-bg text-on-accent' : 'bg-surface text-fg-muted hover:text-fg'"
            @click="form.kind = kind"
          >
            {{ EFFECT_KIND_LABELS[kind] }}
          </button>
        </div>
        <div class="grid gap-2" :class="hasSpark ? 'grid-cols-2' : 'grid-cols-1'">
          <BaseInput v-model="form.maxHp" type="number" label="Vida máx. (±)" :min="-EFFECT_LIMITS.modifier" :max="EFFECT_LIMITS.modifier" />
          <BaseInput v-if="hasSpark" v-model="form.maxSpark" type="number" label="Centelha máx. (±)" :min="-EFFECT_LIMITS.modifier" :max="EFFECT_LIMITS.modifier" />
        </div>
        <BaseSelect v-model="testChoice" label="Testes" :options="testOptions" />
        <!-- Na batalha: dano/cura no começo de cada turno do alvo e duração em turnos -->
        <div class="grid grid-cols-2 gap-2">
          <BaseSelect v-model="turnKind" label="Por turno" :options="turnOptions" />
          <BaseInput v-if="turnKind" v-model="turnAmount" type="number" label="Quanto" :min="1" :max="EFFECT_LIMITS.perTurn" />
        </div>
        <BaseInput v-model="turnsText" type="number" label="Duração (turnos)" placeholder="Até tirar" :min="1" :max="EFFECT_LIMITS.turns" />
        <p v-if="error" class="text-sm text-danger" role="alert">{{ error }}</p>
        <div class="flex justify-end gap-2">
          <BaseButton variant="ghost" size="sm" @click="adding = false">Cancelar</BaseButton>
          <BaseButton type="submit" size="sm" :disabled="busy">Pôr efeito</BaseButton>
        </div>
      </form>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import {
  EFFECT_KIND_LABELS,
  EFFECT_LIMITS,
  EFFECT_PRESETS,
  EFFECT_TEST_LABELS,
  effectError,
  effectPayload,
  effectSummary,
  emptyEffect,
  hitAmount,
} from '@/domain/token-effects'
import type { BoardToken, EffectInput, TokenHitInput } from '@/types/table.types'

const props = defineProps<{
  token: BoardToken
  canControl: boolean
  /** A Vida da peça é visível para quem olha (criaturas: só o Mestre). */
  showHp: boolean
  busy?: boolean
}>()
const emit = defineEmits<{
  hit: [input: TokenHitInput]
  shield: [value: number]
  'add-effect': [input: EffectInput]
  'remove-effect': [id: string]
}>()

const stepButton =
  'flex size-8 shrink-0 items-center justify-center rounded-md border border-line text-fg-muted hover:bg-raised hover:text-fg ' +
  'disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none'

// ── Dano / cura ──
const amount = ref<number | string>('')
const value = computed(() => hitAmount(amount.value))

function hit(kind: TokenHitInput['kind']) {
  if (value.value === null) return
  emit('hit', { kind, amount: value.value })
  amount.value = ''
}

// ── Escudo ──
function setShield(next: number) {
  const shield = Math.min(Math.max(Math.round(next), 0), EFFECT_LIMITS.amount)
  if (Number.isFinite(shield) && shield !== props.token.shield) emit('shield', shield)
}

function onShieldTyped(event: Event) {
  const input = event.target as HTMLInputElement
  const typed = Number(input.value)
  if (Number.isFinite(typed)) setShield(typed)
  input.value = String(props.token.shield)
}

// ── Efeito novo ──
/** Criaturas não têm Centelha. */
const hasSpark = computed(() => props.token.maxSpark !== null)
const adding = ref(false)
const form = ref<EffectInput>(emptyEffect())
const preset = ref('')
const error = ref<string | null>(null)

const presetOptions = computed(() => [
  { value: '', label: 'Personalizado' },
  ...EFFECT_PRESETS.map((p) => ({ value: p.name, label: `${p.name}${effectSummary(p) ? ` (${effectSummary(p)})` : ''}` })),
])

const testOptions = [
  { value: '', label: 'Sem mudança' },
  { value: 'VANTAGEM', label: EFFECT_TEST_LABELS.VANTAGEM },
  { value: 'DESVANTAGEM', label: EFFECT_TEST_LABELS.DESVANTAGEM },
]

const turnOptions = [
  { value: '', label: 'Nada' },
  { value: 'DANO', label: 'Dano' },
  { value: 'CURA', label: 'Cura' },
]

/** Por turno: o formulário guarda um número só (negativo = dano, positivo = cura). */
const turnKind = computed({
  get: () => (form.value.perTurn < 0 ? 'DANO' : form.value.perTurn > 0 ? 'CURA' : ''),
  set: (kind: string) => {
    const amount = Math.abs(form.value.perTurn) || 1
    form.value.perTurn = kind === 'DANO' ? -amount : kind === 'CURA' ? amount : 0
  },
})
const turnAmount = computed({
  get: () => Math.abs(form.value.perTurn),
  set: (value: number | string) => {
    const amount = Math.abs(Math.round(Number(value))) || 0
    form.value.perTurn = form.value.perTurn < 0 ? -amount : amount
  },
})
/** Duração: vazio (o campo devolve 0) = até alguém tirar. */
const turnsText = computed({
  get: () => (form.value.turns === null ? '' : form.value.turns),
  set: (value: number | string) => (form.value.turns = String(value).trim() === '' || Number(value) === 0 ? null : Number(value)),
})

/** O select trabalha com texto; o formulário guarda `null` para "sem mudança". */
const testChoice = computed({
  get: () => form.value.test ?? '',
  set: (v: string) => (form.value.test = v === 'VANTAGEM' || v === 'DESVANTAGEM' ? v : null),
})

function startAdding() {
  form.value = emptyEffect()
  preset.value = ''
  error.value = null
  adding.value = true
}

function applyPreset(name: string) {
  const found = EFFECT_PRESETS.find((p) => p.name === name)
  form.value = found ? { ...found } : emptyEffect()
  error.value = null
}

function submit() {
  const input = {
    ...form.value,
    maxHp: Number(form.value.maxHp) || 0,
    maxSpark: Number(form.value.maxSpark) || 0,
    perTurn: Number(form.value.perTurn) || 0,
    turns: form.value.turns === null ? null : Number(form.value.turns),
  }
  error.value = effectError(input)
  if (error.value) return
  emit('add-effect', effectPayload(input, hasSpark.value))
  adding.value = false
}
</script>
