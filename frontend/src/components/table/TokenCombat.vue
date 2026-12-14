<template>
  <!--
    Combate da peça (aba Combate da Ficha): dano/cura (o escudo absorve primeiro), escudo
    e efeitos. Desde 2026-12-13 (decisão do autor) qualquer pessoa da mesa dá dano, cura e
    efeitos em qualquer peça; o escudo continua com quem controla a peça. Os efeitos são
    ícones: a dica mostra "Nome - N turnos" e tocar abre os detalhes, com "Tirar".
  -->
  <div class="space-y-3">
    <!-- Morte: com a Vida em 0, o Mestre decide (vale só nesta mesa; desde 2026-12-14 fica aqui) -->
    <div
      v-if="token.dead || (isMaster && showHp && token.hp === 0)"
      class="flex items-center gap-2 rounded-lg border border-danger/40 bg-danger-soft p-2.5 text-sm text-fg"
      role="status"
      data-testid="token-death"
    >
      <AppIcon name="skull" :size="18" class="shrink-0 text-danger" />
      <p class="flex-1">
        <template v-if="token.dead">Morreu nesta sessão.</template>
        <template v-else>Sem Vida. Morreu?</template>
      </p>
      <template v-if="isMaster">
        <BaseButton v-if="token.dead" variant="secondary" size="sm" :disabled="busy" @click="$emit('death', false)">Reviver</BaseButton>
        <BaseButton v-else variant="danger" size="sm" :disabled="busy" @click="$emit('death', true)">Morreu</BaseButton>
      </template>
    </div>

    <!-- Peça morta: sem dano, cura nem escudo até o Mestre reviver -->
    <div v-if="canHit" class="vtt-card space-y-3 p-2.5">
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
          data-testid="hit-amount"
        />
        <BaseButton type="submit" variant="danger" size="sm" :disabled="value === null || busy" title="O escudo absorve primeiro">
          <AppIcon name="swords" :size="14" /> Dano
        </BaseButton>
        <BaseButton variant="secondary" size="sm" :disabled="value === null || busy" data-testid="hit-heal" @click="hit('CURA')">
          <AppIcon name="heart" :size="14" /> Cura
        </BaseButton>
      </form>

      <div v-if="canControl && showHp" class="flex items-center gap-2" data-testid="shield-row">
        <AppIcon name="shield" :size="18" class="shrink-0 text-shield" />
        <span class="flex-1 text-sm font-semibold text-fg">Escudo</span>
        <button type="button" class="vtt-step" aria-label="Diminuir escudo" :disabled="token.shield <= 0" @click="setShield(token.shield - 1)">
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
        <button type="button" class="vtt-step" aria-label="Aumentar escudo" @click="setShield(token.shield + 1)">
          <AppIcon name="plus" :size="16" />
        </button>
      </div>
    </div>

    <section aria-label="Efeitos">
      <div class="mb-2 flex items-center justify-between">
        <h3 class="vtt-label">Efeitos</h3>
        <button
          v-if="!adding && token.effects.length < EFFECT_LIMITS.perToken"
          type="button"
          class="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-sm font-semibold text-accent hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
          data-testid="effect-add"
          @click="startAdding"
        >
          <AppIcon name="plus" :size="14" /> Efeito
        </button>
      </div>

      <p v-if="!token.effects.length && !adding" class="text-sm text-fg-muted">Nenhum efeito.</p>
      <!-- Um ícone por efeito; tocar abre os detalhes -->
      <EffectList
        v-else-if="token.effects.length"
        :effects="token.effects"
        interactive
        :selected-id="openId"
        :controls="detailsId"
        @select="(id) => (openId = openId === id ? null : id)"
      />

      <!-- Detalhes do efeito tocado: o que ele faz e "Tirar" -->
      <div v-if="openEffect" :id="detailsId" class="vtt-card mt-2 flex items-start gap-3 p-2.5" data-testid="effect-details">
        <EffectBadge :effect="openEffect" size="sm" />
        <div class="min-w-0 flex-1">
          <p class="font-semibold text-fg">
            {{ openEffect.name }}
            <span class="text-xs font-semibold" :class="openEffect.kind === 'BUFF' ? 'text-success' : 'text-danger'">· {{ EFFECT_KIND_LABELS[openEffect.kind] }}</span>
          </p>
          <ul class="mt-0.5 text-sm text-fg-muted">
            <li v-for="line in effectDetails(openEffect)" :key="line">{{ line }}</li>
            <li v-if="!openEffect.turns">Até alguém tirar</li>
          </ul>
        </div>
        <BaseButton variant="danger-ghost" size="sm" :disabled="busy" @click="remove(openEffect.id)">
          <AppIcon name="x" :size="14" /> Tirar
        </BaseButton>
      </div>

      <!-- Efeito novo: um ícone pronto (traz o nome e o tipo) e os números de quem põe -->
      <form v-if="adding" class="vtt-card mt-2 space-y-3 p-2.5" aria-label="Novo efeito" @submit.prevent="submit">
        <div>
          <p class="vtt-label mb-1.5">Ícone</p>
          <div class="grid grid-cols-6 gap-1.5" role="group" aria-label="Ícone do efeito">
            <button
              v-for="(p, i) in EFFECT_PRESETS"
              :key="p.id"
              type="button"
              class="flex justify-center rounded-full focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
              :class="form.icon === p.id ? 'ring-2 ring-accent' : 'opacity-80 hover:opacity-100'"
              :aria-pressed="form.icon === p.id"
              :aria-label="p.name"
              :data-tip="p.name"
              :data-tip-start="i % 6 === 0 || undefined"
              :data-tip-end="i % 6 === 5 || undefined"
              :data-testid="`effect-icon-${p.id}`"
              @click="form = pickPreset(form, p.id)"
            >
              <EffectBadge :effect="{ name: p.name, kind: p.kind, icon: p.id, perTurn: 0 }" size="sm" />
            </button>
          </div>
        </div>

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

        <!-- Na batalha: duração em turnos do alvo e dano/cura no começo de cada turno dele -->
        <BaseInput v-model="turnsText" type="number" label="Duração (turnos)" placeholder="Até tirar" :min="1" :max="EFFECT_LIMITS.turns" />
        <div class="grid grid-cols-2 gap-2">
          <BaseSelect v-model="turnKind" label="Por turno" :options="turnOptions" />
          <BaseInput v-if="turnKind" v-model="turnAmount" type="number" label="Quanto" :min="1" :max="EFFECT_LIMITS.perTurn" />
        </div>
        <BaseSwitch
          v-model="form.skipTurn"
          :label="SKIP_TURN_LABEL"
          hint="Na batalha, a peça pula o turno enquanto o efeito durar."
          testid="effect-skip-turn"
        />

        <!-- O que é raro fica guardado: mudar os máximos e a vantagem nos testes -->
        <details class="rounded-md border border-line" data-testid="effect-more">
          <summary class="cursor-pointer px-2.5 py-1.5 text-sm font-semibold text-fg-muted hover:text-fg">Mais opções</summary>
          <div class="space-y-2 px-2.5 pb-2.5">
            <div class="grid gap-2" :class="hasSpark ? 'grid-cols-2' : 'grid-cols-1'">
              <BaseInput v-model="form.maxHp" type="number" label="Vida máx. (±)" :min="-EFFECT_LIMITS.modifier" :max="EFFECT_LIMITS.modifier" />
              <BaseInput v-if="hasSpark" v-model="form.maxSpark" type="number" label="Centelha máx. (±)" :min="-EFFECT_LIMITS.modifier" :max="EFFECT_LIMITS.modifier" />
            </div>
            <BaseSelect v-model="testChoice" label="Testes" :options="testOptions" />
          </div>
        </details>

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
import { computed, ref, useId } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseSwitch from '@/components/ui/BaseSwitch.vue'
import EffectBadge from './EffectBadge.vue'
import EffectList from './EffectList.vue'
import {
  EFFECT_KIND_LABELS,
  EFFECT_LIMITS,
  EFFECT_PRESETS,
  EFFECT_TEST_LABELS,
  SKIP_TURN_LABEL,
  effectDetails,
  effectError,
  effectPayload,
  emptyEffect,
  hitAmount,
  pickPreset,
} from '@/domain/token-effects'
import type { BoardToken, EffectInput, TokenHitInput } from '@/types/table.types'

