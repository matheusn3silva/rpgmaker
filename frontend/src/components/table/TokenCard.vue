<template>
  <!-- Peça selecionada: retrato, Vida/Centelha e ações -->
  <section
    class="pointer-events-auto max-h-[75dvh] w-full overflow-y-auto overscroll-contain rounded-xl border border-line bg-surface p-3 shadow-xl sm:w-80"
    :aria-label="`Peça: ${token.name}`"
  >
    <div class="mb-3 flex items-center gap-3">
      <CharacterAvatar
        v-if="token.character"
        :src="token.character.photoUrl"
        :name="token.name"
        :archetype="token.character.class.archetype"
        size="sm"
      />
      <CreatureImage v-else :src="token.creature?.imageUrl" :name="token.name" :icon-size="20" class="size-11 shrink-0" />
      <div class="min-w-0 flex-1">
        <p class="truncate font-semibold text-fg">{{ token.name }}</p>
        <p class="truncate text-sm text-fg-muted">
          <template v-if="token.character">{{ token.character.kind === 'NPC' ? 'NPC · ' : '' }}{{ token.character.class.name }} · Grau {{ token.character.level }} · {{ ownerName }}</template>
          <template v-else>{{ token.creature ? 'Criatura do bestiário' : 'Criatura do Mestre' }}</template>
        </p>
      </div>
      <button
        type="button"
        class="self-start rounded-md p-1.5 text-fg-muted hover:bg-raised hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        aria-label="Fechar"
        @click="$emit('close')"
      >
        <AppIcon name="x" :size="18" />
      </button>
    </div>

    <div v-if="showHp" class="space-y-3">
      <ResourceBar
        label="Vida"
        kind="hp"
        :value="token.hp"
        :max="token.maxHp"
        :shield="token.shield"
        :editable="canControl"
        @change="$emit('update', { hp: $event })"
      />
      <ResourceBar
        v-if="token.spark !== null && token.maxSpark !== null"
        label="Centelha"
        kind="spark"
        :value="token.spark"
        :max="token.maxSpark"
        :editable="canControl"
        @change="$emit('update', { spark: $event })"
      />
      <ResourceBar
        v-if="token.embers !== null && token.maxEmbers !== null && token.maxEmbers > 0"
        label="Brasa"
        kind="embers"
        :value="token.embers"
        :max="token.maxEmbers"
        :editable="canControl"
        @change="$emit('update', { embers: $event })"
      />
    </div>

    <!-- Combate: dano/cura, escudo e efeitos (os efeitos todos veem; mexe quem controla a peça) -->
    <details v-if="canControl || token.effects.length" class="mt-3 rounded-lg border border-line" open>
      <summary class="cursor-pointer px-3 py-1.5 text-sm font-semibold text-fg-muted hover:text-fg">
        Combate<template v-if="token.effects.length"> · {{ token.effects.length }} {{ token.effects.length === 1 ? 'efeito' : 'efeitos' }}</template>
      </summary>
      <div class="px-3 pb-3">
        <TokenCombat
          :token="token"
          :can-control="canControl"
          :show-hp="showHp"
          :busy="busy"
          @hit="(input) => $emit('hit', input)"
          @shield="(shield) => $emit('update', { shield })"
          @add-effect="(input) => $emit('add-effect', input)"
          @remove-effect="(id) => $emit('remove-effect', id)"
        />
      </div>
    </details>

    <!-- Ficha do bestiário: só o Mestre recebe -->
    <details v-if="creature" class="mt-3 rounded-lg border border-line" open>
      <summary class="cursor-pointer px-3 py-1.5 text-sm font-semibold text-fg-muted hover:text-fg">Ficha</summary>
      <div class="max-h-[40dvh] overflow-y-auto overscroll-contain px-3 pb-3">
        <CreatureSheetView
          :creature="creature"
          :token="token"
          :busy="busy"
          @attack="(a) => $emit('attack', a)"
          @ability="(a) => $emit('ability', a)"
          @reset-pulses="$emit('update', { pulsesUsed: 0, emberPulsesUsed: 0 })"
        />
      </div>
    </details>

    <div class="mt-3 flex flex-wrap gap-2">
      <BaseButton variant="secondary" size="sm" @click="$emit('center')"><AppIcon name="locate" :size="14" /> Centralizar</BaseButton>
      <BaseButton v-if="token.character && isMine" variant="secondary" size="sm" :to="`/characters/${token.character.id}`">
        <AppIcon name="scroll" :size="14" /> Ficha
      </BaseButton>
      <BaseButton v-if="!token.character && canControl" variant="secondary" size="sm" title="Colocar mais uma igual ao lado" @click="$emit('duplicate')">
        <AppIcon name="copy" :size="14" /> Duplicar
      </BaseButton>
      <BaseButton v-if="canControl" variant="danger-ghost" size="sm" class="ml-auto" @click="$emit('remove')">
        <AppIcon name="trash" :size="14" /> Tirar da mesa
      </BaseButton>
    </div>
  </section>
</template>

<script setup lang="ts">
import CreatureImage from '@/components/bestiary/CreatureImage.vue'
import CharacterAvatar from '@/components/character/CharacterAvatar.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import CreatureSheetView from './CreatureSheetView.vue'
import ResourceBar from './ResourceBar.vue'
import TokenCombat from './TokenCombat.vue'
import type { Creature, CreatureAbility, CreatureAttack } from '@/types/creature.types'
import type { BoardToken, EffectInput, TokenHitInput, TokenUpdateInput } from '@/types/table.types'

defineProps<{
  token: BoardToken
  ownerName: string
  isMine: boolean
  canControl: boolean
  /** Criaturas: só o Mestre vê a Vida. */
  showHp: boolean
  /** Ficha da criatura no bestiário (só o Mestre tem). */
  creature?: Creature | null
  /** Uma rolagem a caminho (ataques e habilidades esperam). */
  busy?: boolean
}>()
defineEmits<{
  close: []
  center: []
  remove: []
  duplicate: []
  update: [input: TokenUpdateInput]
  hit: [input: TokenHitInput]
  'add-effect': [input: EffectInput]
  'remove-effect': [id: string]
  attack: [attack: CreatureAttack]
  ability: [ability: CreatureAbility]
}>()
</script>
