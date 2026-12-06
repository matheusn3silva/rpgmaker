<template>
  <AppLayout>
    <div class="mx-auto max-w-xl">
      <h1 class="mb-6 font-display text-2xl font-bold text-fg">Configurações</h1>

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

        <h3 class="mt-6 font-semibold text-fg">Madeira da mesa</h3>
        <p class="mt-0.5 mb-4 text-sm text-fg-muted">Fundo dos menus, das ferramentas e das janelas (chat, ficha, habilidades…) que ficam sobre o tabuleiro.</p>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Madeira da mesa" data-testid="hud-style">
          <button
            v-for="option in HUD_OPTIONS"
            :key="option.id"
            type="button"
            role="radio"
            :aria-checked="themeStore.hudStyle === option.id"
            class="rounded-md border-2 p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
            :class="themeStore.hudStyle === option.id ? 'border-accent bg-accent-soft' : 'border-line hover:border-line-strong'"
            @click="themeStore.setHudStyle(option.id)"
          >
            <!-- Miniatura com as cores do tema atual (variáveis do main.css) -->
            <div class="board mb-3 flex h-16 items-center justify-center rounded-md border border-line">
              <div class="flex items-center gap-1 rounded-lg border p-1 shadow-lg" :style="option.bar">
                <span class="flex size-7 items-center justify-center rounded-md" style="background: var(--c-accent-bg); color: var(--c-on-accent)"><AppIcon name="pointer" :size="14" /></span>
                <span class="flex size-7 items-center justify-center rounded-md"><AppIcon name="pen" :size="14" /></span>
                <span class="mx-0.5 h-5 w-px" :style="{ background: option.sep }" />
                <span class="flex size-7 items-center justify-center rounded-md"><AppIcon name="dice" :size="14" /></span>
              </div>
            </div>
            <p class="text-sm font-medium text-fg">{{ option.label }}</p>
            <p class="text-xs text-fg-muted">{{ option.hint }}</p>
          </button>
        </div>
      </BaseCard>

      <ShortcutSettings v-else-if="activeTab === 'shortcuts'" />
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseTabs from '@/components/ui/BaseTabs.vue'
import ShortcutSettings from '@/components/settings/ShortcutSettings.vue'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore, type HudStyle } from '@/stores/theme.store'
import { userApi } from '@/api/user.api'
import { useToast } from '@/composables/useToast'

const toast = useToast()
const authStore = useAuthStore()
const themeStore = useThemeStore()

type TabId = 'account' | 'theme' | 'shortcuts'
const TABS: { id: TabId; label: string }[] = [
  { id: 'account', label: 'Conta' },
  { id: 'theme', label: 'Tema' },
  { id: 'shortcuts', label: 'Atalhos' },
]
/** `?tab=shortcuts` abre direto numa aba (a Ajuda da mesa usa para os atalhos). */
const route = useRoute()
const activeTab = ref<TabId>(TABS.find((t) => t.id === route.query.tab)?.id ?? 'account')

const THEMES = [
  { id: 'dark', label: 'Escuro', icon: 'moon', page: '#1d1f22', surface: '#26292d', line: '#3b3f45', accent: '#b6a684' },
  { id: 'light', label: 'Claro', icon: 'sun', page: '#e3e5e3', surface: '#f5f5f2', line: '#d4d7d4', accent: '#c8b997' },
  { id: 'roxo', label: 'Roxo', icon: 'moon', page: '#211e2e', surface: '#2a2739', line: '#403b55', accent: '#a690d8' },
  { id: 'madeira', label: 'Madeira escura', icon: 'moon', page: '#34261b', surface: '#46352a', line: '#76604d', accent: '#c9a663' },
  { id: 'madeira-clara', label: 'Madeira clara', icon: 'sun', page: '#c9a57c', surface: '#dcc19f', line: '#9c7a53', accent: '#6b4423' },
] as const

/** Madeira da mesa: barras e janelas (as miniaturas usam as variáveis de main.css). */
const HUD_OPTIONS: { id: HudStyle; label: string; hint: string; bar: Record<string, string>; sep: string }[] = [
  {
    id: 'madeira',
    label: 'Madeira (acompanha o tema)',
    hint: 'Clara no tema claro, escura no escuro; nos temas de madeira, ao contrário do fundo',
    bar: { background: 'var(--tbl-wood)', color: 'var(--tbl-fg-muted)', borderColor: 'var(--tbl-edge)' },
    sep: 'var(--tbl-line)',
  },
  {
    id: 'madeira-escura',
    label: 'Madeira escura',
    hint: 'Sempre escura: se destaca de qualquer mapa',
    bar: { background: 'var(--hud-wood)', color: 'var(--wood-fg-muted)', borderColor: 'rgb(0 0 0 / 0.45)' },
    sep: 'var(--wood-line)',
  },
  {
    id: 'madeira-clara',
    label: 'Madeira clara',
    hint: 'Sempre clara: carvalho, texto escuro',
    bar: { background: 'var(--wood-light-bg)', color: 'var(--wood-light-muted)', borderColor: 'rgb(70 45 20 / 0.6)' },
    sep: 'rgb(60 35 10 / 0.3)',
  },
  {
    id: 'classico',
    label: 'Clássico',
    hint: 'O visual anterior, claro ou grafite',
    bar: { background: 'var(--c-hud)', color: 'var(--c-fg-muted)', borderColor: 'var(--c-line-strong)' },
    sep: 'var(--c-line-strong)',
  },
]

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
