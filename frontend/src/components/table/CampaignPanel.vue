<template>
  <TableDrawer title="Campanha" icon="book" @close="$emit('close')">
    <!-- Explicações no (i) do cabeçalho, conforme a aba -->
    <template #tips>
      <p v-if="tab === 'journal'">O diário da mesa: o que aconteceu em cada sessão. Todos leem e todos podem escrever.</p>
      <p v-else-if="isMaster">
        Cartas, pistas, retratos e mapas. Prepare <strong class="text-fg">escondido</strong> e revele para todos ou para jogadores escolhidos na hora certa.
      </p>
      <p v-else>O que o Mestre revelou para você aparece aqui.</p>
    </template>

    <BaseTabs v-model="tab" :tabs="TABS" class="-mx-1 mb-4" />

    <JournalTab
      v-if="tab === 'journal'"
      :entries="journal"
      :my-id="myId"
      :is-master="isMaster"
      :loading="journalLoading"
      :has-older="journalHasOlder"
      :busy="busy"
      @create="(input) => $emit('journal-create', input)"
      @update="(id, input) => $emit('journal-update', id, input)"
      @remove="(id) => $emit('journal-remove', id)"
      @older="$emit('journal-older')"
    />

    <!-- ── Conteúdos ── -->
    <div v-else>
    <!-- Mestre: novo conteúdo / edição -->
    <template v-if="isMaster">
      <form v-if="form" class="mb-4 space-y-2 rounded-lg border border-line p-3" @submit.prevent="save">
        <BaseInput v-model="form.title" label="Título" required :maxlength="CONTENT_LIMITS.title" placeholder="Carta do Duque" />
        <BaseTextarea
          v-model="form.body"
          label="Texto"
          :rows="5"
          :maxlength="CONTENT_LIMITS.body"
          hint="Aceita Markdown: **negrito**, *itálico*, listas com -."
          placeholder="O que os jogadores vão ler…"
        />
        <div class="flex justify-end gap-2">
          <BaseButton variant="ghost" size="sm" @click="form = null">Cancelar</BaseButton>
          <BaseButton type="submit" size="sm" :disabled="busy || !String(form.title).trim()">{{ form.id ? 'Salvar' : 'Criar escondido' }}</BaseButton>
        </div>
      </form>
      <BaseButton v-else class="mb-4 w-full" size="sm" variant="secondary" @click="startCreate">
        <AppIcon name="plus" :size="16" /> Novo conteúdo
      </BaseButton>
    </template>

    <StateMessage v-if="loading && !contents.length" tone="loading">Carregando…</StateMessage>
    <p v-else-if="!contents.length" class="text-sm text-fg-muted">
      {{ isMaster ? 'Nenhum conteúdo ainda.' : 'Nada revelado ainda.' }}
    </p>

    <ul class="space-y-3">
      <li v-for="c in contents" :key="c.id" class="vtt-card overflow-hidden" :data-testid="`content-${c.id}`">
        <img v-if="c.imageUrl" :src="c.imageUrl" :alt="c.title" class="max-h-56 w-full border-b border-line bg-page object-contain" />
        <div class="p-3">
          <div class="flex items-start gap-2">
            <h3 class="min-w-0 flex-1 font-display font-bold break-words text-fg">{{ c.title }}</h3>
            <BaseBadge v-if="isMaster" :tone="c.visibility === 'ESCONDIDO' ? 'neutral' : 'success'">
              <AppIcon :name="c.visibility === 'ESCONDIDO' ? 'eye-off' : 'users'" :size="12" />
              {{ audienceLabel(c, memberNames) }}
            </BaseBadge>
          </div>
          <p v-if="!isMaster && c.revealedAt" class="text-xs text-fg-muted">Revelado {{ when(c.revealedAt) }}</p>

          <!-- eslint-disable-next-line vue/no-v-html -- passa pelo DOMPurify (renderMarkdown) -->
          <div v-if="c.body" class="prose-rpg prose-compact mt-2 text-sm text-fg" :class="{ 'line-clamp-4': !expanded.has(c.id) }" v-html="renderMarkdown(c.body)" />
          <button
            v-if="c.body.length > 180"
            type="button"
            class="mt-1 text-xs font-semibold text-accent hover:underline"
            :aria-expanded="expanded.has(c.id)"
            @click="toggleExpanded(c.id)"
          >
            {{ expanded.has(c.id) ? 'Mostrar menos' : 'Ler tudo' }}
          </button>

          <!-- Mestre: revelar / esconder / escolher jogadores / editar -->
          <div v-if="isMaster" class="mt-3 space-y-2">
            <div class="flex flex-wrap gap-1.5">
              <BaseButton v-if="c.visibility !== 'TODOS'" size="sm" :disabled="busy" @click="$emit('update', c.id, { visibility: 'TODOS' })">
                Revelar a todos
              </BaseButton>
              <BaseButton size="sm" variant="secondary" :disabled="busy || !players.length" :aria-expanded="picking === c.id" @click="togglePicking(c)">
                Escolher jogadores
              </BaseButton>
              <BaseButton v-if="c.visibility !== 'ESCONDIDO'" size="sm" variant="ghost" :disabled="busy" @click="$emit('update', c.id, { visibility: 'ESCONDIDO' })">
                Esconder
              </BaseButton>
            </div>

            <fieldset v-if="picking === c.id" class="rounded-md border border-line bg-surface p-2">
              <legend class="px-1 text-xs font-semibold text-fg-muted">Quem vê</legend>
              <label v-for="p in players" :key="p.userId" class="flex items-center gap-2 py-1 text-sm text-fg">
                <input type="checkbox" class="size-4 accent-[var(--c-accent)]" :checked="chosen.includes(p.userId)" @change="chosen = toggleShared(chosen, p.userId)" />
                {{ p.name }}
              </label>
              <div class="mt-1 flex justify-end gap-2">
                <BaseButton size="sm" variant="ghost" @click="picking = null">Cancelar</BaseButton>
                <BaseButton size="sm" :disabled="busy || !chosen.length" @click="revealToChosen(c.id)">Revelar para {{ chosen.length || '…' }}</BaseButton>
              </div>
            </fieldset>

            <div class="flex flex-wrap items-center gap-1 border-t border-line pt-2">
              <button type="button" :class="iconButton" :aria-label="`Editar ${c.title}`" title="Editar" @click="startEdit(c)">
                <AppIcon name="edit" :size="16" />
              </button>
              <label :class="iconButton" :title="c.imageUrl ? 'Trocar imagem' : 'Pôr imagem'">
                <AppIcon name="image" :size="16" />
                <span class="sr-only">{{ c.imageUrl ? 'Trocar imagem' : 'Pôr imagem' }} de {{ c.title }}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" @change="onImage(c.id, $event)" />
              </label>
              <button v-if="c.imageUrl" type="button" :class="iconButton" :aria-label="`Tirar a imagem de ${c.title}`" title="Tirar imagem" @click="$emit('remove-image', c.id)">
                <AppIcon name="x" :size="16" />
              </button>
              <span class="flex-1" />
              <template v-if="confirmingDelete === c.id">
                <span class="text-xs text-fg-muted">Apagar?</span>
                <BaseButton size="sm" variant="danger" :disabled="busy" @click="$emit('remove', c.id); confirmingDelete = null">Apagar</BaseButton>
                <BaseButton size="sm" variant="ghost" @click="confirmingDelete = null">Não</BaseButton>
              </template>
              <button v-else type="button" :class="iconButton" class="hover:text-danger" :aria-label="`Apagar ${c.title}`" title="Apagar" @click="confirmingDelete = c.id">
                <AppIcon name="trash" :size="16" />
              </button>
            </div>
          </div>
        </div>
      </li>
    </ul>
    </div>
  </TableDrawer>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseTabs, { type TabItem } from '@/components/ui/BaseTabs.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import TableDrawer from './TableDrawer.vue'
