<template>
  <div class="space-y-8">
    <section>
      <SectionTitle>Habilidades do personagem</SectionTitle>
      <div v-if="characterSkills.length" class="space-y-3">
        <SkillCard v-for="skill in characterSkills" :key="skill.id" :skill="skill" />
      </div>
      <div v-else class="rounded-lg border border-dashed border-line-strong p-5 text-center">
        <p class="text-sm text-fg-faint">Nenhuma habilidade própria criada.</p>
        <BaseButton variant="ghost" size="sm" class="mt-2" :to="`/characters/${characterId}/edit?tab=skills`">
          <AppIcon name="plus" :size="14" /> Criar habilidade
        </BaseButton>
      </div>
    </section>

    <section>
      <SectionTitle>Habilidades de classe</SectionTitle>
      <StateMessage v-if="loading" tone="loading">Carregando habilidades da classe...</StateMessage>
      <div v-else-if="classSkills.length" class="space-y-3">
        <SkillCard v-for="skill in classSkills" :key="skill.id" :skill="skill" />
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
import type { CharacterSkill, ClassSkill } from '@/types/character.types'

const props = defineProps<{ characterId: number; classId: number; characterSkills: CharacterSkill[] }>()

const classSkills = ref<ClassSkill[]>([])
const loading = ref(true)

onMounted(async () => {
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
