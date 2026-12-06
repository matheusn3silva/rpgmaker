<template>
  <AppLayout wide>
    <header class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div class="min-w-0">
        <h1 class="font-display text-2xl font-bold text-fg sm:text-3xl">Sistemas de RPG</h1>
        <p class="mt-0.5 text-sm text-fg-faint">As regras que cada mesa usa. Use um existente ou crie o seu.</p>
      </div>
      <BaseButton class="shrink-0" @click="router.push({ name: 'system-new' })">
        <AppIcon name="plus" :size="16" /> <span class="hidden sm:inline">Criar sistema</span><span class="sm:hidden">Criar</span>
      </BaseButton>
    </header>

    <StateMessage v-if="loading" tone="loading">Carregando sistemas...</StateMessage>

    <StateMessage v-else-if="error" tone="error">
      {{ error }}
      <template #action>
        <BaseButton variant="secondary" size="sm" @click="load">Tentar de novo</BaseButton>
      </template>
    </StateMessage>

    <div v-else class="space-y-8">
      <section v-for="group in SYSTEM_GROUPS" :key="group.id" :aria-labelledby="`grupo-${group.id}`">
        <h2 :id="`grupo-${group.id}`" class="sr-only">{{ group.label }}</h2>
        <SectionTitle aria-hidden="true">{{ group.label }}</SectionTitle>

        <p v-if="!groups[group.id].length" class="rounded-md border border-dashed border-line-strong px-4 py-5 text-center text-sm text-fg-muted">
          {{ group.empty }}
        </p>

        <ul v-else class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
          <li v-for="s in groups[group.id]" :key="s.id">
            <article class="frame group relative flex h-full flex-col gap-3 rounded-md p-4 transition-colors hover:border-line-strong focus-within:border-line-strong sm:p-5">
              <div class="flex items-start gap-3">
                <span class="flex size-11 shrink-0 items-center justify-center rounded-md border border-line bg-raised text-accent">
                  <AppIcon :name="s.official ? 'crown' : s.builtIn ? 'book' : 'library'" :size="22" />
                </span>
                <div class="min-w-0 flex-1">
                  <h3 class="line-clamp-2 break-words font-display text-lg font-bold leading-snug text-fg">
                    <RouterLink
                      :to="{ name: 'system-details', params: { id: s.id } }"
                      class="after:absolute after:inset-0 focus-visible:outline-none group-hover:text-accent"
                    >
                      {{ s.name }}
                    </RouterLink>
                  </h3>
                  <BaseBadge class="mt-1" :tone="s.official ? 'accent' : s.builtIn ? 'info' : s.isMine && s.isPublic ? 'success' : 'neutral'">{{ systemBadge(s) }}</BaseBadge>
                </div>
              </div>

              <p v-if="s.description" class="line-clamp-3 text-sm text-fg-muted">{{ s.description }}</p>

              <p class="mt-auto flex items-center gap-2 border-t border-line pt-3 text-sm text-fg-muted">
                <AppIcon name="dice" :size="16" class="shrink-0" />
                <span class="truncate">{{ testRuleInfo(s.testRule).label }}</span>
                <span v-if="s.tableCount" class="ml-auto shrink-0 text-xs">{{ s.tableCount === 1 ? '1 mesa' : `${s.tableCount} mesas` }}</span>
              </p>
            </article>
          </li>
        </ul>
      </section>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { systemsApi } from '@/api/systems.api'
import { groupSystems, SYSTEM_GROUPS, systemBadge } from '@/domain/systems'
import { testRuleInfo } from '@/domain/test-rules'
import type { SystemSummary } from '@/types/system.types'

const router = useRouter()

const systems = ref<SystemSummary[]>([])
const loading = ref(true)
const error = ref('')
const groups = computed(() => groupSystems(systems.value))

async function load() {
  loading.value = true
  error.value = ''
  try {
    systems.value = (await systemsApi.list()).data
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Não foi possível carregar os sistemas.'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>
