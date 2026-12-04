<template>
  <FloatingPanel title="Peças" icon="users" @close="$emit('close')">
    <!-- Seus personagens -->
    <h3 class="mb-2 text-sm font-semibold text-fg-muted">Seus personagens</h3>
    <ul v-if="myCharacters.length" class="mb-4 space-y-1.5">
      <li v-for="c in myCharacters" :key="c.id" class="flex items-center gap-3 rounded-lg border border-line p-2">
        <CharacterAvatar :src="c.photoUrl" :name="c.name" :archetype="c.archetype" size="sm" />
        <div class="min-w-0 flex-1">
          <p class="truncate font-semibold text-fg">{{ c.name }}</p>
          <p class="truncate text-sm text-fg-muted">{{ c.class_name }} · Grau {{ c.level }}</p>
        </div>
        <BaseButton v-if="tokenOf(c.id)" variant="secondary" size="sm" title="Mostrar no tabuleiro" @click="$emit('focus', tokenOf(c.id)!.id)">
          <AppIcon name="locate" :size="14" /> Ver
        </BaseButton>
        <BaseButton v-else size="sm" :loading="busyKey === `c${c.id}`" @click="$emit('place-character', c.id)">
          <AppIcon name="plus" :size="14" /> Colocar
        </BaseButton>
      </li>
    </ul>
    <p v-else class="mb-4 text-sm text-fg-muted">
      Você ainda não tem personagens.
      <RouterLink to="/characters/new" class="font-semibold text-accent hover:underline">Criar um</RouterLink>
    </p>

    <!-- Criaturas (só o Mestre) -->
    <form v-if="isMaster" class="mb-4 rounded-lg border border-dashed border-line-strong p-3" @submit.prevent="addCreature">
      <h3 class="mb-2 flex items-center gap-1.5 text-sm font-semibold text-fg-muted">
        <AppIcon name="skull" :size="15" /> Criatura ou NPC
      </h3>
      <div class="grid grid-cols-[1fr_5.5rem] gap-2">
        <BaseInput v-model="creatureName" label="Nome" :maxlength="50" placeholder="Ex.: Lobo Cinzento" :error="creatureError" />
        <BaseInput v-model="creatureHp" type="number" label="Vida" :min="1" :max="9999" />
      </div>
      <BaseButton type="submit" size="sm" class="mt-2 w-full" :loading="busyKey === 'creature'">
        <AppIcon name="plus" :size="14" /> Colocar no meio da tela
      </BaseButton>
      <p class="mt-2 text-xs text-fg-muted">O bestiário (criaturas salvas para usar de novo) chega numa próxima versão.</p>
    </form>

    <!-- Tudo o que está no tabuleiro -->
    <h3 class="mb-2 text-sm font-semibold text-fg-muted">No tabuleiro ({{ tokens.length }})</h3>
    <ul v-if="tokens.length" class="space-y-1">
      <li v-for="t in tokens" :key="t.id">
        <button
          type="button"
          class="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
          :class="selected === t.id && 'bg-raised'"
          @click="$emit('focus', t.id)"
        >
          <AppIcon :name="t.character ? 'user' : 'skull'" :size="16" :class="t.character ? 'text-fg-muted' : 'text-danger'" />
          <span class="min-w-0 flex-1 truncate font-semibold text-fg">{{ t.name }}</span>
          <span v-if="t.character || isMaster" class="text-sm text-fg-muted tabular-nums">{{ t.hp }}/{{ t.maxHp }}</span>
        </button>
      </li>
    </ul>
    <p v-else class="text-sm text-fg-muted">Nenhuma peça ainda. Coloque um personagem acima.</p>
  </FloatingPanel>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import CharacterAvatar from '@/components/character/CharacterAvatar.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import FloatingPanel from './FloatingPanel.vue'
import type { CharacterSummary } from '@/types/character.types'
import type { BoardToken } from '@/types/table.types'

const props = defineProps<{
  tokens: BoardToken[]
  myCharacters: CharacterSummary[]
  isMaster: boolean
  selected: number | null
  /** Ação em andamento (`c<id>` = colocando personagem; `creature`). */
  busyKey: string | null
}>()
const emit = defineEmits<{
  close: []
  focus: [tokenId: number]
  'place-character': [characterId: number]
  'place-creature': [input: { name: string; maxHp: number }]
}>()

const creatureName = ref<string | number>('')
const creatureHp = ref<string | number>(10)
const creatureError = ref('')

function tokenOf(characterId: number) {
  return props.tokens.find((t) => t.character?.id === characterId)
}

function addCreature() {
  const name = String(creatureName.value).trim()
  if (!name) {
    creatureError.value = 'Dê um nome à criatura.'
    return
  }
  creatureError.value = ''
  emit('place-creature', { name, maxHp: Math.min(Math.max(Math.round(Number(creatureHp.value)) || 1, 1), 9999) })
}
</script>
