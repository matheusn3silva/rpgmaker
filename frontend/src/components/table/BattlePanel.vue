<template>
  <TableDrawer title="Batalha" icon="swords" @close="$emit('close')">
    <!-- Sem batalha: o Mestre escolhe as peças e começa -->
    <template v-if="!combat">
      <template v-if="isMaster">
        <p class="mb-3 text-sm text-fg-muted">
          A iniciativa é um <strong class="text-fg">teste</strong> (no RPG Maker, de DES): cada jogador rola a da sua peça e você rola a das criaturas.
          Quando todos com a mesa aberta rolarem, a ordem sai sozinha.
        </p>
        <p v-if="!tokens.length" class="text-sm text-fg-muted">Coloque peças no tabuleiro para começar uma batalha.</p>
        <fieldset v-else class="mb-3">
          <legend class="vtt-label mb-2">Quem entra</legend>
          <ul class="max-h-64 space-y-1 overflow-y-auto">
            <li v-for="token in tokens" :key="token.id">
              <label class="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 hover:bg-raised">
                <input v-model="chosen" type="checkbox" :value="token.id" class="size-4 accent-[var(--c-accent)]" />
                <span class="size-2.5 shrink-0 rounded-full" :style="{ backgroundColor: colorOf(token) }" aria-hidden="true" />
                <span class="min-w-0 flex-1 truncate text-fg" :class="token.dead && 'text-fg-muted line-through'">{{ token.name }}</span>
                <span class="text-xs font-semibold" :style="{ color: colorOf(token) }">{{ whoOf(token) }}</span>
              </label>
            </li>
          </ul>
        </fieldset>
        <BaseButton class="w-full" :disabled="!chosen.length || busy" @click="$emit('start', chosen)">
          <AppIcon name="dice" :size="16" /> Rolar iniciativa
        </BaseButton>
      </template>
      <p v-else class="text-sm text-fg-muted">Nenhuma batalha agora. Quando o Mestre começar uma, a ordem dos turnos aparece aqui.</p>
    </template>

    <!-- Batalha: rolando a iniciativa ou em andamento -->
    <template v-else>
      <div class="mb-3 flex items-center justify-between gap-2">
        <p v-if="combat.rolling" class="font-display text-lg font-bold text-fg" data-testid="battle-round">Rolando a iniciativa</p>
        <p v-else class="font-display text-lg font-bold text-fg" data-testid="battle-round">Rodada {{ combat.round }}</p>
        <BaseButton
          v-if="isMaster && !combat.rolling"
          variant="secondary"
          size="sm"
          :disabled="busy"
          title="Quem ainda não agiu fica para a próxima rodada"
          @click="$emit('next-round')"
        >
          Passar rodada
        </BaseButton>
      </div>
      <p v-if="combat.rolling" class="mb-3 text-sm text-fg-muted">
        Cada um rola a da sua peça. Quando todos com a mesa aberta rolarem, a ordem sai sozinha (quem não está na mesa, o servidor rola).
      </p>

      <!-- A fila: cada peça num cartão; a da vez fica azul. O nome ganha a linha toda e o
           resultado da iniciativa vai embaixo dele, para não cortar nomes compridos. A faixa da
           esquerda e a etiqueta têm a cor da peça: a do jogador dono (a do chat), vermelho nas
           criaturas e laranja nos NPCs (pedido do autor, 2026-12-14). -->
      <ol class="space-y-1.5" aria-label="Ordem dos turnos">
        <li
          v-for="c in list"
          :key="c.token.id"
          class="vtt-card flex items-center gap-2.5 border-l-4 px-2.5 py-2"
          :class="c.current && 'border-accent bg-accent-soft'"
          :style="{ borderLeftColor: colorOf(c.token) }"
          :aria-current="c.current ? 'step' : undefined"
          data-testid="combatant"
        >
          <span
            class="flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums"
            :class="c.current ? 'bg-accent-bg text-on-accent' : 'bg-page text-fg-muted'"
          >
            {{ c.position + 1 }}
          </span>
          <div class="min-w-0 flex-1">
            <button
              type="button"
              class="block max-w-full truncate text-left font-semibold focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
              :class="c.token.dead ? 'text-fg-muted line-through' : 'text-fg'"
              :title="`Mostrar ${c.token.name} no tabuleiro`"
              @click="$emit('focus', c.token.id)"
            >
              {{ c.token.name }}<span v-if="c.token.dead" class="no-underline"> (morto)</span>
            </button>
            <div class="mt-0.5 flex flex-wrap items-center gap-1.5">
              <span class="max-w-full truncate text-xs font-semibold" :style="{ color: colorOf(c.token) }" data-testid="combatant-who">{{ whoOf(c.token) }}</span>
              <span v-if="c.current" class="rounded-full bg-accent-bg px-2 py-px text-[0.7rem] font-bold text-on-accent">Na vez</span>

              <!-- Iniciativa: o resultado do teste, ou o botão de rolar (quem controla a peça) -->
              <span v-if="c.rolled" class="text-xs text-fg-muted tabular-nums" :title="`Iniciativa de ${c.token.name}`" data-testid="initiative-result">
                {{ rollLabel(c, testRule) }}
              </span>
              <BaseButton
                v-else-if="canRoll(c.token)"
                size="sm"
                variant="secondary"
                :disabled="busy"
                :aria-label="`Rolar a iniciativa de ${c.token.name}`"
                data-testid="roll-initiative"
                @click="$emit('roll', [c.token.id])"
              >
                <AppIcon name="dice" :size="14" /> Rolar
              </BaseButton>
              <span v-else class="text-xs text-fg-muted italic">Esperando…</span>
            </div>
          </div>

          <template v-if="isMaster && !combat.rolling">
            <button type="button" :class="iconButton" :disabled="c.position === 0 || busy" :aria-label="`Subir ${c.token.name} na fila`" @click="$emit('move', c.token.id, c.position - 1)">
              <AppIcon name="chevron-up" :size="16" />
            </button>
            <button
              type="button"
              :class="iconButton"
              :disabled="c.position === list.length - 1 || busy"
              :aria-label="`Descer ${c.token.name} na fila`"
              @click="$emit('move', c.token.id, c.position + 1)"
            >
              <AppIcon name="chevron-down" :size="16" />
            </button>
            <button type="button" :class="iconButton" :disabled="busy" :aria-label="`Tirar ${c.token.name} da batalha`" @click="$emit('remove', c.token.id)">
              <AppIcon name="x" :size="16" />
            </button>
          </template>
        </li>
      </ol>

      <!-- Pôr mais uma peça (Mestre) -->
      <div v-if="isMaster && outside.length" class="mt-3 flex items-center gap-2">
        <select
          v-model="adding"
          class="min-w-0 flex-1 rounded-md border border-line bg-raised px-2 py-1.5 text-base text-fg focus:border-accent focus:outline-none sm:text-sm"
          aria-label="Peça para pôr na batalha"
        >
          <option :value="null">Pôr na batalha…</option>
          <option v-for="t in outside" :key="t.id" :value="t.id">{{ t.name }}</option>
        </select>
        <BaseButton size="sm" variant="secondary" :disabled="adding === null || busy" @click="add">Pôr</BaseButton>
      </div>

      <div class="mt-4 flex flex-wrap gap-2">
        <BaseButton
          v-if="isMaster && combat.rolling"
          class="flex-1"
          variant="secondary"
          :disabled="busy"
          title="O servidor rola pelas peças que faltam e a batalha começa"
          data-testid="finish-initiative"
          @click="$emit('finish')"
        >
          Definir a ordem agora
        </BaseButton>
        <BaseButton v-if="canEnd" class="flex-1" :disabled="busy" @click="$emit('end-turn')">
          <AppIcon name="check" :size="16" /> Finalizar ação
        </BaseButton>
        <BaseButton v-if="isMaster" variant="danger-ghost" :disabled="busy" @click="$emit('end-battle')">Finalizar batalha</BaseButton>
      </div>
      <p v-if="!combat.rolling" class="mt-3 text-xs text-fg-muted">
        Quando o último da fila finaliza a ação, a próxima rodada começa sozinha. Efeitos por turno (sangramento, veneno…) agem no começo do turno de quem os tem.
      </p>
    </template>
  </TableDrawer>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import TableDrawer from './TableDrawer.vue'
