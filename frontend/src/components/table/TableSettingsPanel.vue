<template>
  <TableDrawer title="Mesa" icon="settings" @close="$emit('close')">
    <form v-if="isMaster" class="space-y-3" @submit.prevent="save">
      <BaseInput v-model="name" label="Nome da mesa" required :maxlength="80" :error="nameError" />
      <BaseSelect v-model="systemId" label="Sistema de RPG" :options="options" />
      <p class="text-xs text-fg-muted">Trocar o sistema muda a regra dos testes e as rolagens rápidas para todos na mesa.</p>
      <BaseSelect v-model="worldId" label="Mundo" :options="worldChoices" />
      <p class="text-xs text-fg-muted">
        Os jogadores da mesa podem ler o livro do mundo.
        <RouterLink :to="{ name: 'worlds' }" target="_blank" class="font-semibold text-accent hover:underline">Ver ou criar mundos</RouterLink>
      </p>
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
  </TableDrawer>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import TableDrawer from './TableDrawer.vue'
import { systemsApi } from '@/api/systems.api'
import { systemOptions } from '@/domain/systems'
import { worldsApi } from '@/api/worlds.api'
import { worldIdPayload, worldOptions } from '@/domain/worlds'
import type { TableWorld, WorldSummary } from '@/types/world.types'
import type { TableInput, TableSystem } from '@/types/table.types'
import type { SystemSummary } from '@/types/system.types'

const props = defineProps<{ table: { name: string; system: TableSystem; world: TableWorld | null }; isMaster: boolean; saving: boolean }>()
const emit = defineEmits<{ close: []; save: [input: TableInput]; delete: []; leave: [] }>()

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
