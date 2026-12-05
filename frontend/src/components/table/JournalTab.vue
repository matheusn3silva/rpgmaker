<template>
  <div>
    <p class="mb-3 text-sm text-fg-muted">O diário da mesa: o que aconteceu em cada sessão. Todos leem e todos podem escrever.</p>

    <form v-if="form" class="mb-4 space-y-2 rounded-lg border border-line p-3" @submit.prevent="save">
      <BaseInput v-model="form.title" label="Título" required :maxlength="JOURNAL_LIMITS.title" placeholder="Sessão 3: a cripta" />
      <BaseTextarea
        v-model="form.body"
        label="O que aconteceu"
        required
        :rows="6"
        :maxlength="JOURNAL_LIMITS.body"
        hint="Aceita Markdown: **negrito**, *itálico*, listas com -."
      />
      <div class="flex justify-end gap-2">
        <BaseButton variant="ghost" size="sm" @click="form = null">Cancelar</BaseButton>
        <BaseButton type="submit" size="sm" :disabled="busy || !canSave">{{ form.id ? 'Salvar' : 'Publicar' }}</BaseButton>
      </div>
    </form>
    <BaseButton v-else class="mb-4 w-full" size="sm" variant="secondary" @click="form = { id: null, title: '', body: '' }">
      <AppIcon name="edit" :size="16" /> Escrever no registro
    </BaseButton>

    <StateMessage v-if="loading && !entries.length" tone="loading">Carregando…</StateMessage>
    <p v-else-if="!entries.length" class="text-sm text-fg-muted">Nada escrito ainda. Que tal resumir a última sessão?</p>

    <ol class="space-y-3">
      <li v-for="e in entries" :key="e.id" class="rounded-lg border border-line p-3" :data-testid="`journal-${e.id}`">
        <div class="flex items-start gap-2">
          <div class="min-w-0 flex-1">
            <h3 class="font-display font-bold break-words text-fg">{{ e.title }}</h3>
            <p class="text-xs text-fg-muted">{{ entryByline(e) }}</p>
          </div>
          <template v-if="canEditJournalEntry(e, { userId: myId, isMaster })">
            <button type="button" :class="iconButton" :aria-label="`Editar ${e.title}`" title="Editar" @click="form = { id: e.id, title: e.title, body: e.body }">
              <AppIcon name="edit" :size="16" />
            </button>
            <button
              v-if="confirmingDelete !== e.id"
              type="button"
              :class="iconButton"
              class="hover:text-danger"
              :aria-label="`Apagar ${e.title}`"
              title="Apagar"
              @click="confirmingDelete = e.id"
            >
              <AppIcon name="trash" :size="16" />
            </button>
          </template>
        </div>
        <div v-if="confirmingDelete === e.id" class="mt-2 flex items-center justify-end gap-2">
          <span class="text-xs text-fg-muted">Apagar esta entrada?</span>
          <BaseButton size="sm" variant="danger" :disabled="busy" @click="$emit('remove', e.id); confirmingDelete = null">Apagar</BaseButton>
          <BaseButton size="sm" variant="ghost" @click="confirmingDelete = null">Não</BaseButton>
        </div>

        <!-- eslint-disable-next-line vue/no-v-html -- passa pelo DOMPurify (renderMarkdown) -->
        <div class="prose-rpg prose-compact mt-2 text-sm text-fg" :class="{ 'line-clamp-5': !expanded.has(e.id) }" v-html="renderMarkdown(e.body)" />
        <button
          v-if="e.body.length > 240"
          type="button"
          class="mt-1 text-xs font-semibold text-accent hover:underline"
          :aria-expanded="expanded.has(e.id)"
          @click="toggleExpanded(e.id)"
        >
          {{ expanded.has(e.id) ? 'Mostrar menos' : 'Ler tudo' }}
        </button>
      </li>
    </ol>

    <BaseButton v-if="hasOlder" class="mt-3 w-full" size="sm" variant="ghost" :disabled="loading" @click="$emit('older')">
      Ver entradas anteriores
    </BaseButton>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { canEditJournalEntry, entryByline, JOURNAL_LIMITS } from '@/domain/journal'
import { renderMarkdown } from '@/utils/markdown'
import type { JournalEntry, JournalInput } from '@/types/campaign.types'

defineProps<{ entries: JournalEntry[]; myId: number | undefined; isMaster: boolean; loading: boolean; hasOlder: boolean; busy: boolean }>()
const emit = defineEmits<{
  create: [input: JournalInput]
  update: [entryId: number, input: JournalInput]
  remove: [entryId: number]
  older: []
}>()

const iconButton =
  'flex size-8 shrink-0 items-center justify-center rounded-md text-fg-muted hover:bg-raised hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none'

const form = ref<{ id: number | null; title: string | number; body: string | null } | null>(null)
const confirmingDelete = ref<number | null>(null)
const expanded = reactive(new Set<number>())

const canSave = computed(() => !!form.value && String(form.value.title).trim() !== '' && (form.value.body ?? '').trim() !== '')

function save() {
  if (!form.value || !canSave.value) return
  const input = { title: String(form.value.title).trim(), body: (form.value.body ?? '').trim() }
  if (form.value.id) emit('update', form.value.id, input)
  else emit('create', input)
  form.value = null
}

function toggleExpanded(id: number) {
  if (expanded.has(id)) expanded.delete(id)
  else expanded.add(id)
}
</script>
