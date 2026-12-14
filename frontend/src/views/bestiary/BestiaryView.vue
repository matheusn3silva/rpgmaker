<template>
  <AppLayout gallery>
    <header class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div class="min-w-0">
        <h1 class="font-display text-2xl font-bold text-fg sm:text-3xl">Bestiário</h1>
        <p class="mt-0.5 text-sm text-fg-faint">Monstros, mini-chefes e chefões salvos para colocar em qualquer mesa sua. Só você vê. (NPCs ficam no menu NPCs.)</p>
      </div>
      <BaseButton class="shrink-0" @click="router.push({ name: 'creature-new' })">
        <AppIcon name="plus" :size="16" /> <span class="hidden sm:inline">Nova criatura</span><span class="sm:hidden">Nova</span>
      </BaseButton>
    </header>

    <StateMessage v-if="loading" tone="loading">Abrindo o bestiário...</StateMessage>

    <StateMessage v-else-if="error" tone="error">
      {{ error }}
      <template #action>
        <BaseButton variant="secondary" size="sm" @click="load">Tentar de novo</BaseButton>
      </template>
    </StateMessage>

    <div
      v-else-if="!creatures.length"
      class="rounded-md border border-dashed border-line-strong px-4 py-10 text-center"
    >
      <AppIcon name="skull" :size="32" class="mx-auto mb-2 text-fg-faint" />
      <p class="font-semibold text-fg">O bestiário está vazio.</p>
      <p class="mt-1 text-sm text-fg-muted">Salve lobos, bandidos e monstros uma vez e coloque na mesa quando quiser.</p>
      <BaseButton class="mt-4" @click="router.push({ name: 'creature-new' })"><AppIcon name="plus" :size="16" /> Criar a primeira</BaseButton>
    </div>

    <template v-else>
      <div class="mb-4 flex flex-wrap items-end gap-3">
        <BaseInput v-model="query" class="w-full max-w-sm" label="Buscar" placeholder="Nome, descrição ou notas" :hint="hint" />
        <FilterChips v-model="kind" class="mb-6" label="Tipo de ficha" :options="KIND_FILTERS" :counts="counts" />
        <!-- Criaturas por mundo (só aparece quando você tem mundos) -->
        <BaseSelect v-if="worlds.length" v-model="worldFilter" class="w-full sm:w-56" label="Mundo" :options="worldSelectFilterOptions(worlds)" />
      </div>

      <p v-if="!filtered.length" class="text-fg-muted">Nenhuma criatura encontrada{{ query ? ` com “${query}”` : '' }}.</p>

      <!-- Galeria como a dos personagens, com a foto mais baixa (4:3) -->
      <GalleryGrid testid="creature-grid">
        <li v-for="c in filtered" :key="c.id">
          <CreatureCard :creature="c" />
        </li>
      </GalleryGrid>
    </template>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import CreatureCard from '@/components/bestiary/CreatureCard.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { creaturesApi } from '@/api/creatures.api'
import FilterChips from '@/components/ui/FilterChips.vue'
import GalleryGrid from '@/components/ui/GalleryGrid.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import { worldsApi } from '@/api/worlds.api'
import { matchesWorld, worldSelectFilterOptions } from '@/domain/worlds'
import type { WorldSummary } from '@/types/world.types'
import {
  countByCreatureKind,
  CREATURE_KIND_FILTERS,
  CREATURE_LIMITS,
  filterByCreatureKind,
  searchCreatures,
  type CreatureKindFilter,
} from '@/domain/bestiary'
import type { Creature } from '@/types/creature.types'

const router = useRouter()

const creatures = ref<Creature[]>([])
const loading = ref(true)
const error = ref('')
const query = ref<string | number>('')

const kind = ref<CreatureKindFilter>('ALL')
const KIND_FILTERS = CREATURE_KIND_FILTERS
const counts = computed(() => countByCreatureKind(creatures.value))

/** Filtro por mundo: 0 = todos, -1 = sem mundo (`domain/worlds.ts`). Só os mundos do Mestre. */
const worlds = ref<WorldSummary[]>([])
const worldFilter = ref(0)

const filtered = computed(() =>
  searchCreatures(
    filterByCreatureKind(creatures.value, kind.value).filter((c) => matchesWorld(c, worldFilter.value)),
    String(query.value),
  ),
)
const hint = computed(() => `${creatures.value.length} de ${CREATURE_LIMITS.perUser} criaturas`)

async function load() {
  loading.value = true
  error.value = ''
  try {
    creatures.value = (await creaturesApi.list()).data
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Não foi possível abrir o bestiário.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  load()
  worldsApi.list().then(({ data }) => (worlds.value = data.filter((w) => w.isMine)), () => {})
})
</script>
