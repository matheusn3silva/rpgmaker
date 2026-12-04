<template>
  <FloatingPanel title="Mesa" icon="settings" @close="$emit('close')">
    <form v-if="isMaster" class="space-y-3" @submit.prevent="save">
      <BaseInput v-model="name" label="Nome da mesa" required :maxlength="80" :error="nameError" />
      <BaseSelect v-model="ruleset" label="Regra de RPG" :options="rulesetOptions()" />
      <p class="text-xs text-fg-muted">Por enquanto só o sistema autoral está pronto. Outras regras chegam em versões futuras.</p>
      <BaseButton type="submit" size="sm" class="w-full" :loading="saving">Salvar</BaseButton>
    </form>
    <dl v-else class="space-y-2 text-sm">
      <div>
        <dt class="text-fg-muted">Regra de RPG</dt>
        <dd class="font-semibold text-fg">{{ rulesetName(table.ruleset) }}</dd>
      </div>
    </dl>

    <div class="mt-5 border-t border-line pt-4">
      <BaseButton v-if="isMaster" variant="danger-ghost" size="sm" @click="$emit('delete')"><AppIcon name="trash" :size="14" /> Excluir mesa</BaseButton>
      <BaseButton v-else variant="danger-ghost" size="sm" @click="$emit('leave')"><AppIcon name="logout" :size="14" /> Sair da mesa</BaseButton>
    </div>
  </FloatingPanel>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import FloatingPanel from './FloatingPanel.vue'
import { rulesetName, rulesetOptions } from '@/domain/rulesets'
import type { TableInput } from '@/types/table.types'

const props = defineProps<{ table: { name: string; ruleset: string }; isMaster: boolean; saving: boolean }>()
const emit = defineEmits<{ close: []; save: [input: TableInput]; delete: []; leave: [] }>()

const name = ref<string | number>(props.table.name)
const ruleset = ref<string>(props.table.ruleset)
const nameError = ref('')

// Outro aparelho do Mestre mudou: acompanha
watch(
  () => props.table,
  (t) => {
    name.value = t.name
    ruleset.value = t.ruleset
  },
)

function save() {
  const trimmed = String(name.value).trim()
  if (!trimmed) {
    nameError.value = 'Dê um nome para a mesa.'
    return
  }
  nameError.value = ''
  emit('save', { name: trimmed, ruleset: ruleset.value })
}
</script>
