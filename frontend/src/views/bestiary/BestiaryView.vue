<template>
  <AppLayout wide>
    <header class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div class="min-w-0">
        <h1 class="font-display text-2xl font-bold text-fg sm:text-3xl">Bestiário</h1>
        <p class="mt-0.5 text-sm text-fg-faint">Monstros, mini-chefes e chefões salvos para colocar em qualquer mesa sua. Só você vê. (NPCs ficam em Personagens.)</p>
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
        <div class="mb-6 flex flex-wrap gap-1" role="radiogroup" aria-label="Tipo de ficha">
          <button
            v-for="option in KIND_FILTERS"
            :key="option.value"
            type="button"
            role="radio"
            :aria-checked="kind === option.value"
            class="h-9 rounded-full border px-3 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
            :class="kind === option.value ? 'border-accent-bg bg-accent-bg text-on-accent' : 'border-line text-fg-muted hover:border-line-strong hover:text-fg'"
            @click="kind = option.value"
          >
            {{ option.label }} <span class="tabular-nums">({{ countOf(option.value) }})</span>
          </button>
        </div>
      </div>

      <p v-if="!filtered.length" class="text-fg-muted">Nenhuma criatura encontrada{{ query ? ` com “${query}”` : '' }}.</p>

      <ul class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
        <li v-for="c in filtered" :key="c.id">
          <article class="frame group relative flex h-full gap-3 rounded-md p-4 transition-colors hover:border-line-strong focus-within:border-line-strong">
            <CreatureImage :src="c.imageUrl" :name="c.name" class="size-16 shrink-0" />
            <div class="min-w-0 flex-1">
              <h2 class="line-clamp-2 break-words font-display text-lg font-bold leading-snug text-fg">
                <RouterLink
                  :to="{ name: 'creature-edit', params: { id: c.id } }"
                  class="after:absolute after:inset-0 focus-visible:outline-none group-hover:text-accent"
                >
                  {{ c.name }}
                </RouterLink>
              </h2>
              <p class="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-fg-muted">
                <BaseBadge :tone="KIND_TONE[c.kind]">{{ KIND_INFO[c.kind].short }}</BaseBadge>
                <span class="flex items-center gap-1"><AppIcon name="heart" :size="14" class="text-vitality" /> Vitalidade {{ c.maxHp }}</span>
                <span v-if="c.defense !== null">Defesa {{ c.defense }}</span>
                <span v-if="c.pulses">{{ c.pulses }} {{ c.pulses === 1 ? 'Pulso' : 'Pulsos' }}</span>
                <span v-if="c.onBoard">{{ c.onBoard === 1 ? '1 no tabuleiro' : `${c.onBoard} no tabuleiro` }}</span>
              </p>
              <p v-if="c.description || c.notes" class="mt-1.5 line-clamp-2 text-sm text-fg-muted">{{ notesPreview(c.description || c.notes) }}</p>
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
import CreatureImage from '@/components/bestiary/CreatureImage.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseBadge, { type BadgeTone } from '@/components/ui/BaseBadge.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { creaturesApi } from '@/api/creatures.api'
import { CREATURE_KINDS, CREATURE_LIMITS, KIND_INFO, notesPreview, searchCreatures } from '@/domain/bestiary'
import type { Creature, CreatureKind } from '@/types/creature.types'

const router = useRouter()

const creatures = ref<Creature[]>([])
const loading = ref(true)
const error = ref('')
const query = ref<string | number>('')

const kind = ref<CreatureKind | 'ALL'>('ALL')

const KIND_FILTERS = [{ value: 'ALL' as const, label: 'Todos' }, ...CREATURE_KINDS.map((k) => ({ value: k, label: KIND_INFO[k].short }))]
const KIND_TONE: Record<CreatureKind, BadgeTone> = { MONSTRO: 'neutral', MINI_CHEFE: 'info', CHEFE: 'danger' }
const countOf = (value: CreatureKind | 'ALL') => (value === 'ALL' ? creatures.value.length : creatures.value.filter((c) => c.kind === value).length)

const filtered = computed(() =>
  searchCreatures(
    creatures.value.filter((c) => kind.value === 'ALL' || c.kind === kind.value),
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

onMounted(load)
</script>
