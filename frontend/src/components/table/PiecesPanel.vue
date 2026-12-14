<template>
  <TableDrawer title="Peças" icon="users" @close="$emit('close')">
    <!-- Fichas são separadas por sistema e por mundo: o porquê de algumas não aparecerem fica no (i) -->
    <template v-if="otherSystemCount" #tips>
      <p>
        {{ otherSystemCount === 1 ? '1 ficha sua é' : `${otherSystemCount} fichas suas são` }} de outro sistema{{ world ? ' ou de outro mundo' : '' }} e não
        {{ otherSystemCount === 1 ? 'aparece' : 'aparecem' }} aqui. Esta mesa usa <strong class="text-fg">{{ system.name }}</strong><template v-if="world">
          no mundo <strong class="text-fg">{{ world.name }}</strong></template>.
      </p>
    </template>
    <!-- Abas lado a lado (pedido do autor, 2026-12-14): Personagens | NPCs | Bestiário | Na mesa -->
    <PanelTabs
      v-model="tab"
      class="mb-4"
      :tabs="tabs"
      label="Tipos de peça"
      :base-id="tabsId"
      :panel-id="`${tabsId}-panel`"
      testid="pieces-tab"
      :stacked="tabs.length > 3"
    />

    <div :id="`${tabsId}-panel`" role="tabpanel" :aria-labelledby="`${tabsId}-${tab}`">
      <!-- Seus personagens -->
      <section v-if="tab === 'characters'" data-testid="pieces-characters">
        <ul v-if="myCharacters.length" class="space-y-1.5">
          <li v-for="c in myCharacters" :key="c.id" class="vtt-card flex items-center gap-3 p-2">
            <CharacterAvatar :src="c.photoUrl" :name="c.name" :archetype="c.archetype" size="sm" />
            <div class="min-w-0 flex-1">
              <p class="truncate font-semibold text-fg">{{ c.name }}</p>
              <p class="truncate text-sm text-fg-muted">{{ [c.class_name, `Grau ${c.level}`].filter(Boolean).join(' · ') }}</p>
            </div>
            <BaseButton v-if="tokenOf(c.id)" variant="secondary" size="sm" title="Mostrar no tabuleiro" @click="$emit('focus', tokenOf(c.id)!.id)">
              <AppIcon name="locate" :size="14" /> Ver
            </BaseButton>
            <BaseButton v-else size="sm" :loading="busyKey === `c${c.id}`" @click="$emit('place-character', c.id)">
              <AppIcon name="plus" :size="14" /> Colocar
            </BaseButton>
          </li>
        </ul>
        <p v-else class="text-sm text-fg-muted">
          {{ otherSystemCount ? `Você não tem fichas de ${system.name}${world ? ` em ${world.name}` : ''}.` : 'Você ainda não tem personagens.' }}
          <RouterLink :to="newCharacterLink" class="font-semibold text-accent hover:underline">Criar uma</RouterLink>
        </p>
      </section>

      <!-- NPCs (só o Mestre) -->
      <section v-else-if="tab === 'npcs'" data-testid="pieces-npcs">
        <div class="mb-2 flex justify-end">
          <RouterLink to="/npcs" target="_blank" class="text-xs font-semibold text-accent hover:underline">Abrir os NPCs</RouterLink>
        </div>
        <p v-if="npcs === null" class="text-sm text-fg-muted">Carregando...</p>
        <p v-else-if="!npcs.length" class="text-sm text-fg-muted">
          Nenhum NPC{{ world ? ` de ${world.name}` : '' }} ainda. Crie em <strong class="text-fg">NPCs</strong>, no menu.
        </p>
        <template v-else>
          <input
            v-if="npcs.length > 5"
            v-model="npcQuery"
            type="search"
            aria-label="Buscar nos NPCs"
            placeholder="Buscar nos NPCs"
            :class="[fieldClasses, 'mb-2 border-line']"
          />
          <ul class="space-y-1.5">
            <li v-for="n in foundNpcs" :key="n.id" class="vtt-card flex items-center gap-3 p-2">
              <NpcImage :src="n.imageUrl" :name="n.name" :icon-size="18" class="size-10 shrink-0" />
              <div class="min-w-0 flex-1">
                <p class="truncate font-semibold text-fg">{{ n.name }}</p>
                <p class="truncate text-sm text-fg-muted">{{ npcSubtitle(n) }} · Vida {{ n.maxHp }}</p>
              </div>
              <BaseButton size="sm" :loading="busyKey === `n${n.id}`" @click="$emit('place-npc', n)">
                <AppIcon name="plus" :size="14" /> Colocar
              </BaseButton>
            </li>
          </ul>
          <p v-if="!foundNpcs.length" class="text-sm text-fg-muted">Nenhum NPC com “{{ npcQuery }}”.</p>
        </template>
      </section>

      <!-- Bestiário (só o Mestre) -->
      <section v-else-if="tab === 'bestiary'" data-testid="pieces-bestiary">
        <div class="mb-2 flex justify-end">
          <RouterLink to="/bestiary" target="_blank" class="text-xs font-semibold text-accent hover:underline">Abrir o bestiário</RouterLink>
        </div>
        <p v-if="creatures === null" class="text-sm text-fg-muted">Carregando...</p>
        <p v-else-if="!creatures.length" class="text-sm text-fg-muted">
          Vazio por enquanto. Marque <strong class="text-fg">Salvar no bestiário</strong> abaixo para guardar uma criatura.
        </p>
        <template v-else>
          <!-- Tipos de ficha: só aparece quando há mais de um tipo no bestiário -->
          <FilterChips
            v-if="creatureKindsInUse > 1"
            v-model="creatureKind"
            class="mb-2"
            size="sm"
            label="Tipo de criatura"
            :options="CREATURE_KIND_FILTERS"
            :counts="creatureCounts"
          />
          <input
            v-if="creatures.length > 5"
            v-model="query"
            type="search"
            aria-label="Buscar no bestiário"
            placeholder="Buscar no bestiário"
            :class="[fieldClasses, 'mb-2 border-line']"
          />
          <ul class="space-y-1.5">
            <li v-for="c in found" :key="c.id" class="vtt-card flex items-center gap-3 p-2">
              <CreatureImage :src="c.imageUrl" :name="c.name" :icon-size="18" class="size-10 shrink-0" />
              <div class="min-w-0 flex-1">
                <p class="truncate font-semibold text-fg">{{ c.name }}</p>
                <p class="text-sm text-fg-muted">{{ KIND_INFO[c.kind].short }} · Vitalidade {{ c.maxHp }}</p>
              </div>
              <BaseButton size="sm" :loading="busyKey === `b${c.id}`" @click="$emit('place-from-bestiary', c)">
                <AppIcon name="plus" :size="14" /> Colocar
              </BaseButton>
            </li>
          </ul>
          <p v-if="!found.length" class="text-sm text-fg-muted">
            {{ query.trim() ? `Nenhuma criatura com “${query}”.` : 'Nenhuma criatura deste tipo.' }}
          </p>
        </template>
      </section>

      <!-- Tudo o que está no tabuleiro -->
      <section v-else data-testid="pieces-board">
        <p class="mb-2 text-sm text-fg-muted">{{ tokens.length === 1 ? '1 peça nesta cena' : `${tokens.length} peças nesta cena` }}</p>
        <ul v-if="tokens.length" class="space-y-1">
          <li v-for="t in tokens" :key="t.id">
            <button
              type="button"
              class="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
              :class="selected === t.id ? 'bg-accent-soft' : 'hover:bg-raised'"
              :aria-current="selected === t.id || undefined"
              @click="$emit('focus', t.id)"
            >
              <NpcImage v-if="t.npc?.imageUrl" :src="t.npc.imageUrl" :name="t.name" class="size-5 shrink-0 border-2" />
              <CreatureImage v-else-if="t.creature?.imageUrl" :src="t.creature.imageUrl" :name="t.name" class="size-5 shrink-0 border-2" />
              <AppIcon v-else :name="t.character ? 'user' : t.npc ? 'mask' : 'skull'" :size="16" :class="t.character ? 'text-fg-muted' : t.npc ? 'text-accent' : 'text-danger'" />
              <span class="min-w-0 flex-1 truncate font-semibold" :class="t.dead ? 'text-fg-muted line-through' : 'text-fg'">{{ t.name }}</span>
              <span v-if="t.dead" class="flex items-center gap-1 text-sm text-fg-muted"><AppIcon name="skull" :size="14" /> morto</span>
              <span v-else-if="hpVisible(t, canControl(t))" class="text-sm text-fg-muted tabular-nums">{{ t.hp }}/{{ t.maxHp }}</span>
            </button>
          </li>
        </ul>
        <p v-else class="text-sm text-fg-muted">Nenhuma peça ainda. Coloque um personagem pela aba Personagens.</p>
      </section>
    </div>

    <!-- Criatura avulsa (só o Mestre): embaixo de todas as abas -->
    <form v-if="isMaster" class="mt-5 rounded-lg border border-dashed border-line-strong p-3" data-testid="pieces-loose-creature" @submit.prevent="addCreature">
      <h3 class="vtt-label mb-2 flex items-center gap-1.5"><AppIcon name="skull" :size="14" /> Criatura avulsa</h3>
      <div class="grid grid-cols-[1fr_5.5rem] gap-2">
        <BaseInput v-model="creatureName" label="Nome" :maxlength="50" placeholder="Ex.: Lobo Cinzento" :error="creatureError" />
        <BaseInput v-model="creatureHp" type="number" label="Vida" :min="1" :max="9999" />
      </div>
      <label class="mt-2 flex cursor-pointer items-center gap-2 text-sm text-fg">
        <input v-model="saveToBestiary" type="checkbox" class="size-4 accent-(--c-accent-bg)" />
        Salvar no bestiário
      </label>
      <BaseButton type="submit" size="sm" class="mt-2 w-full" :loading="busyKey === 'creature'">
        <AppIcon name="plus" :size="14" /> Colocar no meio da tela
      </BaseButton>
    </form>
  </TableDrawer>
