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

/**
 * Serve para habilidades de classe e para as criadas pelo jogador (com o tipo escolhido).
 * `showCosts` = o sistema tem Centelha e Brasa (só o RPG Maker); nos outros, não há custo nem aprimoramento.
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
    }
    showCosts?: boolean
  }>(),
  { showCosts: true },
)

const type = computed(() => skillType(props.skill.type ?? 'ATIVA_ACAO'))
</script>
