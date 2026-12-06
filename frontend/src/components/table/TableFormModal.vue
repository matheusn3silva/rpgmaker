<template>
  <BaseModal title="Criar mesa" description="Você será o Mestre. Depois é só mandar o link de convite aos jogadores." @close="$emit('close')">
    <form :id="formId" class="space-y-4" @submit.prevent="submit">
      <BaseInput v-model="name" label="Nome da mesa" required :maxlength="80" placeholder="Ex.: A Queda de Vael" :error="nameError" />
      <div>
        <BaseSelect v-model="systemId" label="Sistema de RPG" :options="options" :placeholder="loading ? 'Carregando…' : undefined" :placeholder-value="0" />
        <p class="mt-1.5 text-xs text-fg-muted">
          O sistema define como os testes são rolados.
          <RouterLink :to="{ name: 'systems' }" class="font-semibold text-accent hover:underline" @click="$emit('close')">Ver ou criar sistemas</RouterLink>
        </p>
      </div>
      <div v-if="worldChoices.length > 1">
        <BaseSelect v-model="worldId" label="Mundo" :options="worldChoices" />
        <p class="mt-1.5 text-xs text-fg-muted">Opcional: o cenário da campanha. Os jogadores da mesa podem ler o livro do mundo.</p>
      </div>
    </form>
    <template #footer>
      <BaseButton variant="secondary" class="flex-1" @click="$emit('close')">Cancelar</BaseButton>
      <BaseButton type="submit" :form="formId" class="flex-1" :loading="saving" :disabled="loading">Criar mesa</BaseButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, useId } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import { systemsApi } from '@/api/systems.api'
import { officialSystemId, systemOptions } from '@/domain/systems'
import { worldsApi } from '@/api/worlds.api'
import { worldIdPayload, worldOptions } from '@/domain/worlds'
import type { WorldSummary } from '@/types/world.types'
import type { TableInput } from '@/types/table.types'
import type { SystemSummary } from '@/types/system.types'

/** Criar mesa (a edição fica no painel "Mesa", dentro do tabuleiro). */
defineProps<{ saving?: boolean }>()
const emit = defineEmits<{ close: []; submit: [input: TableInput] }>()

const formId = useId()
const name = ref<string | number>('')
const nameError = ref('')
const systems = ref<SystemSummary[]>([])
const systemId = ref(0)
const loading = ref(true)
const options = computed(() => systemOptions(systems.value))
const worlds = ref<WorldSummary[]>([])
const worldId = ref(0)
const worldChoices = computed(() => worldOptions(worlds.value))

onMounted(async () => {
  // Sem a lista de mundos, a mesa é criada sem mundo
  worldsApi.list().then(({ data }) => (worlds.value = data), () => {})
  try {
    systems.value = (await systemsApi.list()).data
    systemId.value = officialSystemId(systems.value) ?? 0
  } catch {
    // Sem a lista, a mesa é criada com o sistema oficial (padrão do servidor)
  } finally {
    loading.value = false
  }
})

function submit() {
  const trimmed = String(name.value).trim()
  if (!trimmed) {
    nameError.value = 'Dê um nome para a mesa.'
    return
  }
  nameError.value = ''
  const world = worldIdPayload(worldId.value)
  emit('submit', { name: trimmed, ...(systemId.value ? { systemId: systemId.value } : {}), ...(world ? { worldId: world } : {}) })
}
</script>
