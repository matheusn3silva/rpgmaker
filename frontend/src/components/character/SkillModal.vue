<template>
  <BaseModal
    :title="editingSkill ? 'Editar habilidade' : 'Nova habilidade'"
    :description="description ?? 'Habilidade exclusiva deste personagem.'"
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
      <BaseSelect v-model="local.type" label="Tipo" :options="SKILL_TYPE_OPTIONS" data-testid="skill-type" />
      <p v-if="passive" class="text-xs text-fg-faint" data-testid="passive-hint">
        Passivas valem o tempo todo: não são usadas na mesa<template v-if="showCosts"> e não gastam Centelha nem Brasa</template>.
      </p>
      <BaseInput v-if="showCosts && !passive" v-model="local.sparkCost" label="Custo de Centelha" type="number" :min="0" />

      <!-- Fora do RPG Maker: a habilidade pode gastar um Recurso da ficha do sistema (Mana, Energia…) -->
      <div v-if="!showCosts && !passive && resources.length" class="grid grid-cols-[1fr_7rem] items-start gap-3" data-testid="skill-resource">
        <BaseSelect v-model="local.resourceField" label="Recurso gasto" :options="resourceOptions" hint="Gasto ao usar na mesa." />
        <BaseInput
          v-if="local.resourceField"
          v-model="local.resourceCost"
          label="Custo"
          type="number"
          :min="0"
          :max="SKILL_RESOURCE_COST_MAX"
          data-testid="skill-resource-cost"
        />
      </div>

      <fieldset v-if="showCosts && !passive" class="space-y-3 rounded-md border border-line p-4">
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
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import { LIMITS } from '@/domain/character-form'
import { DEFAULT_SKILL_TYPE, SKILL_TYPE_OPTIONS } from '@/domain/labels'
import { SKILL_RESOURCE_COST_MAX, skillResourcePayload, type SkillResourceOption } from '@/domain/skill-resource'
import type { SkillDraft } from '@/types/character.types'

/**
 * `showCosts`: o sistema tem Centelha e Brasa (só o RPG Maker). Sem ele, a habilidade não tem
 * custo de Centelha nem aprimoramento, mas pode gastar um dos `resources` (Recursos da ficha do sistema).
 */
const props = withDefaults(
  defineProps<{
    editingSkill?: SkillDraft | null
    description?: string
    showCosts?: boolean
    /** Recursos da ficha do sistema que a habilidade pode gastar (fora do RPG Maker). */
    resources?: SkillResourceOption[]
  }>(),
  { showCosts: true, resources: () => [] },
)
const emit = defineEmits<{ save: [skill: Omit<SkillDraft, 'tempId'>]; close: [] }>()

const showErrors = ref(false)
const local = ref({
  type: props.editingSkill?.type ?? DEFAULT_SKILL_TYPE,
  name: props.editingSkill?.name ?? '',
  description: props.editingSkill?.description ?? '',
  sparkCost: props.editingSkill?.sparkCost ?? 0,
  emberCost: props.editingSkill?.emberCost ?? 0,
  upgradeDescription: props.editingSkill?.upgradeDescription ?? '',
  resourceField: props.editingSkill?.resourceField ?? '',
  resourceCost: props.editingSkill?.resourceCost ?? 0,
})

const resourceOptions = computed(() => [{ value: '', label: 'Nenhum' }, ...props.resources.map((r) => ({ value: r.id, label: r.label }))])

const passive = computed(() => local.value.type === 'PASSIVA')

function handleSave() {
  showErrors.value = true
  if (!local.value.name.trim() || !local.value.description.trim()) return
  // A passiva não é usada na mesa: custos e aprimoramento não valem para ela
  const costs = passive.value || !props.showCosts ? { sparkCost: 0, emberCost: 0, upgradeDescription: '' } : {}
  const resource = skillResourcePayload(local.value, props.showCosts ? [] : props.resources)
  emit('save', { id: props.editingSkill?.id, ...local.value, ...costs, ...resource })
}
</script>
