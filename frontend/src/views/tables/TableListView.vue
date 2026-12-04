<template>
  <AppLayout wide>
    <header class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div class="min-w-0">
        <h1 class="font-display text-2xl font-bold text-fg sm:text-3xl">Mesas</h1>
        <p class="mt-0.5 text-sm text-fg-faint">Onde o Mestre e os jogadores se encontram para as sessões.</p>
      </div>
      <div class="flex shrink-0 gap-2">
        <BaseButton variant="secondary" @click="joinOpen = true">
          <AppIcon name="log-in" :size="16" /> <span class="hidden sm:inline">Entrar com código</span><span class="sm:hidden">Entrar</span>
        </BaseButton>
        <BaseButton @click="createOpen = true">
          <AppIcon name="plus" :size="16" /> <span class="hidden sm:inline">Criar mesa</span><span class="sm:hidden">Criar</span>
        </BaseButton>
      </div>
    </header>

    <StateMessage v-if="loading" tone="loading">Carregando mesas...</StateMessage>

    <StateMessage v-else-if="error" tone="error">
      {{ error }}
      <template #action>
        <BaseButton variant="secondary" size="sm" @click="load">Tentar de novo</BaseButton>
      </template>
    </StateMessage>

    <StateMessage v-else-if="tables.length === 0" icon="board">
      Você ainda não está em nenhuma mesa.<br />
      Crie uma para mestrar, ou entre com o código que o Mestre mandou.
      <template #action>
        <div class="flex flex-wrap justify-center gap-2">
          <BaseButton variant="secondary" @click="joinOpen = true">Entrar com código</BaseButton>
          <BaseButton @click="createOpen = true">Criar mesa</BaseButton>
        </div>
      </template>
    </StateMessage>

    <ul v-else class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
      <li v-for="table in tables" :key="table.id">
        <article class="frame group relative flex h-full flex-col gap-3 rounded-md p-4 transition-colors hover:border-line-strong focus-within:border-line-strong sm:p-5">
          <div class="flex items-start gap-3">
            <span class="flex size-11 shrink-0 items-center justify-center rounded-md border border-line bg-raised text-accent">
              <AppIcon :name="table.role === 'MESTRE' ? 'crown' : 'board'" :size="22" />
            </span>
            <div class="min-w-0 flex-1">
              <h2 class="line-clamp-2 break-words font-display text-lg font-bold leading-snug text-fg">
                <RouterLink :to="`/tables/${table.id}`" class="after:absolute after:inset-0 focus-visible:outline-none group-hover:text-accent">
                  {{ table.name }}
                </RouterLink>
              </h2>
              <p class="mt-0.5 text-sm text-fg-faint">{{ memberCountLabel(table.memberCount) }}</p>
            </div>
            <BaseBadge :tone="TABLE_ROLES[table.role].tone">{{ TABLE_ROLES[table.role].label }}</BaseBadge>
          </div>

          <p class="line-clamp-3 flex-1 text-sm leading-relaxed" :class="table.description ? 'text-fg-muted' : 'italic text-fg-faint'">
            {{ table.description || 'Sem descrição.' }}
          </p>

          <!-- Personagem que o usuário leva para esta mesa -->
          <div class="flex items-center gap-3 border-t border-line pt-3">
            <template v-if="table.character">
              <CharacterAvatar :src="table.character.photoUrl" :name="table.character.name" :archetype="table.character.class.archetype" size="sm" />
              <div class="min-w-0">
                <p class="truncate font-semibold text-fg">{{ table.character.name }}</p>
                <p class="truncate text-sm text-fg-faint">{{ table.character.class.name }} · Grau {{ table.character.level }}</p>
              </div>
            </template>
            <p v-else class="text-sm text-fg-faint">
              {{ table.role === 'MESTRE' ? 'Você mestra esta mesa.' : 'Nenhum personagem escolhido ainda.' }}
            </p>
          </div>
        </article>
      </li>
    </ul>

    <TableFormModal v-if="createOpen" :saving="saving" @close="createOpen = false" @submit="createTable" />

    <BaseModal v-if="joinOpen" size="sm" title="Entrar numa mesa" description="Cole o código ou o link de convite que o Mestre mandou." @close="closeJoin">
      <form :id="joinFormId" @submit.prevent="joinTable">
        <BaseInput v-model="joinInput" label="Código ou link" placeholder="Ex.: K7PX-2QMA" autocomplete="off" :error="joinError" input-class="uppercase" />
      </form>
      <template #footer>
        <BaseButton variant="secondary" class="flex-1" @click="closeJoin">Cancelar</BaseButton>
        <BaseButton type="submit" :form="joinFormId" class="flex-1" :loading="saving">Entrar</BaseButton>
      </template>
    </BaseModal>
  </AppLayout>
</template>

<script setup lang="ts">
import { onMounted, ref, useId } from 'vue'
import { useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import CharacterAvatar from '@/components/character/CharacterAvatar.vue'
import TableFormModal from '@/components/table/TableFormModal.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { tablesApi } from '@/api/tables.api'
import { memberCountLabel, parseInviteInput, TABLE_ROLES } from '@/domain/table'
import { useToast } from '@/composables/useToast'
import type { TableInput, TableSummary } from '@/types/table.types'

const router = useRouter()
const toast = useToast()

const tables = ref<TableSummary[]>([])
const loading = ref(true)
const error = ref('')
const saving = ref(false)

const createOpen = ref(false)
const joinOpen = ref(false)
const joinInput = ref<string | number>('')
const joinError = ref('')
const joinFormId = useId()

async function load() {
  loading.value = true
  error.value = ''
  try {
    tables.value = (await tablesApi.list()).data
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Não foi possível carregar as mesas.'
  } finally {
    loading.value = false
  }
}

onMounted(load)

async function createTable(input: TableInput) {
  saving.value = true
  try {
    const { data } = await tablesApi.create(input)
    toast.success('Mesa criada! Agora é só convidar os jogadores.')
    router.push(`/tables/${data.id}`)
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível criar a mesa.')
  } finally {
    saving.value = false
  }
}

function closeJoin() {
  joinOpen.value = false
  joinInput.value = ''
  joinError.value = ''
}

async function joinTable() {
  const code = parseInviteInput(String(joinInput.value))
  if (!code) {
    joinError.value = 'Digite o código (ex.: K7PX-2QMA) ou cole o link do convite.'
    return
  }
  joinError.value = ''
  saving.value = true
  try {
    const { data } = await tablesApi.join(code)
    router.push(`/tables/${data.id}`)
  } catch (err) {
    joinError.value = err instanceof Error ? err.message : 'Não foi possível entrar na mesa.'
  } finally {
    saving.value = false
  }
}
</script>