</template>

<script lang="ts">
import { ref as moduleRef } from 'vue'
import type { PiecesTab } from '@/domain/table-panels'

/** Última aba aberta: fechar e abrir o painel volta nela (vale enquanto a página está aberta). */
const lastTab = moduleRef<PiecesTab>('characters')
</script>

<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import CreatureImage from '@/components/bestiary/CreatureImage.vue'
import CharacterAvatar from '@/components/character/CharacterAvatar.vue'
import NpcImage from '@/components/npc/NpcImage.vue'
import { fieldClasses } from '@/components/ui/field-classes'
import {
  clampHp,
  countByCreatureKind,
  CREATURE_KIND_FILTERS,
  CREATURE_KINDS,
  filterByCreatureKind,
  KIND_INFO,
  searchCreatures,
  type CreatureKindFilter,
} from '@/domain/bestiary'
import { hpVisible } from '@/domain/board'
import { piecesTabs, type PiecesTab as Tab } from '@/domain/table-panels'
import { npcSubtitle, searchNpcs } from '@/domain/npc'
import FilterChips from '@/components/ui/FilterChips.vue'
import type { Creature } from '@/types/creature.types'
import type { Npc } from '@/types/npc.types'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import PanelTabs from './PanelTabs.vue'
import TableDrawer from './TableDrawer.vue'
import type { CharacterSummary } from '@/types/character.types'
import type { BoardToken } from '@/types/table.types'

