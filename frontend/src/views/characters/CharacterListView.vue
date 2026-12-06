<template>
  <AppLayout wide>
    <!-- No computador a tela inteira é usada: a grade estica até o fim da janela -->
    <div class="flex flex-col xl:min-h-[calc(100dvh-4rem)]">
    <header class="mb-6 flex items-center justify-between gap-4">
      <div class="min-w-0">
        <h1 class="font-display text-2xl font-bold text-fg sm:text-3xl">Meus personagens</h1>
        <p v-if="store.pagination" class="mt-0.5 text-sm text-fg-faint">{{ totalLabel }}</p>
      </div>
      <div class="flex shrink-0 gap-2">
        <!-- Importar: lê um .json exportado e abre o formulário de novo personagem preenchido -->
        <BaseButton variant="secondary" :loading="importing" title="Importar personagem de um arquivo .json" @click="fileInput?.click()">
          <AppIcon v-if="!importing" name="upload" :size="16" /> <span class="hidden sm:inline">Importar</span>
          <span class="sr-only sm:hidden">Importar personagem</span>
        </BaseButton>
        <input ref="fileInput" type="file" accept=".json,application/json" class="sr-only" tabindex="-1" @change="onImportFile" />
        <BaseButton :to="newLink">
          <AppIcon name="plus" :size="16" /> <span class="hidden sm:inline">{{ store.kind === 'NPC' ? 'Novo NPC' : 'Novo personagem' }}</span><span class="sm:hidden">Novo</span>
        </BaseButton>
      </div>
    </header>

    <!-- Personagens de jogador e NPCs (do Mestre) -->
    <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
      <FilterChips :model-value="store.kind" label="Tipo" :options="KIND_FILTERS" @update:model-value="changeKind" />
      <!-- Fichas separadas por sistema de RPG (só aparece quando há mais de um sistema) -->
      <BaseSelect
        v-if="systems.length > 1"
        :model-value="store.systemId"
        class="w-full sm:w-64"
        label="Sistema de RPG"
        :options="systemFilterOptions(systems)"
        @update:model-value="changeSystem"
      />
      <!-- Fichas por mundo (só aparece quando você tem ou joga em algum mundo) -->
      <BaseSelect
        v-if="worlds.length"
        :model-value="store.worldId"
        class="w-full sm:w-64"
        label="Mundo"
        :options="worldSelectFilterOptions(worlds)"
        @update:model-value="changeWorld"
      />
    </div>

    <StateMessage v-if="store.loading" tone="loading">Carregando personagens...</StateMessage>

    <StateMessage v-else-if="store.error" tone="error">
      {{ store.error }}
      <template #action>
        <BaseButton variant="secondary" size="sm" @click="store.fetchCharacters(currentPage)">Tentar de novo</BaseButton>
      </template>
    </StateMessage>

    <StateMessage v-else-if="store.characters.length === 0" icon="users">
      {{ emptyLabel }}
      <template #action>
        <BaseButton :to="newLink">{{ store.kind === 'NPC' ? 'Criar um NPC' : 'Criar meu primeiro personagem' }}</BaseButton>
      </template>
    </StateMessage>

    <template v-else>
      <!-- 6 por página: 1 coluna no celular, 2 no tablet, 3 no computador (2 linhas que dividem a altura) -->
      <div
        class="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 xl:flex-1 xl:grid-cols-3"
        :class="store.characters.length > 3 && 'xl:grid-rows-2'"
      >
        <CharacterCard v-for="character in store.characters" :key="character.id" :character="character" @delete="deleteTargetId = $event" />
      </div>

      <nav
        v-if="store.pagination && store.pagination.totalPages > 1"
        class="flex items-center justify-center gap-2"
        aria-label="Paginação"
      >
        <BaseButton variant="secondary" size="sm" :disabled="currentPage === 1" @click="changePage(currentPage - 1)">
          <AppIcon name="chevron-left" :size="14" /> Anterior
        </BaseButton>
        <span class="px-2 text-sm text-fg-muted">{{ currentPage }} / {{ store.pagination.totalPages }}</span>
        <BaseButton
          variant="secondary"
          size="sm"
          :disabled="currentPage === store.pagination.totalPages"
          @click="changePage(currentPage + 1)"
        >
          Próxima <AppIcon name="chevron-right" :size="14" />
        </BaseButton>
      </nav>
    </template>
    </div>

    <BaseModal
      v-if="deleteTarget"
      size="sm"
      title="Excluir personagem"
      :description="`${deleteTarget.name} será apagado para sempre. Essa ação não pode ser desfeita.`"
      @close="deleteTargetId = null"
    >
      <template #footer>
        <BaseButton variant="secondary" class="flex-1" @click="deleteTargetId = null">Cancelar</BaseButton>
        <BaseButton variant="danger" class="flex-1" :loading="deleting" @click="confirmDelete">
          {{ deleting ? 'Excluindo...' : 'Excluir' }}
        </BaseButton>
      </template>
    </BaseModal>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import CharacterCard from '@/components/character/CharacterCard.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import FilterChips from '@/components/ui/FilterChips.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import { systemsApi } from '@/api/systems.api'
