<template>
  <AppLayout>
    <header class="mb-6 flex items-center justify-between gap-4">
      <div>
        <h1 class="font-display text-2xl font-bold text-fg">Meus personagens</h1>
        <p v-if="store.pagination" class="mt-0.5 text-sm text-fg-faint">
          {{ store.pagination.total }} {{ store.pagination.total === 1 ? 'personagem' : 'personagens' }}
        </p>
      </div>
      <BaseButton to="/characters/new">
        <AppIcon name="plus" :size="16" /> <span class="hidden sm:inline">Novo personagem</span><span class="sm:hidden">Novo</span>
      </BaseButton>
    </header>

    <StateMessage v-if="store.loading" tone="loading">Carregando personagens...</StateMessage>

    <StateMessage v-else-if="store.error" tone="error">
      {{ store.error }}
      <template #action>
        <BaseButton variant="secondary" size="sm" @click="store.fetchCharacters(currentPage)">Tentar de novo</BaseButton>
      </template>
    </StateMessage>

    <StateMessage v-else-if="store.characters.length === 0" icon="users">
      Nenhum personagem criado ainda.
      <template #action>
        <BaseButton to="/characters/new">Criar meu primeiro personagem</BaseButton>
      </template>
    </StateMessage>

    <template v-else>
      <div class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <CharacterCard v-for="character in store.characters" :key="character.id" :character="character" @delete="deleteTargetId = $event" />

        <RouterLink
          to="/characters/new"
          class="flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong
                 text-sm text-fg-faint transition-colors hover:border-accent hover:text-accent"
        >
          <AppIcon name="plus" :size="20" />
          Criar novo personagem
        </RouterLink>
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
import { computed, onMounted, ref } from 'vue'
import AppLayout from '@/layouts/AppLayout.vue'
import CharacterCard from '@/components/character/CharacterCard.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { useCharacterStore } from '@/stores/character.store'
import { useToast } from '@/composables/useToast'

const toast = useToast()
const store = useCharacterStore()

const deleteTargetId = ref<number | null>(null)
const deleting = ref(false)

const deleteTarget = computed(() => store.characters.find((c) => c.id === deleteTargetId.value) ?? null)
const currentPage = computed(() => store.pagination?.page ?? 1)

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
