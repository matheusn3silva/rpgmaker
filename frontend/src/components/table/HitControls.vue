<template>
  <!--
    Dano e cura (pedido do autor em 2026-12-24: "deixe mais dinâmica"): o número com − e +, os
    atalhos 1, 2, 5 e 10, o tipo do dano (qual Defesa desconta: Física, Sobrenatural ou Ignora) e
    os botões Dano e Curar. Usado na aba Combate (uma peça) e na barra de dano e cura (várias).
  -->
  <form class="flex flex-wrap items-center gap-1.5" aria-label="Dano ou cura" @submit.prevent="hit('DANO')">
    <div class="flex items-center gap-1">
      <button type="button" class="vtt-step" aria-label="Menos 1" :disabled="(value ?? 0) <= 1" @click="step(-1)">
        <AppIcon name="minus" :size="14" />
      </button>
      <input
        v-model="amount"
        type="number"
        inputmode="numeric"
        min="1"
        :max="EFFECT_LIMITS.amount"
        placeholder="0"
        class="w-14 rounded-md border border-line bg-surface px-1.5 py-1 text-center text-base text-fg tabular-nums focus:border-accent focus:outline-none sm:text-sm"
        aria-label="Quantos pontos de dano ou cura"
        data-testid="hit-amount"
      />
      <button type="button" class="vtt-step" aria-label="Mais 1" @click="step(1)">
        <AppIcon name="plus" :size="14" />
      </button>
    </div>
    <div class="flex items-center gap-1" role="group" aria-label="Atalhos">
      <button
        v-for="n in HIT_SHORTCUTS"
        :key="n"
        type="button"
        class="min-w-8 rounded-md border px-1.5 py-1 text-xs font-semibold tabular-nums focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        :class="value === n ? 'border-accent bg-accent-soft text-accent' : 'border-line text-fg-muted hover:border-line-strong hover:text-fg'"
        :aria-pressed="value === n"
        :data-testid="`hit-shortcut-${n}`"
        @click="amount = n"
      >
        {{ n }}
      </button>
    </div>
    <!-- Tipo do dano: só faz diferença em criaturas e NPCs (os personagens não têm Defesa) -->
    <div v-if="showType" class="flex items-center gap-1" role="radiogroup" aria-label="Tipo do dano" data-testid="hit-damage-type">
      <button
        v-for="type in DAMAGE_TYPES"
        :key="type"
        type="button"
        role="radio"
        class="rounded-md border px-2 py-1 text-xs font-semibold focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        :class="damageType === type ? 'border-accent bg-accent-soft text-accent' : 'border-line text-fg-muted hover:border-line-strong hover:text-fg'"
        :aria-checked="damageType === type"
        :data-tip="DAMAGE_TYPE_INFO[type].hint"
        :data-testid="`hit-type-${type}`"
        @click="damageType = type"
      >
        {{ DAMAGE_TYPE_INFO[type].short }}
      </button>
    </div>
    <div class="flex items-center gap-1.5">
      <BaseButton type="submit" variant="danger" size="sm" :disabled="value === null || busy || disabled" data-testid="hit-damage">
        <AppIcon name="swords" :size="14" /> Dano
      </BaseButton>
      <BaseButton variant="secondary" size="sm" :disabled="value === null || busy || disabled" data-testid="hit-heal" @click="hit('CURA')">
        <AppIcon name="heart" :size="14" /> Curar
      </BaseButton>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { DAMAGE_TYPE_INFO, DAMAGE_TYPES, DEFAULT_DAMAGE_TYPE, type DamageType } from '@/domain/damage-defense'
import { EFFECT_LIMITS, hitAmount } from '@/domain/token-effects'
import type { TokenHitInput } from '@/types/table.types'

withDefaults(
  defineProps<{
    busy?: boolean
    /** Sem peça escolhida (barra de dano e cura): os botões ficam desligados. */
    disabled?: boolean
    /** Mostra o tipo do dano (Física, Sobrenatural ou Ignora). */
    showType?: boolean
  }>(),
  { busy: false, disabled: false, showType: true },
)
const emit = defineEmits<{ hit: [input: TokenHitInput] }>()

const HIT_SHORTCUTS = [1, 2, 5, 10] as const

const amount = ref<number | string>('')
const value = computed(() => hitAmount(amount.value))
/** O tipo fica escolhido entre um golpe e outro (o mais comum é repetir). */
const damageType = ref<DamageType>(DEFAULT_DAMAGE_TYPE)

function step(delta: number) {
  amount.value = Math.min(Math.max((value.value ?? 0) + delta, 1), EFFECT_LIMITS.amount)
}

function hit(kind: TokenHitInput['kind']) {
  if (value.value === null) return
  emit('hit', kind === 'DANO' ? { kind, amount: value.value, damageType: damageType.value } : { kind, amount: value.value })
  amount.value = ''
}
</script>
