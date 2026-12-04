<template>
  <BaseModal :title="rpgClass.name" :description="rpgClass.description" @close="$emit('close')">
    <p class="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      <span class="text-fg-muted">Foco: <strong :class="archetype.colorClass">{{ archetype.focus }}</strong></span>
      <span class="text-fg-muted">
        Centelha: <strong class="text-spark">{{ SPARK_FORMULA_LABEL[rpgClass.archetype] }}</strong>
      </span>
    </p>

    <StateMessage v-if="loading" tone="loading">Carregando habilidades...</StateMessage>
    <div v-else-if="skills.length" class="space-y-3">
      <SkillCard v-for="skill in skills" :key="skill.id" :skill="skill" />
    </div>
    <StateMessage v-else>Nenhuma habilidade cadastrada para esta classe.</StateMessage>
  </BaseModal>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'
import { classesApi } from '@/api/classes.api'
import BaseModal from '@/components/ui/BaseModal.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { ARCHETYPES } from '@/domain/labels'
import { SPARK_FORMULA_LABEL } from '@/utils/spark'
import type { ClassSkill, RPGClass } from '@/types/character.types'
import SkillCard from './SkillCard.vue'

const props = defineProps<{ rpgClass: RPGClass }>()
defineEmits<{ close: [] }>()

const skills = ref<ClassSkill[]>([])
const loading = ref(true)
const archetype = computed(() => ARCHETYPES[props.rpgClass.archetype])

onMounted(async () => {
  try {
    const { data } = await classesApi.getById(props.rpgClass.id)
    skills.value = data.skills ?? []
  } catch {
    skills.value = []
  } finally {
    loading.value = false
  }
})
</script>
