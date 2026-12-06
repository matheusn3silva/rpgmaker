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
        <p class="flex items-center gap-1.5 font-semibold text-fg">
          <span class="truncate" :class="token.dead && 'text-fg-muted line-through'">{{ token.name }}</span>
          <span
            v-if="token.dead"
            class="flex shrink-0 items-center gap-1 rounded-full bg-danger-soft px-2 py-0.5 text-xs font-bold text-danger"
            data-testid="dead-badge"
          >
            <AppIcon name="skull" :size="12" /> Morto
          </span>
        </p>
        <p class="truncate text-sm text-fg-muted">
          <template v-if="token.character">{{ token.clone ? 'Cópia · ' : '' }}{{ token.character.kind === 'NPC' ? 'NPC · ' : '' }}{{ token.character.class.name }} · Grau {{ token.character.level }} · {{ ownerName }}</template>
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

    <!-- Morte: com a Vida em 0, o Mestre decide (vale só nesta mesa) -->
    <div
      v-if="token.dead || (isMaster && showHp && token.hp === 0)"
      class="mb-3 flex items-center gap-2 rounded-lg border border-danger/40 bg-danger-soft p-2.5 text-sm text-fg"
      role="status"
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

    <div v-if="showHp" class="space-y-3">
      <ResourceBar
        label="Vida"
        kind="hp"
        :value="token.hp"
        :max="token.maxHp"
        :shield="token.shield"
        :editable="canControl && !token.dead"
        @change="$emit('update', { hp: $event })"
      />
      <ResourceBar
        v-if="token.spark !== null && token.maxSpark !== null"
        label="Centelha"
        kind="spark"
        :value="token.spark"
        :max="token.maxSpark"
        :editable="canControl && !token.dead"
        @change="$emit('update', { spark: $event })"
      />
      <ResourceBar
        v-if="token.embers !== null && token.maxEmbers !== null && token.maxEmbers > 0"
        label="Brasa"
        kind="embers"
        :value="token.embers"
        :max="token.maxEmbers"
        :editable="canControl && !token.dead"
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

    <!-- Tamanho: lado da peça em casas -->
    <div v-if="canControl" class="mt-3 flex items-center gap-2">
      <span class="flex-1 text-sm font-semibold text-fg">Tamanho</span>
      <button type="button" :class="stepButton" aria-label="Diminuir a peça" :disabled="token.size <= TOKEN_SIZE.min" @click="$emit('update', { size: token.size - 1 })">
        <AppIcon name="minus" :size="16" />
      </button>
      <span class="w-20 text-center text-sm text-fg tabular-nums" aria-live="polite">{{ token.size }} × {{ token.size }} {{ token.size === 1 ? 'casa' : 'casas' }}</span>
      <button type="button" :class="stepButton" aria-label="Aumentar a peça" :disabled="token.size >= TOKEN_SIZE.max" @click="$emit('update', { size: token.size + 1 })">
        <AppIcon name="plus" :size="16" />
      </button>
    </div>

    <!-- Visão na névoa (o Mestre define): o jogador enxerga esse raio em volta da peça -->
    <div v-if="isMaster" class="mt-3 flex items-center gap-2" data-testid="token-vision">
      <span class="flex-1 text-sm font-semibold text-fg" title="Com a névoa ligada, o dono da peça enxerga esse raio em volta dela">Visão</span>
      <button
        type="button"
        :class="stepButton"
        aria-label="Diminuir a visão"
        :disabled="!token.vision"
        @click="$emit('update', { vision: stepVision(token.vision, -1) })"
      >
        <AppIcon name="minus" :size="16" />
      </button>
      <span class="w-28 text-center text-sm text-fg tabular-nums" aria-live="polite">{{ visionLabel(token.vision, METERS_PER_CELL) }}</span>
      <button
        type="button"
        :class="stepButton"
        aria-label="Aumentar a visão"
        :disabled="(token.vision ?? 0) >= TOKEN_VISION.max"
        @click="$emit('update', { vision: stepVision(token.vision, 1) })"
      >
        <AppIcon name="plus" :size="16" />
      </button>
    </div>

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
      <BaseButton
        v-if="canControl"
        variant="secondary"
        size="sm"
        :title="token.character ? 'Criar uma cópia ao lado (clonagem): mesma ficha, Vida própria' : 'Colocar mais uma igual ao lado'"
        @click="$emit('duplicate')"
      >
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
import { TOKEN_SIZE } from '@/domain/board'
import { stepVision, TOKEN_VISION, visionLabel } from '@/domain/fog'
import { METERS_PER_CELL } from '@/domain/ruler'
import type { Creature, CreatureAbility, CreatureAttack } from '@/types/creature.types'
import type { BoardToken, EffectInput, TokenHitInput, TokenUpdateInput } from '@/types/table.types'

defineProps<{
  token: BoardToken
  ownerName: string
  isMine: boolean
  canControl: boolean
  /** O Mestre decide se a peça sem Vida morreu. */
  isMaster?: boolean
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
  /** (Mestre) Morreu (`true`) ou voltou à vida (`false`). */
  death: [dead: boolean]
  'add-effect': [input: EffectInput]
  'remove-effect': [id: string]
  attack: [attack: CreatureAttack]
  ability: [ability: CreatureAbility]
}>()

const stepButton =
  'flex size-8 shrink-0 items-center justify-center rounded-md border border-line text-fg-muted hover:bg-raised hover:text-fg ' +
  'disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none'
</script>
