<template>
  <article class="rounded-md border border-line bg-raised p-4">
    <header class="mb-1.5 flex items-start justify-between gap-3">
      <h4 class="text-sm font-semibold text-fg">{{ skill.name }}</h4>
      <BaseBadge :tone="type.tone" class="shrink-0">{{ type.label }}</BaseBadge>
    </header>

    <p class="text-sm leading-relaxed text-fg-muted">{{ skill.description }}</p>

    <div v-if="showCosts" class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-faint">
      <span v-if="skill.sparkCost > 0" class="inline-flex items-center gap-1">
        <AppIcon name="sparkles" :size="12" class="text-spark" />
        Centelha <strong class="text-spark">{{ skill.sparkCost }}</strong>
      </span>
      <span v-else-if="skill.type === 'PASSIVA'">Vale o tempo todo</span>
      <span v-else>Sem custo de Centelha</span>
    </div>
    <p v-else-if="skill.type === 'PASSIVA'" class="mt-3 text-xs text-fg-faint">Vale o tempo todo</p>
    <p v-else-if="resourceCost" class="mt-3 text-xs text-fg-faint" data-testid="skill-resource-cost">
      Gasta <strong class="text-accent">{{ resourceCostLabel(resourceCost) }}</strong> ao usar
    </p>

    <!-- Alvos na mesa: o que o dado faz nas peças escolhidas e o efeito posto nelas -->
    <p v-if="targeting" class="mt-2 flex items-start gap-1 text-xs text-fg-faint" data-testid="skill-targeting-summary">
      <AppIcon name="target" :size="12" class="mt-0.5 shrink-0 text-accent" />
      <span>{{ targetingSummary(targeting) }}</span>
    </p>

    <div v-if="showCosts && skill.upgradeDescription" class="mt-3 rounded-md border border-line bg-surface p-3">
      <p class="mb-1 flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-fg-faint">
        <AppIcon name="flame" :size="12" class="text-ember" />
        Aprimoramento
        <span v-if="skill.emberCost > 0" class="text-ember normal-case tracking-normal">· {{ skill.emberCost }} Brasa</span>
      </p>
      <p class="text-sm text-fg-muted">{{ skill.upgradeDescription }}</p>
    </div>

    <div v-if="$slots.actions" class="mt-3 flex justify-end gap-1 border-t border-line pt-2">
      <slot name="actions" />
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import { skillType } from '@/domain/labels'
import { resourceCostLabel, skillResourceCost, type SkillResourceOption } from '@/domain/skill-resource'
import { readSkillTargeting, targetingSummary } from '@/domain/skill-targeting'

/**
 * Serve para habilidades de classe e para as criadas pelo jogador (com o tipo escolhido).
 * `showCosts` = o sistema tem Centelha e Brasa (só o RPG Maker); nos outros, não há aprimoramento e o custo
 * é o Recurso da ficha que a habilidade escolheu (`resources`).
 */
const props = withDefaults(
  defineProps<{
    skill: {
      name: string
      description: string
      type?: string
      sparkCost: number
      emberCost: number
      upgradeDescription?: string | null
      resourceField?: string | null
      resourceCost?: number
      /** Alvos e efeito na mesa. */
      targeting?: unknown
    }
    showCosts?: boolean
    /** Recursos da ficha do sistema (fora do RPG Maker), para mostrar o que a habilidade gasta. */
    resources?: SkillResourceOption[]
  }>(),
  { showCosts: true, resources: () => [] },
)

const type = computed(() => skillType(props.skill.type ?? 'ATIVA_ACAO'))
const resourceCost = computed(() => (props.showCosts ? null : skillResourceCost(props.skill, props.resources)))
const targeting = computed(() => readSkillTargeting(props.skill.targeting, props.skill.type))
</script>
