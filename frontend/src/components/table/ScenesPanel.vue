<template>
  <TableDrawer title="Cenas" icon="map" @close="$emit('close')">
    <!-- Explicação no (i) do cabeçalho -->
    <template #tips>
      <p>
        Cada cena tem a sua configuração: mapa, peças, desenhos e névoa (nada passa de uma para outra). Cada jogador vê uma cena só.
        <strong class="text-fg">Abrir</strong> mostra a cena só para você; <strong class="text-fg">Levar jogadores</strong> escolhe quem vai para ela;
        <strong class="text-fg">Mostrar a todos</strong> leva todo mundo.
      </p>
    </template>

    <ul class="space-y-2">
      <li
        v-for="s in scenes"
        :key="s.id"
        class="vtt-card p-3"
        :class="s.id === viewingId && 'border-accent/60 bg-accent-soft'"
        :data-testid="`scene-${s.id}`"
      >
        <form v-if="renaming === s.id" class="flex items-center gap-1.5" @submit.prevent="saveName(s.id)">
          <input
            ref="renameInput"
            v-model="draftName"
            :maxlength="SCENE_NAME_MAX"
            class="h-9 min-w-0 flex-1 rounded-md border border-line-strong bg-surface px-2 text-sm text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
            :aria-label="`Novo nome de ${s.name}`"
            @keydown.esc="renaming = null"
          />
          <BaseButton type="submit" size="sm" :disabled="busy || !draftName.trim()">Salvar</BaseButton>
        </form>
        <div v-else class="flex flex-wrap items-center gap-1.5">
          <span class="min-w-0 flex-1 font-semibold break-words text-fg">{{ s.name }}</span>
          <BaseBadge v-if="s.active" tone="success">Principal</BaseBadge>
          <BaseBadge v-if="s.id === viewingId" tone="accent">Na sua tela</BaseBadge>
          <span class="text-xs text-fg-muted">{{ s.tokenCount }} {{ s.tokenCount === 1 ? 'peça' : 'peças' }}</span>
        </div>

        <!-- Quem está vendo esta cena -->
        <ul v-if="renaming !== s.id" class="mt-1.5 flex flex-wrap items-center gap-1" :aria-label="`Jogadores em ${s.name}`" :data-testid="`scene-players-${s.id}`">
          <li v-for="p in playersIn(s, players)" :key="p.userId" class="rounded-full border border-line bg-surface px-2 py-0.5 text-xs font-medium text-fg">
            {{ p.name }}
          </li>
          <li v-if="!s.playerIds.length" class="text-xs text-fg-muted">{{ players.length ? 'Nenhum jogador aqui' : 'Ainda não há jogadores na mesa' }}</li>
        </ul>

        <div v-if="renaming !== s.id" class="mt-2 flex flex-wrap items-center gap-1.5">
          <BaseButton v-if="s.id !== viewingId" size="sm" variant="secondary" :disabled="busy" @click="$emit('view', s.id)">Abrir</BaseButton>
          <BaseButton
            v-if="playersOutside(s, players).length"
            size="sm"
            variant="secondary"
            :disabled="busy"
            :aria-expanded="choosing === s.id"
            :data-testid="`scene-take-${s.id}`"
            @click="toggleChoosing(s.id)"
          >
            Levar jogadores
          </BaseButton>
          <BaseButton v-if="canShowToAll(s, players.length)" size="sm" :disabled="busy" @click="$emit('activate', s.id)">Mostrar a todos</BaseButton>
          <span class="flex-1" />
          <button type="button" :class="iconButton" :aria-label="`Renomear ${s.name}`" title="Renomear" @click="startRename(s)">
            <AppIcon name="edit" :size="16" />
          </button>
          <template v-if="!s.active">
            <template v-if="confirmingDelete === s.id">
              <span class="text-xs text-fg-muted">Apagar com as peças?{{ s.playerIds.length ? ' Quem está nela volta para a principal.' : '' }}</span>
              <BaseButton size="sm" variant="danger" :disabled="busy" @click="$emit('remove', s.id); confirmingDelete = null">Apagar</BaseButton>
              <BaseButton size="sm" variant="ghost" @click="confirmingDelete = null">Não</BaseButton>
            </template>
            <button v-else type="button" :class="iconButton" class="hover:text-danger" :aria-label="`Apagar ${s.name}`" title="Apagar" @click="confirmingDelete = s.id">
              <AppIcon name="trash" :size="16" />
            </button>
          </template>
        </div>

        <!-- Escolher quem vai para esta cena -->
        <form v-if="choosing === s.id" class="mt-2 rounded-md border border-line bg-surface p-2" :data-testid="`scene-choose-${s.id}`" @submit.prevent="take(s.id)">
          <p class="mb-1 text-xs font-semibold text-fg">Quem vai para {{ s.name }}?</p>
          <label v-for="p in playersOutside(s, players)" :key="p.userId" class="flex items-center gap-2 py-1 text-sm text-fg">
            <input v-model="chosen" type="checkbox" :value="p.userId" class="size-4 accent-[var(--c-accent)]" />
            {{ p.name }}
            <span class="text-xs text-fg-muted">(em {{ whereIs(p.userId) }})</span>
          </label>
          <div class="mt-1.5 flex gap-1.5">
            <BaseButton type="submit" size="sm" :disabled="busy || !chosen.length">Levar</BaseButton>
            <BaseButton size="sm" variant="ghost" @click="choosing = null">Cancelar</BaseButton>
          </div>
        </form>
      </li>
    </ul>

    <form class="mt-5 flex items-end gap-2 border-t border-line pt-4" @submit.prevent="create">
      <BaseInput v-model="newName" class="min-w-0 flex-1" label="Nova cena" :maxlength="SCENE_NAME_MAX" placeholder="Ex.: Cripta (opcional)" />
      <BaseButton type="submit" size="sm" :disabled="busy">
        <AppIcon name="plus" :size="16" /> Criar
      </BaseButton>
    </form>
  </TableDrawer>
