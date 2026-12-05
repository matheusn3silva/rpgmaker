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
        <BaseButton :to="store.kind === 'NPC' ? '/characters/new?kind=NPC' : '/characters/new'">
          <AppIcon name="plus" :size="16" /> <span class="hidden sm:inline">{{ store.kind === 'NPC' ? 'Novo NPC' : 'Novo personagem' }}</span><span class="sm:hidden">Novo</span>
        </BaseButton>
      </div>
    </header>

    <!-- Personagens de jogador e NPCs (do Mestre) -->
    <FilterChips :model-value="store.kind" class="mb-5" label="Tipo" :options="KIND_FILTERS" @update:model-value="changeKind" />

    <StateMessage v-if="store.loading" tone="loading">Carregando personagens...</StateMessage>

    <StateMessage v-else-if="store.error" tone="error">
      {{ store.error }}
      <template #action>
        <BaseButton variant="secondary" size="sm" @click="store.fetchCharacters(currentPage)">Tentar de novo</BaseButton>
      </template>
    </StateMessage>

    <StateMessage v-else-if="store.characters.length === 0" icon="users">
      {{ store.kind === 'NPC' ? 'Nenhum NPC criado ainda.' : 'Nenhum personagem criado ainda.' }}
      <template #action>
        <BaseButton v-if="store.kind === 'NPC'" to="/characters/new?kind=NPC">Criar um NPC</BaseButton>
        <BaseButton v-else to="/characters/new">Criar meu primeiro personagem</BaseButton>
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

onMounted(() => store.fetchCharacters(1))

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
