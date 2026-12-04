<template>
  <AppLayout wide>
    <StateMessage v-if="loading" tone="loading">Abrindo a mesa...</StateMessage>

    <StateMessage v-else-if="error || !table" tone="error">
      {{ error || 'Mesa não encontrada' }}
      <template #action>
        <BaseButton variant="secondary" size="sm" to="/tables">Voltar para as mesas</BaseButton>
      </template>
    </StateMessage>

    <template v-else>
      <header class="mb-5">
        <RouterLink to="/tables" class="mb-2 inline-flex items-center gap-1 rounded-md text-sm text-fg-muted hover:text-accent">
          <AppIcon name="chevron-left" :size="14" /> Mesas
        </RouterLink>
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h1 class="break-words font-display text-2xl font-bold text-fg sm:text-3xl">{{ table.name }}</h1>
              <BaseBadge :tone="TABLE_ROLES[table.myRole].tone">{{ TABLE_ROLES[table.myRole].label }}</BaseBadge>
            </div>
            <p v-if="table.description" class="mt-1 max-w-3xl whitespace-pre-line text-fg-muted">{{ table.description }}</p>
          </div>
          <div class="flex shrink-0 gap-2">
            <template v-if="isMaster">
              <BaseButton variant="secondary" size="sm" @click="dialog = 'edit'"><AppIcon name="edit" :size="14" /> Editar</BaseButton>
              <BaseButton variant="danger-ghost" size="sm" @click="dialog = 'delete'"><AppIcon name="trash" :size="14" /> Excluir</BaseButton>
            </template>
            <BaseButton v-else variant="danger-ghost" size="sm" @click="dialog = 'leave'"><AppIcon name="logout" :size="14" /> Sair da mesa</BaseButton>
          </div>
        </div>
      </header>

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <!-- Tabuleiro (a grade de combate com tokens chega na Fase 4b) -->
        <section
          class="battle-grid order-2 flex min-h-72 flex-col items-center justify-center gap-6 rounded-md border border-line p-6 text-center lg:order-1 lg:min-h-[calc(100dvh-13rem)]"
          aria-label="Tabuleiro"
        >
          <ul v-if="tokens.length" class="flex flex-wrap justify-center gap-4" aria-label="Personagens na mesa">
            <li v-for="m in tokens" :key="m.userId" class="flex w-32 flex-col items-center gap-1.5">
              <CharacterAvatar :src="m.character!.photoUrl" :name="m.character!.name" :archetype="m.character!.class.archetype" />
              <span class="w-full truncate rounded bg-surface px-1.5 text-sm font-semibold text-fg">{{ m.character!.name }}</span>
            </li>
          </ul>
          <div class="max-w-md rounded-md border border-line bg-surface/90 px-4 py-3">
            <p class="font-display font-semibold text-fg">O tabuleiro está sendo preparado</p>
            <p class="mt-1 text-sm text-fg-muted">
              Em breve: grade de combate com tokens, desenhos do Mestre, chat e rolagens de dados direto da ficha.
            </p>
          </div>
        </section>

        <aside class="order-1 space-y-4 lg:order-2">
          <!-- Seu personagem nesta mesa -->
          <BaseCard>
            <SectionTitle>Seu personagem</SectionTitle>
            <div v-if="me?.character" class="mb-3 flex items-center gap-3">
              <CharacterAvatar :src="me.character.photoUrl" :name="me.character.name" :archetype="me.character.class.archetype" size="sm" />
              <div class="min-w-0">
                <RouterLink :to="`/characters/${me.character.id}`" class="block truncate font-semibold text-fg hover:text-accent">
                  {{ me.character.name }}
                </RouterLink>
                <p class="truncate text-sm text-fg-faint">{{ me.character.class.name }} · Grau {{ me.character.level }}</p>
              </div>
            </div>
            <BaseSelect
              v-if="characterOptions.length > 1"
              :model-value="me?.character?.id ?? 0"
              :options="characterOptions"
              :label="me?.character ? 'Trocar personagem' : 'Escolha quem você leva para a mesa'"
              @update:model-value="selectCharacter"
            />
            <p v-else class="text-sm text-fg-muted">
              Você ainda não tem personagens.
              <RouterLink to="/characters/new" class="font-semibold text-accent hover:underline">Criar um</RouterLink>
            </p>
          </BaseCard>

          <!-- Convite (só o Mestre vê) -->
          <BaseCard v-if="isMaster && table.inviteCode">
            <SectionTitle>Convite</SectionTitle>
            <p class="text-sm text-fg-muted">Mande o link (ou o código) para os jogadores entrarem.</p>
            <p class="my-3 rounded-md border border-dashed border-line-strong bg-raised py-2 text-center font-display text-2xl font-bold tracking-[0.2em] text-accent">
              {{ formatInviteCode(table.inviteCode) }}
            </p>
            <div class="grid grid-cols-2 gap-2">
              <BaseButton size="sm" class="whitespace-nowrap" @click="copyInvite"><AppIcon name="copy" :size="14" class="shrink-0" /> Copiar link</BaseButton>
              <BaseButton variant="secondary" size="sm" class="whitespace-nowrap" title="Gerar um código novo (o link antigo para de funcionar)" @click="dialog = 'regenerate'">
                <AppIcon name="refresh" :size="14" class="shrink-0" /> Novo código
              </BaseButton>
            </div>
          </BaseCard>

          <!-- Membros -->
          <BaseCard>
            <SectionTitle>Membros ({{ table.members.length }})</SectionTitle>
            <ul class="divide-y divide-line">
              <li v-for="m in table.members" :key="m.userId" class="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                <CharacterAvatar
                  v-if="m.character"
                  :src="m.character.photoUrl"
                  :name="m.character.name"
                  :archetype="m.character.class.archetype"
                  size="sm"
                />
                <span v-else class="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-raised text-fg-faint">
                  <AppIcon :name="m.role === 'MESTRE' ? 'crown' : 'user'" :size="18" />
                </span>
                <div class="min-w-0 flex-1">
                  <p class="truncate font-semibold text-fg">
                    {{ m.name }}<span v-if="m.isMe" class="font-normal text-fg-faint"> (você)</span>
                  </p>
                  <p class="truncate text-sm text-fg-faint">
                    {{ m.character ? m.character.name : m.role === 'MESTRE' ? 'Mestre da mesa' : 'Sem personagem' }}
                  </p>
                </div>
                <BaseBadge v-if="m.role === 'MESTRE'" tone="accent">Mestre</BaseBadge>
                <BaseButton
                  v-else-if="isMaster"
                  variant="danger-ghost"
                  size="icon"
                  :aria-label="`Remover ${m.name} da mesa`"
                  :title="`Remover ${m.name}`"
                  @click="removeTarget = m"
                >
                  <AppIcon name="x" :size="16" />
                </BaseButton>
              </li>
            </ul>
            <p v-if="isMaster && table.members.length === 1" class="mt-3 text-sm text-fg-faint">
              Ninguém entrou ainda. Copie o link do convite e mande para o grupo.
            </p>
          </BaseCard>
        </aside>
      </div>

      <!-- Janelas -->
      <TableFormModal v-if="dialog === 'edit'" :table="table" :saving="busy" @close="dialog = null" @submit="updateTable" />

      <BaseModal v-if="dialog === 'delete'" size="sm" title="Excluir mesa" :description="`A mesa “${table.name}” será apagada para todos os membros. Os personagens não são apagados.`" @close="dialog = null">
        <template #footer>
          <BaseButton variant="secondary" class="flex-1" @click="dialog = null">Cancelar</BaseButton>
          <BaseButton variant="danger" class="flex-1" :loading="busy" @click="deleteTable">Excluir</BaseButton>
        </template>
      </BaseModal>

      <BaseModal v-if="dialog === 'leave'" size="sm" title="Sair da mesa" description="Para voltar, você vai precisar de um novo convite do Mestre." @close="dialog = null">
        <template #footer>
          <BaseButton variant="secondary" class="flex-1" @click="dialog = null">Cancelar</BaseButton>
          <BaseButton variant="danger" class="flex-1" :loading="busy" @click="leaveTable">Sair</BaseButton>
        </template>
      </BaseModal>

      <BaseModal v-if="dialog === 'regenerate'" size="sm" title="Gerar novo código" description="O link atual para de funcionar. Quem já entrou continua na mesa." @close="dialog = null">
        <template #footer>
          <BaseButton variant="secondary" class="flex-1" @click="dialog = null">Cancelar</BaseButton>
          <BaseButton class="flex-1" :loading="busy" @click="regenerateInvite">Gerar</BaseButton>
        </template>
      </BaseModal>

      <BaseModal v-if="removeTarget" size="sm" title="Remover jogador" :description="`${removeTarget.name} sai da mesa. Para voltar, vai precisar do convite.`" @close="removeTarget = null">
        <template #footer>
          <BaseButton variant="secondary" class="flex-1" @click="removeTarget = null">Cancelar</BaseButton>
          <BaseButton variant="danger" class="flex-1" :loading="busy" @click="removeMember">Remover</BaseButton>
        </template>
      </BaseModal>
    </template>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import CharacterAvatar from '@/components/character/CharacterAvatar.vue'