import JournalTab from './JournalTab.vue'
import { CONTENT_LIMITS, audienceLabel, toggleShared } from '@/domain/contents'
import { renderMarkdown } from '@/utils/markdown'
import type { ContentUpdateInput, JournalEntry, JournalInput, TableContent } from '@/types/campaign.types'
import type { TableMember } from '@/types/table.types'

export type CampaignTab = 'contents' | 'journal'

const props = defineProps<{
  isMaster: boolean
  myId: number | undefined
  contents: TableContent[]
  members: TableMember[]
  loading: boolean
  busy: boolean
  /** Conteúdos revelados que o jogador ainda não viu (marca a aba). */
  unseen?: number
  journal: JournalEntry[]
  journalLoading: boolean
  journalHasOlder: boolean
}>()
const tab = defineModel<CampaignTab>('tab', { default: 'contents' })
const TABS = computed<TabItem<CampaignTab>[]>(() => [
  { id: 'contents', label: 'Conteúdos', badge: !!props.unseen },
  { id: 'journal', label: 'Registro' },
])
const emit = defineEmits<{
  close: []
  'journal-create': [input: JournalInput]
  'journal-update': [entryId: number, input: JournalInput]
  'journal-remove': [entryId: number]
  'journal-older': []
  create: [input: { title: string; body: string }]
  update: [contentId: number, input: ContentUpdateInput]
  remove: [contentId: number]
  'upload-image': [contentId: number, file: File]
  'remove-image': [contentId: number]
}>()

const iconButton =
  'flex size-8 cursor-pointer items-center justify-center rounded-md text-fg-muted hover:bg-surface hover:text-fg focus-within:ring-2 focus-within:ring-accent/60 focus-visible:outline-none'

const players = computed(() => props.members.filter((m) => m.role === 'JOGADOR'))
const memberNames = computed(() => new Map(props.members.map((m) => [m.userId, m.name])))

const form = ref<{ id: number | null; title: string | number; body: string | null } | null>(null)
const picking = ref<number | null>(null)
const chosen = ref<number[]>([])
const confirmingDelete = ref<number | null>(null)
const expanded = reactive(new Set<number>())

function startCreate() {
  form.value = { id: null, title: '', body: '' }
}

function startEdit(c: TableContent) {
  form.value = { id: c.id, title: c.title, body: c.body }
}

function save() {
  if (!form.value) return
  const input = { title: String(form.value.title).trim(), body: form.value.body ?? '' }
  if (form.value.id) emit('update', form.value.id, input)
  else emit('create', input)
  form.value = null
}

function togglePicking(c: TableContent) {
  if (picking.value === c.id) {
    picking.value = null
    return
  }
  picking.value = c.id
  chosen.value = c.visibility === 'ESCOLHIDOS' ? [...c.sharedWith] : []
}

function revealToChosen(contentId: number) {
  emit('update', contentId, { visibility: 'ESCOLHIDOS', sharedWith: chosen.value })
  picking.value = null
}

function onImage(contentId: number, event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) emit('upload-image', contentId, file)
  input.value = ''
}

function toggleExpanded(id: number) {
  if (expanded.has(id)) expanded.delete(id)
  else expanded.add(id)
}

function when(iso: string): string {
  const date = new Date(iso)
  const sameDay = date.toDateString() === new Date().toDateString()
  return sameDay
    ? `às ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
    : `em ${date.toLocaleDateString('pt-BR')}`
}
</script>