const props = defineProps<{
  token: BoardToken
  /** Quem controla a peça (o dono ou o Mestre): só ele mexe no escudo. */
  canControl: boolean
  /** A Vida da peça é visível para quem olha (criaturas e NPCs: só o Mestre). */
  showHp: boolean
  /** O Mestre decide se a peça sem Vida morreu. */
  isMaster?: boolean
  busy?: boolean
}>()
const emit = defineEmits<{
  /** (Mestre) Morreu (`true`) ou voltou à vida (`false`). */
  death: [dead: boolean]
  hit: [input: TokenHitInput]
  shield: [value: number]
  'add-effect': [input: EffectInput]
  'remove-effect': [id: string]
}>()

// ── Dano / cura: qualquer pessoa da mesa (com a Vida escondida, também: o servidor aplica) ──
const canHit = computed(() => !props.token.dead && (props.token.maxHp > 0 || !props.showHp))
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

// ── Efeitos na peça ──
const detailsId = useId()
const openId = ref<string | null>(null)
const openEffect = computed(() => props.token.effects.find((e) => e.id === openId.value) ?? null)

function remove(id: string) {
  emit('remove-effect', id)
  openId.value = null
}

// ── Efeito novo ──
/** Criaturas não têm Centelha. */
const hasSpark = computed(() => props.token.maxSpark !== null)
const adding = ref(false)
const form = ref<EffectInput>(emptyEffect())
const error = ref<string | null>(null)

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
  error.value = null
  openId.value = null
  adding.value = true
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
