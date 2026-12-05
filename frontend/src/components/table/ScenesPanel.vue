<template>
  <FloatingPanel title="Cenas" icon="map" @close="$emit('close')">
    <p class="mb-3 text-sm text-fg-muted">
      Cada cena tem o seu mapa, peças, desenhos e névoa. <strong class="text-fg">Preparar</strong> abre a cena só para você;
      <strong class="text-fg">Mostrar a todos</strong> troca a cena dos jogadores.
    </p>

    <label class="mb-3 flex items-start gap-2 text-sm text-fg">
      <input v-model="bring" type="checkbox" class="mt-0.5 size-4 accent-[var(--c-accent)]" />
      <span>Ao mostrar uma cena, levar as peças dos personagens dos jogadores junto</span>
    </label>

    <ul class="space-y-2">
      <li
        v-for="s in scenes"
        :key="s.id"
        class="rounded-lg border p-2.5"
        :class="s.id === viewingId ? 'border-accent/60 bg-accent-soft/40' : 'border-line'"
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
          <BaseBadge v-if="s.active" tone="success">Ao vivo</BaseBadge>
          <BaseBadge v-if="s.id === viewingId && !s.active" tone="accent">Preparando</BaseBadge>
          <span class="text-xs text-fg-muted">{{ s.tokenCount }} {{ s.tokenCount === 1 ? 'peça' : 'peças' }}</span>
        </div>

        <div v-if="renaming !== s.id" class="mt-2 flex flex-wrap items-center gap-1.5">
          <BaseButton v-if="s.id !== viewingId" size="sm" variant="secondary" :disabled="busy" @click="$emit('view', s.id)">
            {{ s.active ? 'Voltar a ela' : 'Preparar' }}
          </BaseButton>
          <BaseButton v-if="!s.active" size="sm" :disabled="busy" @click="$emit('activate', s.id, bring)">Mostrar a todos</BaseButton>
          <span class="flex-1" />
          <button type="button" :class="iconButton" :aria-label="`Renomear ${s.name}`" title="Renomear" @click="startRename(s)">
            <AppIcon name="edit" :size="16" />
          </button>
          <template v-if="!s.active">
            <template v-if="confirmingDelete === s.id">
              <span class="text-xs text-fg-muted">Apagar com as peças?</span>
              <BaseButton size="sm" variant="danger" :disabled="busy" @click="$emit('remove', s.id); confirmingDelete = null">Apagar</BaseButton>
              <BaseButton size="sm" variant="ghost" @click="confirmingDelete = null">Não</BaseButton>
            </template>
            <button v-else type="button" :class="iconButton" class="hover:text-danger" :aria-label="`Apagar ${s.name}`" title="Apagar" @click="confirmingDelete = s.id">
              <AppIcon name="trash" :size="16" />
            </button>
          </template>
        </div>
      </li>
    </ul>

    <form class="mt-4 flex items-end gap-2" @submit.prevent="create">
      <BaseInput v-model="newName" class="min-w-0 flex-1" label="Nova cena" :maxlength="SCENE_NAME_MAX" placeholder="Ex.: Cripta (opcional)" />
      <BaseButton type="submit" size="sm" :disabled="busy">
        <AppIcon name="plus" :size="16" /> Criar
      </BaseButton>
    </form>
  </FloatingPanel>
</template>

<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import FloatingPanel from './FloatingPanel.vue'
import type { SceneSummary } from '@/types/table.types'

defineProps<{ scenes: SceneSummary[]; viewingId: number; busy: boolean }>()
const emit = defineEmits<{
  close: []
  view: [sceneId: number]
  activate: [sceneId: number, bringCharacters: boolean]
  create: [name: string | undefined]
  rename: [sceneId: number, name: string]
  remove: [sceneId: number]
}>()

const SCENE_NAME_MAX = 50
const iconButton =
  'flex size-8 shrink-0 items-center justify-center rounded-md text-fg-muted hover:bg-raised hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none'

const bring = ref(true)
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

function saveName(sceneId: number) {
  const name = draftName.value.trim()
  if (name) emit('rename', sceneId, name)
  renaming.value = null
}
</script>