import TableFormModal from '@/components/table/TableFormModal.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { charactersApi } from '@/api/characters.api'
import { tablesApi } from '@/api/tables.api'
import { formatInviteCode, inviteLink, TABLE_ROLES } from '@/domain/table'
import { useToast } from '@/composables/useToast'
import type { CharacterSummary } from '@/types/character.types'
import type { TableDetail, TableInput, TableMember } from '@/types/table.types'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const table = ref<TableDetail | null>(null)
const myCharacters = ref<CharacterSummary[]>([])
const loading = ref(true)
const error = ref('')
const busy = ref(false)
const dialog = ref<'edit' | 'delete' | 'leave' | 'regenerate' | null>(null)
const removeTarget = ref<TableMember | null>(null)

const tableId = computed(() => Number(route.params.id))
const isMaster = computed(() => table.value?.myRole === 'MESTRE')
const me = computed(() => table.value?.members.find((m) => m.isMe) ?? null)
/** Membros com personagem: viram os "tokens" mostrados no tabuleiro. */
const tokens = computed(() => table.value?.members.filter((m) => m.character) ?? [])

/** 0 = nenhum personagem (o backend recebe `null`). */
const characterOptions = computed(() => [
  { value: 0, label: '— Nenhum —' },
  ...myCharacters.value.map((c) => ({ value: c.id, label: `${c.name} (${c.class_name}, Grau ${c.level})` })),
])

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [tableRes, charactersRes] = await Promise.all([
      tablesApi.get(tableId.value),
      charactersApi.getAll(1, 50), // limite máximo do backend; suficiente para escolher
    ])
    table.value = tableRes.data
    myCharacters.value = charactersRes.data.data
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Não foi possível abrir a mesa.'
  } finally {
    loading.value = false
  }
}

