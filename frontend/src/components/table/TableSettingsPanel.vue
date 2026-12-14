<template>
  <!--
    Menu Mesa, com duas abas (pedido do autor em 2026-12-13): Jogadores (convite e quem está
    na mesa) e Mesa (nome, sistema, mundo, regras, excluir ou sair). O atalho J abre a aba
    Jogadores, e as bolinhas de quem está online, no alto, também.
  -->
  <TableDrawer title="Mesa" icon="settings" @close="$emit('close')">
    <!-- Explicações no (i) do cabeçalho (só o Mestre tem o convite e o formulário) -->
    <template v-if="isMaster" #tips>
      <p v-if="tab === 'players'">Mande o link (ou o código) do convite para os jogadores entrarem.</p>
      <ul v-else class="space-y-1">
        <li>Trocar o sistema muda a regra dos testes e as rolagens rápidas para todos na mesa.</li>
        <li>Os jogadores da mesa podem ler o livro do mundo.</li>
      </ul>
    </template>

    <PanelTabs v-model="tab" class="mb-4" :tabs="TABS" label="Partes da mesa" :base-id="tabsId" :panel-id="`${tabsId}-panel`" testid="table-tab" />

    <div :id="`${tabsId}-panel`" role="tabpanel" :aria-labelledby="`${tabsId}-${tab}`">
      <TablePlayersTab
        v-if="tab === 'players'"
        :members="members"
        :tokens="tokens"
        :online="online"
        :is-master="isMaster"
        :invite-code="inviteCode"
        @copy-invite="$emit('copy-invite')"
        @regenerate="$emit('regenerate')"
        @remove="(m) => $emit('remove', m)"
      />
      <template v-else>
        <form v-if="isMaster" class="space-y-3" @submit.prevent="save">
          <BaseInput v-model="name" label="Nome da mesa" required :maxlength="80" :error="nameError" />
          <BaseSelect v-model="systemId" label="Sistema de RPG" :options="options" />
          <BaseSelect v-model="worldId" label="Mundo" :options="worldChoices" />
          <RouterLink :to="{ name: 'worlds' }" target="_blank" class="block text-xs font-semibold text-accent hover:underline">Ver ou criar mundos</RouterLink>
          <BaseButton type="submit" size="sm" class="w-full" :loading="saving">Salvar</BaseButton>
        </form>
        <dl v-else class="vtt-card divide-y divide-line text-sm">
          <div class="px-3 py-2.5">
            <dt class="vtt-label">Sistema de RPG</dt>
            <dd class="mt-0.5 font-semibold text-fg">{{ table.system.name }}</dd>
          </div>
          <div class="px-3 py-2.5">
            <dt class="vtt-label">Mundo</dt>
            <dd class="mt-0.5 font-semibold text-fg">{{ table.world?.name ?? 'Sem mundo' }}</dd>
          </div>
        </dl>

        <RouterLink
          :to="{ name: 'system-details', params: { id: table.system.id } }"
          target="_blank"
          class="mt-3 flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold text-accent hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        >
          <AppIcon name="library" :size="16" /> Ver as regras do sistema
        </RouterLink>
        <RouterLink
          v-if="table.world"
          :to="{ name: 'world-details', params: { id: table.world.id } }"
          target="_blank"
          class="flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold text-accent hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        >
          <AppIcon name="globe" :size="16" /> Ler o livro do mundo
        </RouterLink>

        <div class="mt-5 border-t border-line pt-4">
          <BaseButton v-if="isMaster" variant="danger-ghost" size="sm" @click="$emit('delete')"><AppIcon name="trash" :size="14" /> Excluir mesa</BaseButton>
          <BaseButton v-else variant="danger-ghost" size="sm" @click="$emit('leave')"><AppIcon name="logout" :size="14" /> Sair da mesa</BaseButton>
        </div>
      </template>
    </div>
  </TableDrawer>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, useId, watch } from 'vue'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import TableDrawer from './TableDrawer.vue'
import PanelTabs from './PanelTabs.vue'
import TablePlayersTab from './TablePlayersTab.vue'
import { systemsApi } from '@/api/systems.api'
import { systemOptions } from '@/domain/systems'
import { worldsApi } from '@/api/worlds.api'
import { worldIdPayload, worldOptions } from '@/domain/worlds'
import type { TableWorld, WorldSummary } from '@/types/world.types'
import type { TableTab } from '@/domain/table-panels'
import type { BoardToken, TableInput, TableMember, TableSystem } from '@/types/table.types'
import type { SystemSummary } from '@/types/system.types'

const props = defineProps<{
  table: { name: string; system: TableSystem; world: TableWorld | null }
  isMaster: boolean
  saving: boolean
  // Aba Jogadores
  members: TableMember[]
  tokens: BoardToken[]
  /** Quem está com a mesa aberta agora (ids). */
  online: number[]
  inviteCode: string | null
}>()
const emit = defineEmits<{
  close: []
  save: [input: TableInput]
  delete: []
  leave: []
  'copy-invite': []
  regenerate: []
  remove: [member: TableMember]
}>()
/** Aba aberta; na Mesa ela é o próprio painel (`players` ou `table`), para o atalho J. */
const tab = defineModel<TableTab>('tab', { default: 'table' })
const tabsId = useId()
const TABS: { id: TableTab; label: string; icon: IconName }[] = [
  { id: 'players', label: 'Jogadores', icon: 'users' },
  { id: 'table', label: 'Mesa', icon: 'settings' },
]

const name = ref<string | number>(props.table.name)
const systemId = ref(props.table.system.id)
const worldId = ref(props.table.world?.id ?? 0)
const worlds = ref<WorldSummary[]>([])
/** O mundo atual sempre aparece, mesmo que não esteja na lista. */
const worldChoices = computed(() => worldOptions(worlds.value, props.table.world))
const nameError = ref('')
const systems = ref<SystemSummary[]>([])
/** O sistema atual sempre aparece, mesmo que não esteja mais na lista (ex.: virou privado). */
const options = computed(() => systemOptions(systems.value, props.table.system))

onMounted(async () => {
  if (!props.isMaster) return
  worldsApi.list().then(({ data }) => (worlds.value = data), () => {})
  try {
    systems.value = (await systemsApi.list()).data
  } catch {
    // Sem a lista, o select mostra só o sistema atual
  }
})

// Outro aparelho do Mestre mudou: acompanha
watch(
  () => props.table,
  (t) => {
    name.value = t.name
    systemId.value = t.system.id
    worldId.value = t.world?.id ?? 0
  },
)

function save() {
  const trimmed = String(name.value).trim()
  if (!trimmed) {
    nameError.value = 'Dê um nome para a mesa.'
    return
  }
  nameError.value = ''
  emit('save', { name: trimmed, systemId: systemId.value, worldId: worldIdPayload(worldId.value) })
}
</script>
