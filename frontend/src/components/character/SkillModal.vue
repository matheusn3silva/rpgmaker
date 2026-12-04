<template>
  <BaseModal
    :title="editingSkill ? 'Editar habilidade' : 'Nova habilidade'"
    description="Habilidade ativa (Ação) exclusiva deste personagem."
    @close="$emit('close')"
  >
    <form id="skill-form" class="space-y-4" @submit.prevent="handleSave">
      <BaseInput
        v-model="local.name"
        label="Nome"
        placeholder="Ex.: Golpe Fantasma"
        :maxlength="LIMITS.skillName"
        :error="showErrors && !local.name.trim() ? 'Informe o nome.' : undefined"
        required
      />
      <BaseTextarea
        v-model="local.description"
        label="Descrição"
        placeholder="Descreva o efeito da habilidade..."
        :error="showErrors && !local.description.trim() ? 'Descreva o efeito.' : undefined"
        required
      />
      <BaseInput v-model="local.sparkCost" label="Custo de Centelha" type="number" :min="0" />

      <fieldset class="space-y-3 rounded-lg border border-line p-4">
        <legend class="flex items-center gap-1 px-1 text-xs font-semibold uppercase tracking-wider text-fg-faint">
          <AppIcon name="flame" :size="12" class="text-ember" /> Aprimoramento com Brasa (opcional)
        </legend>
        <BaseTextarea
          v-model="local.upgradeDescription"
          label="Efeito aprimorado"
          :rows="2"
          placeholder="O que muda ao gastar Brasa..."
        />
        <BaseInput v-model="local.emberCost" label="Custo de Brasa" type="number" :min="0" />
      </fieldset>
    </form>

    <template #footer>
      <BaseButton variant="secondary" class="flex-1" @click="$emit('close')">Cancelar</BaseButton>
      <BaseButton type="submit" form="skill-form" class="flex-1">Salvar habilidade</BaseButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import { LIMITS } from '@/domain/character-form'
import type { SkillDraft } from '@/types/character.types'

const props = defineProps<{ editingSkill?: SkillDraft | null }>()
const emit = defineEmits<{ save: [skill: Omit<SkillDraft, 'tempId'>]; close: [] }>()

const showErrors = ref(false)
const local = ref({
  name: props.editingSkill?.name ?? '',
  description: props.editingSkill?.description ?? '',
  sparkCost: props.editingSkill?.sparkCost ?? 0,
  emberCost: props.editingSkill?.emberCost ?? 0,
  upgradeDescription: props.editingSkill?.upgradeDescription ?? '',
})

function handleSave() {
  showErrors.value = true
  if (!local.value.name.trim() || !local.value.description.trim()) return
  emit('save', { id: props.editingSkill?.id, ...local.value })
}
</script>