import { COMBATANT_KIND_LABELS, combatantColor, combatantKind, combatants, defaultCombatants, outsideBattle, rollLabel } from '@/domain/battle'
import { chatColors } from '@/domain/chat-colors'
import type { TestRule } from '@/domain/test-rules'
import type { BoardCombat, BoardToken, TableMember } from '@/types/table.types'

const props = defineProps<{
  combat: BoardCombat | null
  tokens: BoardToken[]
  isMaster: boolean
  /** Quem está olhando pode finalizar a ação da vez. */
  canEnd: boolean
  /** Eu (o jogador só rola a iniciativa das suas peças; o Mestre, de qualquer uma). */
  myId?: number
  /** Regra de teste do sistema da mesa (para mostrar o resultado da iniciativa). */
  testRule: TestRule
  /** Membros da mesa: a cor e o nome de quem é dono de cada personagem. */
  members?: TableMember[]
  busy?: boolean
}>()
const emit = defineEmits<{
  close: []
  start: [tokenIds: number[]]
  /** Rolar a iniciativa destas peças. */
  roll: [tokenIds: number[]]
  /** (Mestre) Não esperar mais ninguém: o servidor rola pelo resto. */
  finish: []
  'end-turn': []
  'next-round': []
  'end-battle': []
  add: [tokenId: number]
  remove: [tokenId: number]
  move: [tokenId: number, position: number]
  focus: [tokenId: number]
}>()

const iconButton =
  'flex size-7 shrink-0 items-center justify-center rounded-md text-fg-muted hover:bg-surface hover:text-fg disabled:opacity-40 ' +
  'focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none'

const list = computed(() => (props.combat ? combatants(props.combat, props.tokens) : []))

const colors = computed(() => chatColors(props.members ?? []))
const colorOf = (token: BoardToken) => combatantColor(token, colors.value)
/** Etiqueta da peça: o nome do dono no personagem; "NPC" ou "Criatura" nos outros. */
function whoOf(token: BoardToken): string {
  const kind = combatantKind(token)
  if (kind !== 'character') return COMBATANT_KIND_LABELS[kind]
  return props.members?.find((m) => m.userId === token.ownerId)?.name ?? COMBATANT_KIND_LABELS.character
}
const outside = computed(() => (props.combat ? outsideBattle(props.combat, props.tokens) : []))

/** Escolha para começar: as peças vivas (atualiza se o tabuleiro muda). */
const chosen = ref<number[]>(defaultCombatants(props.tokens))
watch(
  () => props.tokens.map((t) => t.id).join(),
  () => (chosen.value = defaultCombatants(props.tokens)),
)

const adding = ref<number | null>(null)
function add() {
  if (adding.value === null) return
  emit('add', adding.value)
  adding.value = null
}

/** Rola a iniciativa: o Mestre, de qualquer peça; o jogador, das suas. */
const canRoll = (token: BoardToken) => props.isMaster || token.ownerId === props.myId
</script>