const props = defineProps<{
  tokens: BoardToken[]
  /** Só as fichas do sistema da mesa. */
  myCharacters: CharacterSummary[]
  /** Sistema da mesa e quantas fichas suas ficaram de fora (de outros sistemas). */
  system: { id: number; name: string }
  /** Mundo da mesa: só entram fichas e criaturas dele (ou sem mundo). */
  world?: { id: number; name: string } | null
  otherSystemCount: number
  /** Quem controla a peça (Mestre ou dono) vê a Vida de criaturas e NPCs. */
  canControl: (token: BoardToken) => boolean
  isMaster: boolean
  selected: number | null
  /** Ação em andamento (`c<id>` = colocando personagem; `b<id>` = do bestiário; `n<id>` = NPC; `creature`). */
  busyKey: string | null
  /** Bestiário do Mestre (`null` = carregando). */
  creatures: Creature[] | null
  /** NPCs do Mestre que cabem na mesa (`null` = carregando). */
  npcs: Npc[] | null
}>()
const emit = defineEmits<{
  close: []
  focus: [tokenId: number]
  'place-character': [characterId: number]
  'place-creature': [input: { name: string; maxHp: number }, save: boolean]
  'place-from-bestiary': [creature: Creature]
  'place-npc': [npc: Npc]
}>()

const query = ref('')

/** Abas que a pessoa vê (NPCs e Bestiário, só o Mestre); a aberta é a última escolhida. */
const tabs = computed(() => piecesTabs(props.isMaster))
const tabsId = useId()
const tab = computed<Tab>({
  get: () => (tabs.value.some((t) => t.id === lastTab.value) ? lastTab.value : 'characters'),
  set: (value) => (lastTab.value = value),
})

/** Ficha nova já no sistema (e no mundo) da mesa. */
const newCharacterLink = computed(() => `/characters/new?systemId=${props.system.id}${props.world ? `&worldId=${props.world.id}` : ''}`)

const npcQuery = ref('')
const foundNpcs = computed(() => searchNpcs(props.npcs ?? [], npcQuery.value))
const creatureKind = ref<CreatureKindFilter>('ALL')
const creatureCounts = computed(() => countByCreatureKind(props.creatures ?? []))
const creatureKindsInUse = computed(() => CREATURE_KINDS.filter((k) => creatureCounts.value[k] > 0).length)
const found = computed(() => searchCreatures(filterByCreatureKind(props.creatures ?? [], creatureKind.value), query.value))
const saveToBestiary = ref(false)

const creatureName = ref<string | number>('')
const creatureHp = ref<string | number>(10)
const creatureError = ref('')

function tokenOf(characterId: number) {
  return props.tokens.find((t) => t.character?.id === characterId && !t.clone)
}

function addCreature() {
  const name = String(creatureName.value).trim()
  if (!name) {
    creatureError.value = 'Dê um nome à criatura.'
    return
  }
  creatureError.value = ''
  emit('place-creature', { name, maxHp: clampHp(creatureHp.value) }, saveToBestiary.value)
}
</script>
