<template>
  <BaseModal :title="table ? 'Editar mesa' : 'Criar mesa'" :description="table ? undefined : 'Você será o Mestre. Depois é só mandar o link de convite aos jogadores.'" @close="$emit('close')">
    <form :id="formId" class="space-y-4" @submit.prevent="submit">
      <BaseInput v-model="name" label="Nome da mesa" required :maxlength="80" placeholder="Ex.: A Queda de Vael" :error="nameError" />
      <BaseTextarea v-model="description" label="Descrição" :rows="3" :maxlength="500" placeholder="Opcional: tema, horário das sessões…" />
    </form>
    <template #footer>
      <BaseButton variant="secondary" class="flex-1" @click="$emit('close')">Cancelar</BaseButton>
      <BaseButton type="submit" :form="formId" class="flex-1" :loading="saving">
        {{ table ? 'Salvar' : 'Criar mesa' }}
      </BaseButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, useId } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import type { TableInput } from '@/types/table.types'

/** Sem `table` = criar; com `table` = editar (campos preenchidos). */
const props = defineProps<{ table?: { name: string; description: string | null }; saving?: boolean }>()
const emit = defineEmits<{ close: []; submit: [input: TableInput] }>()

const formId = useId()
const name = ref(props.table?.name ?? '')
const description = ref(props.table?.description ?? '')
const nameError = ref('')

function submit() {
  const trimmed = String(name.value).trim()
  if (!trimmed) {
    nameError.value = 'Dê um nome para a mesa.'
    return
  }
  nameError.value = ''
  emit('submit', { name: trimmed, description: String(description.value ?? '').trim() })
}
</script>
