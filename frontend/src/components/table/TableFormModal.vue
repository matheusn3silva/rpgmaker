<template>
  <BaseModal title="Criar mesa" description="Você será o Mestre. Depois é só mandar o link de convite aos jogadores." @close="$emit('close')">
    <form :id="formId" class="space-y-4" @submit.prevent="submit">
      <BaseInput v-model="name" label="Nome da mesa" required :maxlength="80" placeholder="Ex.: A Queda de Vael" :error="nameError" />
      <BaseSelect v-model="ruleset" label="Regra de RPG" :options="rulesetOptions()" />
    </form>
    <template #footer>
      <BaseButton variant="secondary" class="flex-1" @click="$emit('close')">Cancelar</BaseButton>
      <BaseButton type="submit" :form="formId" class="flex-1" :loading="saving">Criar mesa</BaseButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, useId } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import { DEFAULT_RULESET, rulesetOptions } from '@/domain/rulesets'
import type { TableInput } from '@/types/table.types'

/** Criar mesa (a edição fica no painel "Mesa", dentro do tabuleiro). */
defineProps<{ saving?: boolean }>()
const emit = defineEmits<{ close: []; submit: [input: TableInput] }>()

const formId = useId()
const name = ref<string | number>('')
const ruleset = ref<string>(DEFAULT_RULESET)
const nameError = ref('')

function submit() {
  const trimmed = String(name.value).trim()
  if (!trimmed) {
    nameError.value = 'Dê um nome para a mesa.'
    return
  }
  nameError.value = ''
  emit('submit', { name: trimmed, ruleset: ruleset.value })
}
</script>
