<template>
  <AppLayout wide>
    <header class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div class="min-w-0">
        <h1 class="font-display text-2xl font-bold text-fg sm:text-3xl">Classes</h1>
        <p class="mt-0.5 text-sm text-fg-faint">
          As oficiais do RPG Maker e as que você cria, para o RPG Maker ou para outro sistema (Cavaleiro, Mago, Arqueiro…).
        </p>
      </div>
      <BaseButton class="shrink-0" @click="router.push({ name: 'class-new' })">
        <AppIcon name="plus" :size="16" /> <span class="hidden sm:inline">Nova classe</span><span class="sm:hidden">Nova</span>
      </BaseButton>
    </header>

    <StateMessage v-if="loading" tone="loading">Abrindo as classes...</StateMessage>

    <StateMessage v-else-if="error" tone="error">
      {{ error }}
      <template #action>
        <BaseButton variant="secondary" size="sm" @click="load">Tentar de novo</BaseButton>
      </template>
    </StateMessage>

    <template v-else>
      <div class="mb-4 flex flex-wrap items-end gap-3">
        <BaseInput v-model="query" class="w-full max-w-sm" label="Buscar" placeholder="Nome, descrição ou sistema" :hint="hint" />
        <BaseSelect v-if="systemFilterOptions.length > 2" v-model="systemFilter" class="w-full sm:w-64" label="Sistema" :options="systemFilterOptions" />
      </div>

      <p v-if="!groups.length" class="text-fg-muted">Nenhuma classe encontrada{{ query ? ` com “${query}”` : '' }}.</p>

      <section v-for="group in groups" :key="group.key" class="mb-8" :data-testid="`class-group-${group.key}`">
        <SectionTitle>{{ group.title }}</SectionTitle>
        <ul class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
          <li v-for="c in group.items" :key="c.id">
            <article class="frame flex h-full flex-col gap-2 rounded-md p-4">
              <div class="flex items-start gap-2">
                <h2 class="min-w-0 flex-1 break-words font-display text-lg leading-snug font-bold" :class="c.archetype ? ARCHETYPES[c.archetype].colorClass : 'text-fg'">
                  {{ c.name }}
                </h2>
                <BaseBadge v-if="c.official" tone="accent">Oficial</BaseBadge>
                <BaseBadge v-else-if="c.isMine" :tone="c.isPublic ? 'accent' : 'neutral'">{{ c.isPublic ? 'Pública' : 'Privada' }}</BaseBadge>
              </div>
              <p class="text-sm text-fg-muted">{{ classSubtitle(c) }}</p>
              <p v-if="!c.official && !c.isMine && c.ownerName" class="text-xs text-fg-faint">Por {{ c.ownerName }}</p>
              <p v-if="c.description" class="line-clamp-3 text-sm text-fg-muted">{{ c.description }}</p>
              <p v-if="c.characterCount" class="text-xs text-fg-faint">
                {{ c.characterCount === 1 ? 'Em 1 ficha' : `Em ${c.characterCount} fichas` }}
              </p>
              <div class="mt-auto flex flex-wrap gap-1 pt-1">
                <BaseButton variant="ghost" size="sm" @click="viewing = c"><AppIcon name="eye" :size="14" /> Ver</BaseButton>
                <BaseButton v-if="c.isMine" variant="ghost" size="sm" :to="{ name: 'class-edit', params: { id: c.id } }">
                  <AppIcon name="edit" :size="14" /> Editar
                </BaseButton>
                <BaseButton v-else variant="ghost" size="sm" :loading="copying === c.id" @click="copy(c)">
                  <AppIcon name="copy" :size="14" /> Fazer uma cópia
                </BaseButton>
              </div>
            </article>
          </li>
        </ul>
      </section>
    </template>

    <ClassDetailModal v-if="viewing" :rpg-class="viewing" @close="viewing = null" />
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import ClassDetailModal from '@/components/character/ClassDetailModal.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { classesApi } from '@/api/classes.api'
import { useToast } from '@/composables/useToast'
import { CLASS_LIMITS, classSubtitle, groupClasses, searchClasses } from '@/domain/classes'
import { ARCHETYPES } from '@/domain/labels'
import type { RPGClass } from '@/types/character.types'

const router = useRouter()
const toast = useToast()

const classes = ref<RPGClass[]>([])
const loading = ref(true)
const error = ref('')
const query = ref<string | number>('')
/** 0 = todos os sistemas. */
const systemFilter = ref(0)
const viewing = ref<RPGClass | null>(null)
const copying = ref(0)

const systemFilterOptions = computed(() => {
  const seen = new Map(classes.value.map((c) => [c.system.id, c.system.name]))
  return [{ value: 0, label: 'Todos os sistemas' }, ...[...seen].map(([value, label]) => ({ value, label }))]
})

const groups = computed(() =>
  groupClasses(searchClasses(classes.value, String(query.value)).filter((c) => !systemFilter.value || c.system.id === systemFilter.value)),
)
const hint = computed(() => `${classes.value.filter((c) => c.isMine).length} de ${CLASS_LIMITS.perUser} classes suas`)

async function load() {
  loading.value = true
  error.value = ''
  try {
    classes.value = (await classesApi.getAll()).data
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Não foi possível abrir as classes.'
  } finally {
    loading.value = false
  }
}

async function copy(c: RPGClass) {
  copying.value = c.id
  try {
    const { data } = await classesApi.copy(c.id)
    toast.success('Cópia criada. Agora é só adaptar.')
    router.push({ name: 'class-edit', params: { id: data.id } })
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível copiar a classe.')
  } finally {
    copying.value = 0
  }
}

onMounted(load)
</script>
