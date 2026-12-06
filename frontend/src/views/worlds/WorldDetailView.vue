<template>
  <AppLayout>
    <RouterLink
      :to="{ name: 'worlds' }"
      class="mb-4 inline-flex items-center gap-1 rounded-md text-sm font-semibold text-fg-muted hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
    >
      <AppIcon name="chevron-left" :size="16" /> Mundos
    </RouterLink>

    <StateMessage v-if="loading" tone="loading">Abrindo o mundo...</StateMessage>

    <StateMessage v-else-if="error" tone="error">
      {{ error }}
      <template #action>
        <BaseButton variant="secondary" size="sm" @click="router.push({ name: 'worlds' })">Ver os mundos</BaseButton>
      </template>
    </StateMessage>

    <template v-else-if="world">
      <header class="mb-6">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h1 class="break-words font-display text-2xl font-bold text-fg sm:text-3xl">{{ world.name }}</h1>
            <p class="mt-1 text-sm text-fg-muted">{{ world.isMine ? 'Seu mundo: só você edita' : `Mundo de ${world.ownerName}` }}</p>
          </div>
          <div v-if="world.canEdit" class="flex shrink-0 flex-wrap gap-2">
            <BaseButton size="sm" @click="router.push({ name: 'world-edit', params: { id: world.id } })">
              <AppIcon name="edit" :size="15" /> Editar
            </BaseButton>
            <BaseButton variant="danger-ghost" size="sm" @click="confirmDelete = true">
              <AppIcon name="trash" :size="15" /> Excluir
            </BaseButton>
          </div>
        </div>
        <p v-if="world.description" class="mt-3 text-fg-muted">{{ world.description }}</p>
      </header>

      <div class="space-y-5">
        <BaseCard>
          <SectionTitle>Mesas neste mundo</SectionTitle>
          <ul v-if="world.tables.length" class="divide-y divide-line">
            <li v-for="t in world.tables" :key="t.id">
              <RouterLink
                :to="`/tables/${t.id}`"
                class="flex items-center gap-3 rounded-md px-1 py-2.5 hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
              >
                <AppIcon :name="t.role === 'MESTRE' ? 'crown' : 'board'" :size="18" class="shrink-0 text-accent" />
                <span class="min-w-0 flex-1">
                  <span class="block truncate font-semibold text-fg">{{ t.name }}</span>
                  <span class="block truncate text-sm text-fg-muted">{{ t.system.name }} · {{ memberCountLabel(t.memberCount) }}</span>
                </span>
                <BaseBadge :tone="TABLE_ROLES[t.role].tone">{{ TABLE_ROLES[t.role].label }}</BaseBadge>
              </RouterLink>
            </li>
          </ul>
          <p v-else class="text-fg-muted">
            Nenhuma mesa ainda. Ao criar uma mesa, escolha este mundo; numa mesa que já existe, troque no painel <strong class="text-fg">Mesa</strong>.
          </p>
        </BaseCard>

        <BaseCard>
          <SectionTitle>Livro do mundo</SectionTitle>
          <div v-if="world.lore.trim()" class="prose-rpg break-words" v-html="loreHtml" />
          <p v-else class="text-fg-muted">
            {{ world.canEdit ? 'O livro ainda está em branco. Toque em Editar para escrever sobre os lugares, os povos e a história.' : 'O Mestre ainda não escreveu o livro deste mundo.' }}
          </p>
        </BaseCard>
      </div>
    </template>

    <BaseModal v-if="confirmDelete && world" size="sm" title="Excluir mundo?" @close="confirmDelete = false">
      <p class="text-fg-muted">
        <strong class="text-fg">{{ world.name }}</strong> e o livro dele serão excluídos. As mesas, as fichas e as criaturas continuam, só ficam sem mundo.
      </p>
      <template #footer>
        <BaseButton variant="secondary" class="flex-1" @click="confirmDelete = false">Cancelar</BaseButton>
        <BaseButton variant="danger" class="flex-1" :loading="deleting" @click="remove">Excluir</BaseButton>
      </template>
    </BaseModal>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { worldsApi } from '@/api/worlds.api'
import { useToast } from '@/composables/useToast'
import { memberCountLabel, TABLE_ROLES } from '@/domain/table'
import { renderMarkdown } from '@/utils/markdown'
import type { WorldDetail } from '@/types/world.types'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const world = ref<WorldDetail | null>(null)
const loading = ref(true)
const error = ref('')
const confirmDelete = ref(false)
const deleting = ref(false)

const loreHtml = computed(() => renderMarkdown(world.value?.lore))

async function load(id: number) {
  loading.value = true
  error.value = ''
  try {
    world.value = (await worldsApi.get(id)).data
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Não foi possível abrir o mundo.'
  } finally {
    loading.value = false
  }
}

watch(
  () => Number(route.params.id),
  (id) => id && load(id),
  { immediate: true },
)

async function remove() {
  if (!world.value) return
  deleting.value = true
  try {
    await worldsApi.remove(world.value.id)
    toast.success('Mundo excluído.')
    router.push({ name: 'worlds' })
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível excluir o mundo.')
    confirmDelete.value = false
  } finally {
    deleting.value = false
  }
}
</script>
