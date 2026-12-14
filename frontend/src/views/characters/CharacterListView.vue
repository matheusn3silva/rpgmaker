<template>
  <AppLayout wide>
    <!-- Largura máxima = 4 cartões de 18rem + os espaços: em telas grandes os cartões param de crescer (pedido do autor em 2026-12-14) -->
    <div class="mx-auto flex w-full max-w-[75.75rem] flex-col">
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
          <AppIcon name="plus" :size="16" /> <span class="hidden sm:inline">Novo personagem</span><span class="sm:hidden">Novo</span>
        </BaseButton>
      </div>
    </header>

    <!-- Busca pelo nome (no servidor: vale para todas as páginas) e filtros; NPCs ficam no menu NPCs -->
    <div class="mb-5 flex flex-wrap items-end gap-3">
      <BaseInput
        v-model="searchText"
        class="w-full sm:w-72"
        label="Buscar"
        placeholder="Nome do personagem"
        :maxlength="CHARACTER_SEARCH_MAX"
        data-testid="character-search"
      />
      <!-- Fichas separadas por sistema de RPG (só aparece quando há mais de um sistema) -->
      <BaseSelect
        v-if="systems.length > 1"
        :model-value="store.systemId"
        class="min-w-0 flex-1 basis-36 sm:w-64 sm:flex-none"
        label="Sistema de RPG"
        :options="systemFilterOptions(systems)"
        @update:model-value="changeSystem"
      />
      <!-- Fichas por mundo (só aparece quando você tem ou joga em algum mundo) -->
      <BaseSelect
        v-if="worlds.length"
        :model-value="store.worldId"
        class="min-w-0 flex-1 basis-36 sm:w-64 sm:flex-none"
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
      <template v-if="!searching" #action>
        <BaseButton :to="newLink">Criar meu primeiro personagem</BaseButton>
      </template>
    </StateMessage>

    <template v-else>
      <!-- Galeria: as colunas seguem a largura da lista (@container), não a da tela, para o cartão ficar entre ~11 e 18rem:
           2 por linha no celular, 3 no tablet, 4 no computador (pedido do autor em 2026-12-14) -->
      <div class="@container mb-6">
        <ul class="grid grid-cols-2 gap-3 sm:gap-4 @xl:grid-cols-3 @4xl:grid-cols-4 lg:gap-5" data-testid="character-grid">
          <li v-for="character in store.characters" :key="character.id">
            <CharacterCard :character="character" @delete="deleteTargetId = $event" />
          </li>
        </ul>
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
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import CharacterCard from '@/components/character/CharacterCard.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import { CHARACTER_SEARCH_DELAY_MS, CHARACTER_SEARCH_MAX, searchQuery } from '@/domain/character-list'
import { systemsApi } from '@/api/systems.api'
import { systemFilterOptions } from '@/domain/systems'
import { worldsApi } from '@/api/worlds.api'
import { NO_WORLD, worldSelectFilterOptions } from '@/domain/worlds'
import type { WorldSummary } from '@/types/world.types'
import type { SystemSummary } from '@/types/system.types'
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
  return `${total} ${total === 1 ? 'personagem' : 'personagens'}`
})

/** "Novo" já vem com o sistema do filtro. */
const newLink = computed(() => {
  const query = new URLSearchParams()
  if (store.systemId) query.set('systemId', String(store.systemId))
  const qs = query.toString()
  return qs ? `/characters/new?${qs}` : '/characters/new'
})

const systems = ref<SystemSummary[]>([])
const worlds = ref<WorldSummary[]>([])

// ── Busca pelo nome: espera a pessoa parar de digitar e volta à primeira página ──
const searchText = ref(store.search)
const searching = computed(() => !!searchQuery(store.search))
let searchTimer = 0
watch(searchText, (text) => {
  window.clearTimeout(searchTimer)
  searchTimer = window.setTimeout(() => {
    if (searchQuery(text) === searchQuery(store.search)) return
    store.search = text
    store.fetchCharacters(1)
  }, CHARACTER_SEARCH_DELAY_MS)
})
onBeforeUnmount(() => window.clearTimeout(searchTimer))

const emptyLabel = computed(() => {
  const what = 'Nenhum personagem'
  const term = searchQuery(store.search)
  if (term) return `${what} com “${term}”.`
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