</template>

<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import TableDrawer from './TableDrawer.vue'
import { canShowToAll, playersIn, playersOutside, type ScenePlayer } from '@/domain/scenes'
import type { SceneSummary } from '@/types/table.types'

const props = defineProps<{ scenes: SceneSummary[]; viewingId: number; busy: boolean; players: ScenePlayer[] }>()
const emit = defineEmits<{
  close: []
  view: [sceneId: number]
  activate: [sceneId: number]
  /** Levar estes jogadores para a cena. */
  assign: [sceneId: number, userIds: number[]]
  create: [name: string | undefined]
  rename: [sceneId: number, name: string]
  remove: [sceneId: number]
}>()

const SCENE_NAME_MAX = 50
const iconButton =
  'flex size-8 shrink-0 items-center justify-center rounded-md text-fg-muted hover:bg-surface hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none'

/** Cena com a lista "quem vai?" aberta e quem foi marcado. */
const choosing = ref<number | null>(null)
const chosen = ref<number[]>([])
const newName = ref<string | number>('')
const renaming = ref<number | null>(null)
const draftName = ref('')
const confirmingDelete = ref<number | null>(null)
const renameInput = useTemplateRef<HTMLInputElement[]>('renameInput')

function create() {
  const name = String(newName.value).trim()
  emit('create', name || undefined)
  newName.value = ''
}

async function startRename(scene: SceneSummary) {
  renaming.value = scene.id
  draftName.value = scene.name
  await nextTick()
  renameInput.value?.[0]?.select()
}

function toggleChoosing(sceneId: number) {
  choosing.value = choosing.value === sceneId ? null : sceneId
  chosen.value = []
}

function take(sceneId: number) {
  if (!chosen.value.length) return
  emit('assign', sceneId, [...chosen.value])
  choosing.value = null
  chosen.value = []
}

/** Nome da cena em que o jogador está agora. */
function whereIs(userId: number) {
  return props.scenes.find((s) => s.playerIds.includes(userId))?.name ?? 'nenhuma'
}

function saveName(sceneId: number) {
  const name = draftName.value.trim()
  if (name) emit('rename', sceneId, name)
  renaming.value = null
}
</script>
