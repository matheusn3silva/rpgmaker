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

onMounted(async () => {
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
  emit('submit', { name: trimmed, ...(systemId.value ? { systemId: systemId.value } : {}) })
}
</script>
