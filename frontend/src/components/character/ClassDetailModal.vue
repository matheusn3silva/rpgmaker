<template>
  <BaseModal :title="rpgClass.name" :description="rpgClass.description" @close="$emit('close')">
    <p class="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      <span v-if="archetype" class="text-fg-muted">Foco: <strong :class="archetype.colorClass">{{ archetype.focus }}</strong></span>
      <span v-if="rpgClass.sparkAttribute" class="text-fg-muted">
        Centelha: <strong class="text-spark">{{ sparkFormulaLabel(rpgClass.sparkAttribute) }}</strong>
      </span>
      <span class="text-fg-muted">Sistema: <strong class="text-fg">{{ rpgClass.system.name }}</strong></span>
      <span v-if="!rpgClass.official && rpgClass.ownerName" class="text-fg-muted">Por {{ rpgClass.ownerName }}</span>
    </p>

    <StateMessage v-if="loading" tone="loading">Carregando habilidades...</StateMessage>
    <div v-else-if="skills.length" class="space-y-3">
      <SkillCard v-for="skill in skills" :key="skill.id" :skill="skill" :show-costs="rpgClass.usesSpark" :resources="resources" />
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
import { sparkFormulaLabel } from '@/utils/spark'
import type { ClassSkill, RPGClass } from '@/types/character.types'
import SkillCard from './SkillCard.vue'

const props = defineProps<{ rpgClass: RPGClass }>()
defineEmits<{ close: [] }>()

const skills = ref<ClassSkill[]>([])
const resources = ref<{ id: string; label: string }[]>([])
const loading = ref(true)
const archetype = computed(() => (props.rpgClass.archetype ? ARCHETYPES[props.rpgClass.archetype] : null))

onMounted(async () => {
  try {
    const { data } = await classesApi.getById(props.rpgClass.id)
    skills.value = data.skills ?? []
    resources.value = data.resources ?? []
  } catch {
    skills.value = []
  } finally {
    loading.value = false
  }
})
</script>
