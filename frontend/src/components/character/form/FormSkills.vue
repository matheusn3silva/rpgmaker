<template>
  <div class="space-y-3">
    <p class="text-xs text-fg-faint">
      Habilidades exclusivas deste personagem: ativas (ação, movimento, reação ou ação bônus) ou passivas. Elas aparecem na ficha junto às habilidades da classe.
    </p>

    <SkillCard v-for="skill in skills" :key="skill.tempId" :skill="skill">
      <template #actions>
        <BaseButton variant="ghost" size="sm" @click="$emit('edit', skill)">
          <AppIcon name="edit" :size="14" /> Editar
        </BaseButton>
        <BaseButton variant="danger-ghost" size="sm" @click="$emit('remove', skill)">
          <AppIcon name="trash" :size="14" /> Remover
        </BaseButton>
      </template>
    </SkillCard>

    <button
      type="button"
      class="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-line-strong py-3 text-sm
             text-fg-muted transition-colors hover:border-accent hover:text-accent
             focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
      @click="$emit('create')"
    >
      <AppIcon name="plus" :size="16" /> Criar nova habilidade
    </button>
  </div>
</template>

<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import SkillCard from '../SkillCard.vue'
import type { SkillDraft } from '@/types/character.types'

defineProps<{ skills: SkillDraft[] }>()
defineEmits<{ create: []; edit: [skill: SkillDraft]; remove: [skill: SkillDraft] }>()
</script>
