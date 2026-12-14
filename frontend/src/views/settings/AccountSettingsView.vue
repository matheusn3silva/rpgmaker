<template>
  <AppLayout>
    <div class="mx-auto max-w-xl">
      <PageTitle section="settings" title="Configurações" class="mb-6" />

      <BaseTabs v-model="activeTab" :tabs="TABS" class="mb-6" />

      <div v-if="activeTab === 'account'" class="space-y-6">
        <BaseCard>
          <h2 class="font-semibold text-fg">Nome</h2>
          <p class="mt-0.5 mb-4 text-sm text-fg-muted">
            Atualmente: <span class="text-fg">{{ authStore.user?.name }}</span>
          </p>

          <form class="space-y-4" @submit.prevent="handleUpdateName">
            <BaseInput v-model="nameForm.name" label="Novo nome" placeholder="Como quer ser chamado" required />
            <BaseButton type="submit" :loading="nameLoading">Salvar nome</BaseButton>
          </form>
        </BaseCard>

        <BaseCard>
          <h2 class="mb-4 font-semibold text-fg">Senha</h2>

          <form class="space-y-4" @submit.prevent="handleUpdatePassword">
            <BaseInput
              v-model="passwordForm.current"
              label="Senha atual"
              type="password"
              autocomplete="current-password"
              required
            />
            <BaseInput
              v-model="passwordForm.new"
              label="Nova senha"
              type="password"
              hint="Mínimo de 6 caracteres."
              autocomplete="new-password"
              :minlength="6"
              required
            />
            <BaseButton type="submit" :loading="passwordLoading">Alterar senha</BaseButton>
          </form>
        </BaseCard>
      </div>

      <BaseCard v-else-if="activeTab === 'theme'">
        <h2 class="font-semibold text-fg">Aparência</h2>
        <p class="mt-0.5 mb-4 text-sm text-fg-muted">
          O ícone ☀/☾ no menu alterna entre claro e escuro: o Claro volta para o último escuro (Escuro ou Roxo), e a Madeira escura troca com a Madeira clara.
        </p>

        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Tema">
          <button
            v-for="option in THEMES"
            :key="option.id"
            type="button"
            role="radio"
            :aria-checked="themeStore.theme === option.id"
            class="rounded-md border-2 p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
            :class="themeStore.theme === option.id ? 'border-accent bg-accent-soft' : 'border-line hover:border-line-strong'"
            @click="themeStore.setTheme(option.id)"
          >
            <!-- Miniatura do tema (cores fixas de propósito: mostram o tema, não o atual) -->
            <div class="mb-3 h-16 overflow-hidden rounded-md border" :style="{ background: option.page, borderColor: option.line }">
              <div class="h-4" :style="{ background: option.surface, borderBottom: `1px solid ${option.line}` }" />
              <div class="m-2 h-2 w-10 rounded" :style="{ background: option.accent }" />
              <div class="mx-2 h-2 w-16 rounded" :style="{ background: option.line }" />
            </div>
            <p class="flex items-center gap-1.5 text-sm font-medium text-fg">
              <AppIcon :name="option.icon" :size="14" /> {{ option.label }}
            </p>
          </button>
        </div>

        <p class="mt-4 flex gap-2 text-sm text-fg-muted" data-testid="table-look">
          <AppIcon name="info" :size="16" class="mt-0.5 shrink-0 text-info" />
          Claro e Escuro têm o visual moderno da Mesa (azul-marinho), no app todo. No Roxo e nas madeiras, só a Mesa fica moderna: clara nos temas claros e escura nos escuros.
        </p>

        <!-- Fundo animado: runas, dados e mapas atrás das telas (menos na Mesa); vale só para este aparelho -->
        <div class="mt-6 border-t border-line pt-5">
          <BaseSwitch
            :model-value="backdropStore.enabled"
            label="Fundo animado"
            hint="Runas, dados e mapas aparecendo e sumindo devagar atrás das telas (a Mesa não tem). Vale só para este aparelho."
            testid="backdrop-switch"
            @update:model-value="backdropStore.set"
          />
          <p v-if="reduced" class="mt-3 flex gap-2 text-sm text-fg-muted" data-testid="backdrop-reduced">
            <AppIcon name="info" :size="16" class="mt-0.5 shrink-0 text-info" />
            O seu aparelho pede menos movimento (acessibilidade): por isso o fundo animado começa desligado. Pode ligar se quiser.
          </p>
        </div>
      </BaseCard>

      <TableSettings v-else-if="activeTab === 'table'" />

      <ShortcutSettings v-else-if="activeTab === 'shortcuts'" />
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import PageTitle from '@/components/ui/PageTitle.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSwitch from '@/components/ui/BaseSwitch.vue'
import BaseTabs from '@/components/ui/BaseTabs.vue'
import ShortcutSettings from '@/components/settings/ShortcutSettings.vue'
import TableSettings from '@/components/settings/TableSettings.vue'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'
import { useBackdropStore } from '@/stores/backdrop.store'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { userApi } from '@/api/user.api'
import { useToast } from '@/composables/useToast'

const toast = useToast()
const authStore = useAuthStore()
const themeStore = useThemeStore()
const backdropStore = useBackdropStore()
const { reduced } = useReducedMotion()

type TabId = 'account' | 'theme' | 'table' | 'shortcuts'
const TABS: { id: TabId; label: string }[] = [
  { id: 'account', label: 'Conta' },
  { id: 'theme', label: 'Tema' },
  { id: 'table', label: 'Mesa' },
  { id: 'shortcuts', label: 'Atalhos' },
]
/** `?tab=shortcuts` (ou `table`) abre direto numa aba (a Ajuda da mesa usa para os atalhos). */
const route = useRoute()
const activeTab = ref<TabId>(TABS.find((t) => t.id === route.query.tab)?.id ?? 'account')

const THEMES = [
  { id: 'dark', label: 'Escuro', icon: 'moon', page: '#0d131c', surface: '#121a26', line: '#243146', accent: '#2563eb' },
  { id: 'light', label: 'Claro', icon: 'sun', page: '#e6ebf2', surface: '#f7f9fc', line: '#d3dbe6', accent: '#2563eb' },
  { id: 'roxo', label: 'Roxo', icon: 'moon', page: '#211e2e', surface: '#2a2739', line: '#403b55', accent: '#a690d8' },
  { id: 'madeira', label: 'Madeira escura', icon: 'moon', page: '#34261b', surface: '#46352a', line: '#76604d', accent: '#c9a663' },
  { id: 'madeira-clara', label: 'Madeira clara', icon: 'sun', page: '#c9a57c', surface: '#dcc19f', line: '#9c7a53', accent: '#6b4423' },
] as const

const nameForm = ref({ name: '' })
const nameLoading = ref(false)

async function handleUpdateName() {
  nameLoading.value = true
  try {
    await userApi.updateName(nameForm.value.name)
    await authStore.fetchMe()
    nameForm.value.name = ''
    toast.success('Nome atualizado!')
  } catch (err) {
    toast.error((err as Error).message || 'Erro ao atualizar nome.')
  } finally {
    nameLoading.value = false
  }
}

const passwordForm = ref({ current: '', new: '' })
const passwordLoading = ref(false)

async function handleUpdatePassword() {
  passwordLoading.value = true
  try {
    await userApi.updatePassword(passwordForm.value.current, passwordForm.value.new)
    passwordForm.value = { current: '', new: '' }
    toast.success('Senha alterada!')
  } catch (err) {
    toast.error((err as Error).message || 'Erro ao alterar senha.')
  } finally {
    passwordLoading.value = false
  }
}
</script>