import { systemFilterOptions } from '@/domain/systems'
import { worldsApi } from '@/api/worlds.api'
import { NO_WORLD, worldSelectFilterOptions } from '@/domain/worlds'
import type { WorldSummary } from '@/types/world.types'
import type { SystemSummary } from '@/types/system.types'
import { KIND_FILTERS, type KindFilter } from '@/domain/npc'
import { useCharacterStore } from '@/stores/character.store'
import { useToast } from '@/composables/useToast'
import { readCharacterFile, setPendingImport } from '@/composables/useCharacterImport'

const toast = useToast()
const store = useCharacterStore()

const deleteTargetId = ref<number | null>(null)
const deleting = ref(false)

const deleteTarget = computed(() => store.characters.find((c) => c.id === deleteTargetId.value) ?? null)
const currentPage = computed(() => store.pagination?.page ?? 1)

const totalLabel = computed(() => {
  const total = store.pagination?.total ?? 0
  if (store.kind === 'NPC') return `${total} ${total === 1 ? 'NPC' : 'NPCs'}`
  return `${total} ${total === 1 ? 'personagem' : 'personagens'}`
})

/** "Novo" já vem com o tipo e o sistema do filtro. */
const newLink = computed(() => {
  const query = new URLSearchParams()
  if (store.kind === 'NPC') query.set('kind', 'NPC')
  if (store.systemId) query.set('systemId', String(store.systemId))
  const qs = query.toString()
  return qs ? `/characters/new?${qs}` : '/characters/new'
})

const systems = ref<SystemSummary[]>([])
const worlds = ref<WorldSummary[]>([])

const emptyLabel = computed(() => {
  const what = store.kind === 'NPC' ? 'Nenhum NPC' : 'Nenhum personagem'
  const system = store.systemId ? systems.value.find((s) => s.id === store.systemId) : null
  const world = store.worldId > 0 ? worlds.value.find((w) => w.id === store.worldId) : null
  if (world) return `${what} em ${world.name} ainda.`
  if (store.worldId === NO_WORLD) return `${what} sem mundo.`
  return system ? `${what} de ${system.name} ainda.` : `${what} criado ainda.`
})

function changeSystem(id: number) {
  store.systemId = id
  store.fetchCharacters(1)
}

function changeWorld(id: number) {
  store.worldId = id
  store.fetchCharacters(1)
}

function changeKind(kind: KindFilter) {
  store.kind = kind
  store.fetchCharacters(1)
}

const router = useRouter()
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const importing = ref(false)

async function onImportFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = '' // permite escolher o mesmo arquivo de novo
  if (!file) return

  importing.value = true
  try {
    const result = await readCharacterFile(file)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    setPendingImport(result.file)
    router.push('/characters/new')
  } catch {
    toast.error('Não foi possível ler o arquivo.')
  } finally {
    importing.value = false
  }
}

onMounted(async () => {
  store.fetchCharacters(1)
  // Sem a lista, o filtro de mundo só não aparece
  worldsApi.list().then(({ data }) => (worlds.value = data), () => {})
  try {
    systems.value = (await systemsApi.list()).data
  } catch {
    // Sem a lista, o filtro de sistema só não aparece
  }
})

async function confirmDelete() {
  if (deleteTargetId.value === null) return
  deleting.value = true

  try {
    await store.deleteCharacter(deleteTargetId.value)
    deleteTargetId.value = null
    toast.success('Personagem excluído.')
  } catch {
    toast.error('Erro ao excluir personagem.')
  } finally {
    deleting.value = false
  }
}

function changePage(page: number) {
  store.fetchCharacters(page)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>