watch(tableId, load, { immediate: true })

/** Executa uma ação da mesa com o botão em "carregando" e mensagem de erro amigável. */
async function run(action: () => Promise<void>, fallback: string) {
  busy.value = true
  try {
    await action()
  } catch (err) {
    toast.error(err instanceof Error ? err.message : fallback)
  } finally {
    busy.value = false
  }
}

function selectCharacter(value: number) {
  return run(async () => {
    table.value = (await tablesApi.selectCharacter(tableId.value, value || null)).data
    toast.success(value ? 'Personagem escolhido.' : 'Personagem retirado da mesa.')
  }, 'Não foi possível trocar o personagem.')
}

function updateTable(input: TableInput) {
  return run(async () => {
    table.value = (await tablesApi.update(tableId.value, input)).data
    dialog.value = null
    toast.success('Mesa atualizada.')
  }, 'Não foi possível salvar a mesa.')
}

function deleteTable() {
  return run(async () => {
    await tablesApi.remove(tableId.value)
    toast.success('Mesa excluída.')
    router.push('/tables')
  }, 'Não foi possível excluir a mesa.')
}

function leaveTable() {
  return run(async () => {
    await tablesApi.leave(tableId.value)
    toast.success('Você saiu da mesa.')
    router.push('/tables')
  }, 'Não foi possível sair da mesa.')
}

function regenerateInvite() {
  return run(async () => {
    table.value = (await tablesApi.regenerateInvite(tableId.value)).data
    dialog.value = null
    toast.success('Código novo gerado. O link antigo não funciona mais.')
  }, 'Não foi possível gerar outro código.')
}

function removeMember() {
  const target = removeTarget.value
  if (!target) return
  return run(async () => {
    table.value = (await tablesApi.removeMember(tableId.value, target.userId)).data
    removeTarget.value = null
    toast.success(`${target.name} saiu da mesa.`)
  }, 'Não foi possível remover o jogador.')
}

async function copyInvite() {
  if (!table.value?.inviteCode) return
  const link = inviteLink(table.value.inviteCode, window.location.origin)
  try {
    await navigator.clipboard.writeText(link)
    toast.success('Link copiado! Cole no grupo dos jogadores.')
  } catch {
    // Sem permissão de área de transferência (ex.: http fora do localhost): mostra o link
    window.prompt('Copie o link do convite:', link)
  }
}
</script>
