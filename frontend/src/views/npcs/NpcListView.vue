<template>
  <AppLayout wide>
    <header class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div class="min-w-0">
        <h1 class="font-display text-2xl font-bold text-fg sm:text-3xl">NPCs</h1>
        <p class="mt-0.5 text-sm text-fg-faint">Aliados, rivais, informantes e vilões das suas mesas. Só você vê a ficha; na mesa, os jogadores veem só a peça.</p>
      </div>
      <BaseButton class="shrink-0" @click="router.push({ name: 'npc-new' })">
        <AppIcon name="plus" :size="16" /> <span class="hidden sm:inline">Novo NPC</span><span class="sm:hidden">Novo</span>
      </BaseButton>
    </header>

    <StateMessage v-if="loading" tone="loading">Abrindo os NPCs...</StateMessage>

    <StateMessage v-else-if="error" tone="error">
      {{ error }}
      <template #action>
        <BaseButton variant="secondary" size="sm" @click="load">Tentar de novo</BaseButton>
      </template>
    </StateMessage>

    <div v-else-if="!npcs.length" class="rounded-md border border-dashed border-line-strong px-4 py-10 text-center">
      <AppIcon name="mask" :size="32" class="mx-auto mb-2 text-fg-faint" />
      <p class="font-semibold text-fg">Nenhum NPC ainda.</p>
      <p class="mt-1 text-sm text-fg-muted">Crie o capitão da guarda, a dona da taverna ou o vilão uma vez e coloque na mesa quando quiser.</p>
      <BaseButton class="mt-4" @click="router.push({ name: 'npc-new' })"><AppIcon name="plus" :size="16" /> Criar o primeiro</BaseButton>
    </div>

    <template v-else>
      <div class="mb-4 flex flex-wrap items-end gap-3">
        <BaseInput v-model="query" class="w-full max-w-sm" label="Buscar" placeholder="Nome, ocupação, lugar ou notas" :hint="hint" />
        <FilterChips v-model="importance" class="mb-6" label="Tipo de NPC" :options="IMPORTANCE_FILTERS" :counts="counts" />
        <!-- NPCs por sistema (só aparece quando eles são de mais de um sistema) -->
        <BaseSelect v-if="systemOptions.length" v-model="systemFilter" class="w-full sm:w-56" label="Sistema" :options="systemOptions" data-testid="npc-system-filter" />
        <!-- NPCs por mundo (só aparece quando você tem mundos) -->
        <BaseSelect v-if="worlds.length" v-model="worldFilter" class="w-full sm:w-56" label="Mundo" :options="worldSelectFilterOptions(worlds)" />
      </div>

      <p v-if="!filtered.length" class="text-fg-muted">Nenhum NPC encontrado{{ query ? ` com “${query}”` : '' }}.</p>

      <ul class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
        <li v-for="n in filtered" :key="n.id">
          <article class="frame group relative flex h-full gap-3 rounded-md p-4 transition-colors hover:border-line-strong focus-within:border-line-strong">
            <NpcImage :src="n.imageUrl" :name="n.name" class="size-16 shrink-0" />
            <div class="min-w-0 flex-1">
              <h2 class="line-clamp-2 break-words font-display text-lg leading-snug font-bold text-fg">
                <RouterLink
                  :to="{ name: 'npc-edit', params: { id: n.id } }"
                  class="after:absolute after:inset-0 focus-visible:outline-none group-hover:text-accent"
                >
                  {{ n.name }}
                </RouterLink>
              </h2>
              <p class="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-fg-muted">
                <BaseBadge v-if="usesPdfSheet(n.system)" :tone="n.importance === 'IMPORTANTE' ? 'accent' : 'neutral'">{{ IMPORTANCE_INFO[n.importance].short }}</BaseBadge>
                <BaseBadge v-else tone="info">{{ n.system.name }}</BaseBadge>
                <span v-if="n.occupation" class="truncate">{{ n.occupation }}</span>
                <span class="flex items-center gap-1"><AppIcon name="heart" :size="14" class="text-vitality" /> Vida {{ n.maxHp }}</span>
                <span v-if="usesPdfSheet(n.system) && n.relation !== 'DESCONHECIDA'">{{ RELATION_INFO[n.relation].label }}</span>
                <span v-if="n.world" class="inline-flex items-center gap-1"><AppIcon name="globe" :size="13" /> {{ n.world.name }}</span>
                <span v-if="n.onBoard">{{ n.onBoard === 1 ? '1 no tabuleiro' : `${n.onBoard} no tabuleiro` }}</span>
              </p>
              <p v-if="preview(n)" class="mt-1.5 line-clamp-2 text-sm text-fg-muted">{{ notesPreview(preview(n)) }}</p>
            </div>
          </article>
        </li>
      </ul>
    </template>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import NpcImage from '@/components/npc/NpcImage.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import FilterChips from '@/components/ui/FilterChips.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { npcsApi } from '@/api/npcs.api'
import { worldsApi } from '@/api/worlds.api'
import { notesPreview } from '@/domain/bestiary'
import {
  countByImportance,
  filterByImportance,
  IMPORTANCE_FILTERS,
  IMPORTANCE_INFO,
  matchesNpcSystem,
  NPC_LIMITS,
  npcSystemFilterOptions,
  RELATION_INFO,
  searchNpcs,
  usesPdfSheet,
  type ImportanceFilter,
} from '@/domain/npc'
import { matchesWorld, worldSelectFilterOptions } from '@/domain/worlds'
import type { Npc } from '@/types/npc.types'
import type { WorldSummary } from '@/types/world.types'

const router = useRouter()

const npcs = ref<Npc[]>([])
const loading = ref(true)
const error = ref('')
const query = ref<string | number>('')

const importance = ref<ImportanceFilter>('ALL')
const counts = computed(() => countByImportance(npcs.value))

/** Filtro por mundo: 0 = todos, -1 = sem mundo (`domain/worlds.ts`). Só os mundos do Mestre. */
const worlds = ref<WorldSummary[]>([])
const worldFilter = ref(0)

/** Filtro por sistema: 0 = todos. */
const systemFilter = ref(0)
const systemOptions = computed(() => npcSystemFilterOptions(npcs.value))

const filtered = computed(() =>
  searchNpcs(
    filterByImportance(npcs.value, importance.value).filter((n) => matchesWorld(n, worldFilter.value) && matchesNpcSystem(n, systemFilter.value)),
    String(query.value),
  ),
)

/** Prévia no cartão: a motivação (só na ficha do RPG Maker) ou as notas. */
const preview = (n: Npc) => (usesPdfSheet(n.system) && n.motivation) || n.notes
const hint = computed(() => `${npcs.value.length} de ${NPC_LIMITS.perUser} NPCs`)

async function load() {
  loading.value = true
  error.value = ''
  try {
    npcs.value = (await npcsApi.list()).data
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Não foi possível abrir os NPCs.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  load()
  worldsApi.list().then(({ data }) => (worlds.value = data.filter((w) => w.isMine)), () => {})
})
</script>
