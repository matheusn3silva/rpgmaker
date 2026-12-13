<template>
  <div class="space-y-8">
    <section v-if="!hideOwn">
      <SectionTitle>Habilidades do personagem</SectionTitle>
      <div v-if="characterSkills.length" class="space-y-3">
        <SkillCard v-for="skill in characterSkills" :key="skill.id" :skill="skill" :show-costs="showCosts" :resources="resources" />
      </div>
      <div v-else class="rounded-md border border-dashed border-line-strong p-5 text-center">
        <p class="text-sm text-fg-faint">Nenhuma habilidade própria criada.</p>
        <BaseButton variant="ghost" size="sm" class="mt-2" :to="`/characters/${characterId}/edit?tab=skills`">
          <AppIcon name="plus" :size="14" /> Criar habilidade
        </BaseButton>
      </div>
    </section>

    <section v-if="classId">
      <SectionTitle>Habilidades de classe</SectionTitle>
      <StateMessage v-if="loading" tone="loading">Carregando habilidades da classe...</StateMessage>
      <div v-else-if="classSkills.length" class="space-y-3">
        <SkillCard v-for="skill in classSkills" :key="skill.id" :skill="skill" :show-costs="showCosts" :resources="resources" />
      </div>
      <p v-else class="text-sm text-fg-faint">Nenhuma habilidade de classe encontrada.</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { classesApi } from '@/api/classes.api'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import SkillCard from '../SkillCard.vue'
import type { SkillResourceOption } from '@/domain/skill-resource'
import type { CharacterSkill, ClassSkill } from '@/types/character.types'

/**
 * `classId` nulo: ficha sem classe. `hideOwn`: o sistema não usa as Habilidades.
 * `showCosts`: o sistema tem Centelha e Brasa (só o RPG Maker). `resources`: os Recursos da ficha do
 * sistema que as habilidades gastam (nos outros sistemas).
 */
const props = withDefaults(
  defineProps<{
    characterId: number
    classId: number | null
    characterSkills: CharacterSkill[]
    hideOwn?: boolean
    showCosts?: boolean
    resources?: SkillResourceOption[]
  }>(),
  { showCosts: true, resources: () => [] },
)

const classSkills = ref<ClassSkill[]>([])
const loading = ref(true)

onMounted(async () => {
  if (!props.classId) {
    loading.value = false
    return
  }
  try {
    const { data } = await classesApi.getById(props.classId)
    classSkills.value = data.skills ?? []
  } catch {
    classSkills.value = []
  } finally {
    loading.value = false
  }
})
</script>
