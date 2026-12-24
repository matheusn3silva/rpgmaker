<template>
  <!--
    Combate da peça (aba Combate da Ficha): dano/cura (a Defesa do tipo desconta, depois o escudo
    absorve), escudo e efeitos. Desde 2026-12-13 (decisão do autor) qualquer pessoa da mesa dá dano, cura e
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

    <!--
      Batalha (Mestre; desde 2026-12-24 o painel Batalha saiu): tirar a peça da fila ou pôr uma que
      chegou depois (ela rola a iniciativa para entrar). A ordem muda arrastando os retratos na Vida.
    -->
    <div v-if="battle" class="vtt-card flex items-center gap-2 p-2.5 text-sm" data-testid="token-battle">
      <AppIcon name="swords" :size="18" class="shrink-0 text-accent" />
      <p class="flex-1 font-semibold text-fg">{{ battle === 'in' ? 'Na batalha' : 'Fora da batalha' }}</p>
      <BaseButton
        :variant="battle === 'in' ? 'danger-ghost' : 'secondary'"
        size="sm"
        :disabled="busy"
        data-testid="token-battle-toggle"
        @click="$emit('battle', battle !== 'in')"
      >
        {{ battle === 'in' ? 'Tirar da batalha' : 'Pôr na batalha' }}
      </BaseButton>
    </div>

    <!-- Peça morta: sem dano, cura nem escudo até o Mestre reviver -->
    <div v-if="canHit" class="vtt-card space-y-3 p-2.5">
      <!-- Personagens não têm Defesa: o tipo do dano só aparece em criaturas e NPCs -->
      <HitControls :busy="busy" :show-type="!token.character" @hit="(input) => $emit('hit', input)" />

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
        <EffectForm v-model="form" :has-spark="hasSpark" />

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
import EffectBadge from './EffectBadge.vue'
import EffectForm from './EffectForm.vue'
import EffectList from './EffectList.vue'
import HitControls from './HitControls.vue'
import {
  EFFECT_KIND_LABELS,
  EFFECT_LIMITS,
  effectDetails,
  effectError,
  effectFromForm,
  effectPayload,
  emptyEffect,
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
  /** (Mestre, com uma batalha na cena) A peça está na fila ou fora dela; `null` = sem batalha. */
  battle?: 'in' | 'out' | null
  busy?: boolean
}>()
const emit = defineEmits<{
  /** (Mestre) Morreu (`true`) ou voltou à vida (`false`). */
  death: [dead: boolean]
  /** (Mestre) Pôr na batalha (`true`) ou tirar dela (`false`). */
  battle: [join: boolean]
  hit: [input: TokenHitInput]
  shield: [value: number]
  'add-effect': [input: EffectInput]
  'remove-effect': [id: string]
}>()

// ── Dano / cura: qualquer pessoa da mesa (com a Vida escondida, também: o servidor aplica) ──
const canHit = computed(() => !props.token.dead && (props.token.maxHp > 0 || !props.showHp))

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

function startAdding() {
  form.value = emptyEffect()
  error.value = null
  openId.value = null
  adding.value = true
}

function submit() {
  const input = effectFromForm(form.value)
  error.value = effectError(input)
  if (error.value) return
  emit('add-effect', effectPayload(input, hasSpark.value))
  adding.value = false
}
</script>
