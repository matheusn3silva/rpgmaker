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

      <!-- Na mesa: ao usar, a pessoa toca nas peças afetadas; o dado e o efeito vão para elas -->
      <fieldset v-if="!passive" class="space-y-3 rounded-md border border-line p-4" data-testid="skill-targeting">
        <legend class="flex items-center gap-1 px-1 text-xs font-semibold uppercase tracking-wider text-fg-faint">
          <AppIcon name="target" :size="12" class="text-accent" /> Alvos na mesa (opcional)
        </legend>
        <BaseSwitch
          v-model="targeted"
          label="Escolher alvos ao usar"
          hint="Na mesa, você toca nas peças afetadas e o dano, a cura ou o efeito vão para elas."
          testid="skill-targeted"
        />
        <template v-if="targeted">
          <BaseSelect v-model="targetRoll" label="O dado da habilidade" :options="TARGET_ROLL_OPTIONS" data-testid="skill-target-roll" />
          <!-- Dano: qual Defesa dos alvos desconta (a cada 3 pontos, 1 de dano a menos) -->
          <BaseSelect
            v-if="targetRoll === 'DANO'"
            v-model="damageType"
            label="Tipo do dano"
            :options="DAMAGE_TYPE_OPTIONS"
            hint="Criaturas e NPCs descontam a Defesa desse tipo."
            data-testid="skill-damage-type"
          />
          <p v-if="targetRoll !== 'NENHUM'" class="text-xs text-fg-faint" data-testid="skill-target-dice">
            <template v-if="dice">Rola <strong class="text-fg-muted">{{ dice }}</strong> (o dado da descrição) a cada uso.</template>
            <template v-else>Escreva o dado na descrição (como "Dano 1d8") para a mesa rolar {{ targetRoll === 'CURA' ? 'a cura' : 'o dano' }}.</template>
            <template v-if="upgradeDice"> Aprimorada, rola <strong class="text-fg-muted">{{ upgradeDice }}</strong>.</template>
          </p>
          <BaseSwitch v-model="withEffect" label="Pôr um efeito nos alvos" hint="Como Atordoado, que faz perder a vez." testid="skill-with-effect" />
          <EffectForm v-if="withEffect" v-model="effect" :has-spark="showCosts" />
          <!-- Com aprimoramento (Brasa): o aprimorado pode pôr outro efeito (mais turnos, Perde a vez…) -->
          <template v-if="hasUpgrade">
            <BaseSwitch
              v-model="withUpgradeEffect"
              label="Outro efeito ao aprimorar"
              :hint="withEffect ? 'Ao gastar Brasa, os alvos recebem este efeito no lugar do de cima.' : 'Ao gastar Brasa, os alvos recebem este efeito.'"
              testid="skill-upgrade-effect"
            />
            <div v-if="withUpgradeEffect" class="rounded-md border border-ember/40 p-3" data-testid="skill-upgrade-effect-form">
              <p class="mb-2 flex items-center gap-1 text-xs font-semibold text-ember">
                <AppIcon name="flame" :size="12" /> Efeito aprimorado
              </p>
              <EffectForm v-model="upgradeEffect" :has-spark="showCosts" />
            </div>
          </template>
        </template>
        <p v-if="showErrors && targetingProblem" class="text-sm text-danger" role="alert">{{ targetingProblem }}</p>
      </fieldset>
    </form>

    <template #footer>
      <BaseButton variant="secondary" class="flex-1" @click="$emit('close')">Cancelar</BaseButton>
      <BaseButton type="submit" form="skill-form" class="flex-1">Salvar habilidade</BaseButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseSwitch from '@/components/ui/BaseSwitch.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import EffectForm from '@/components/table/EffectForm.vue'
import { formulaIn } from '@/domain/bestiary'
import { LIMITS } from '@/domain/character-form'
import { DEFAULT_SKILL_TYPE, SKILL_TYPE_OPTIONS } from '@/domain/labels'
import { SKILL_RESOURCE_COST_MAX, skillResourcePayload, type SkillResourceOption } from '@/domain/skill-resource'
import { TARGET_ROLL_OPTIONS, targetingError, targetingPayload, type SkillTargetRoll, type SkillTargeting } from '@/domain/skill-targeting'
import { DAMAGE_TYPE_INFO, DEFAULT_SKILL_DAMAGE_TYPE, SKILL_DAMAGE_TYPES, type SkillDamageType } from '@/domain/damage-defense'
import { emptyEffect } from '@/domain/token-effects'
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

// ── Alvos na mesa: o que o dado faz nas peças escolhidas e o efeito posto nelas ──
const saved = props.editingSkill?.targeting ?? null
const targeted = ref(saved !== null)
const targetRoll = ref<SkillTargetRoll>(saved?.roll ?? 'DANO')
const damageType = ref<SkillDamageType>(saved?.damageType ?? DEFAULT_SKILL_DAMAGE_TYPE)
const DAMAGE_TYPE_OPTIONS = SKILL_DAMAGE_TYPES.map((value) => ({ value, label: DAMAGE_TYPE_INFO[value].label }))
const withEffect = ref(Boolean(saved?.effect))
const effect = ref(saved?.effect ?? emptyEffect())
/** O dado escrito na descrição (o que a mesa rola). */
const dice = computed(() => formulaIn(local.value.description))

// Aprimorado (só com Brasa e com o texto do aprimoramento): outro efeito, se a pessoa quiser
const hasUpgrade = computed(() => props.showCosts && local.value.upgradeDescription.trim() !== '')
const upgradeDice = computed(() => (hasUpgrade.value && targetRoll.value !== 'NENHUM' ? formulaIn(local.value.upgradeDescription) : null))
const withUpgradeEffect = ref(Boolean(saved?.upgradeEffect))
const upgradeEffect = ref(saved?.upgradeEffect ?? emptyEffect())
// Ligou "Outro efeito ao aprimorar": começa da cópia do efeito de cima, para mudar só os números
watch(withUpgradeEffect, (on) => {
  if (on && !upgradeEffect.value.name.trim() && withEffect.value) upgradeEffect.value = { ...effect.value }
})

const targeting = computed<SkillTargeting | null>(() =>
  targeted.value && !passive.value
    ? {
        roll: targetRoll.value,
        effect: withEffect.value ? effect.value : null,
        upgradeEffect: hasUpgrade.value && withUpgradeEffect.value ? upgradeEffect.value : null,
        damageType: damageType.value,
      }
    : null,
)
const targetingProblem = computed(() => targetingError(targeting.value))

function handleSave() {
  showErrors.value = true
  if (!local.value.name.trim() || !local.value.description.trim() || targetingProblem.value) return
  // A passiva não é usada na mesa: custos e aprimoramento não valem para ela
  const costs = passive.value || !props.showCosts ? { sparkCost: 0, emberCost: 0, upgradeDescription: '' } : {}
  const resource = skillResourcePayload(local.value, props.showCosts ? [] : props.resources)
  const chosen = targetingPayload(targeting.value, local.value.type, props.showCosts)
  emit('save', { id: props.editingSkill?.id, ...local.value, ...costs, ...resource, targeting: chosen })
}
</script>
