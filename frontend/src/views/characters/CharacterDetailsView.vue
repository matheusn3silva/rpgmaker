<template>
  <AppLayout>
    <RouterLink to="/characters" class="mb-4 inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg">
      <AppIcon name="arrow-left" :size="14" /> Personagens
    </RouterLink>

    <StateMessage v-if="store.loading" tone="loading">Carregando personagem...</StateMessage>
    <StateMessage v-else-if="store.error" tone="error">{{ store.error }}</StateMessage>

    <template v-else-if="character">
      <!-- Cabeçalho da ficha -->
      <BaseCard>

        <div class="flex flex-col gap-5 sm:flex-row sm:items-start">
          <CharacterAvatar :src="character.photoUrl" :name="character.name" :archetype="character.archetype" size="lg" class="self-center sm:self-start" />

          <div class="min-w-0 flex-1 text-center sm:text-left">
            <div class="flex flex-col items-center gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div class="min-w-0">
                <h1 class="font-display text-2xl font-bold text-fg break-words sm:text-3xl">{{ character.name }}</h1>
                <p class="mt-1 text-sm text-fg-muted">
                  {{ character.race }}
                  <template v-if="character.class_name">
                    · <span class="font-semibold" :class="archetype?.colorClass ?? 'text-accent'">{{ character.class_name }}</span>
                    <span v-if="archetype" class="text-fg-faint"> ({{ archetype.focus }})</span>
                  </template>
                </p>
              </div>
              <div class="flex shrink-0 flex-wrap items-center justify-center gap-2">
                <BaseBadge tone="accent" class="text-sm">{{ gradeLabel(character.level) }}</BaseBadge>
                <BaseButton variant="secondary" size="sm" :to="`/characters/${character.id}/edit`">
                  <AppIcon name="edit" :size="14" /> Editar
                </BaseButton>
                <BaseButton variant="secondary" size="sm" title="Baixar o personagem num arquivo .json" @click="exportCharacter">
                  <AppIcon name="download" :size="14" /> Exportar
                </BaseButton>
              </div>
            </div>

            <!-- Só o que o sistema da ficha usa: Vida, Alma e Movimento vêm dos Atributos; Centelha e Brasa, do Arquétipo -->
            <div v-if="character.status && (uses('ATRIBUTOS') || uses('ARQUETIPO'))" class="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5">
              <ResourceStat v-if="uses('ATRIBUTOS')" label="Vida" :value="character.status.vitality" icon="heart" color-class="text-vitality" />
              <template v-if="uses('ARQUETIPO')">
                <ResourceStat
                  label="Centelha"
                  :value="character.status.spark"
                  icon="sparkles"
                  color-class="text-spark"
                  :hint="character.sparkAttribute ? sparkFormulaLabel(character.sparkAttribute) : undefined"
                />
                <ResourceStat label="Brasa" :value="character.status.embers" icon="flame" color-class="text-ember" />
              </template>
              <template v-if="uses('ATRIBUTOS')">
                <ResourceStat label="Alma" :value="character.status.soul" color-class="text-soul" />
                <ResourceStat label="Movimento" :value="character.status.movement" />
              </template>
            </div>
          </div>
        </div>
      </BaseCard>

      <BaseTabs v-model="activeTab" :tabs="tabs" class="mt-6 mb-5" />

      <BaseCard>
        <TabGeneralData v-if="activeTab === 'general'" :character="character" />
        <TabAttributes v-else-if="activeTab === 'attributes'" :character="character" />
        <TabProficiencies v-else-if="activeTab === 'proficiencies'" :proficiencies="character.proficiencies" />
        <TabSkills
          v-else-if="activeTab === 'skills'"
          :character-id="character.id"
          :class-id="character.classId"
          :hide-own="!uses('HABILIDADES')"
          :show-costs="uses('ARQUETIPO')"
          :resources="skillResourceOptions"
          :character-skills="character.skills ?? []"
        />
        <TabSystemSheet
          v-else-if="activeTab === 'system' && character.system?.sheetFields?.length"
          :fields="character.system.sheetFields"
          :values="character.systemSheet ?? {}"
          :system-name="character.system.name"
          :base="character.attributes"
        />
        <TabHistory v-else-if="activeTab === 'history'" :character="character" />
      </BaseCard>
    </template>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseTabs from '@/components/ui/BaseTabs.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import CharacterAvatar from '@/components/character/CharacterAvatar.vue'
import ResourceStat from '@/components/character/ResourceStat.vue'
import TabAttributes from '@/components/character/tabs/TabAttributes.vue'
import TabGeneralData from '@/components/character/tabs/TabGeneralData.vue'
import TabHistory from '@/components/character/tabs/TabHistory.vue'
import TabProficiencies from '@/components/character/tabs/TabProficiencies.vue'
import TabSkills from '@/components/character/tabs/TabSkills.vue'
import TabSystemSheet from '@/components/character/tabs/TabSystemSheet.vue'
import { ARCHETYPES, gradeLabel } from '@/domain/labels'
import { characterFileName, toCharacterFile } from '@/domain/character-transfer'
import { downloadJson } from '@/utils/download'
import { sparkFormulaLabel } from '@/utils/spark'
import { useCharacterStore } from '@/stores/character.store'
import { hasPart, partsOf } from '@/domain/system-sheet'
import { skillResources } from '@/domain/skill-resource'
import type { BasePart } from '@/types/system.types'

type TabId = 'general' | 'attributes' | 'proficiencies' | 'skills' | 'system' | 'history'
const TABS: { id: TabId; label: string }[] = [
  { id: 'general', label: 'Dados gerais' },
  { id: 'attributes', label: 'Atributos' },
  { id: 'proficiencies', label: 'Perícias' },
  { id: 'skills', label: 'Habilidades' },
  { id: 'system', label: 'Ficha do sistema' },
  { id: 'history', label: 'História' },
]

const route = useRoute()
const store = useCharacterStore()
const activeTab = ref<TabId>('general')

const character = computed(() => store.currentCharacter)
/** Só as 3 classes oficiais têm arquétipo (cor e foco). */
const archetype = computed(() => (character.value?.archetype ? ARCHETYPES[character.value.archetype] : null))
/** Partes da ficha base que o sistema da ficha usa. */
const uses = (part: BasePart) => hasPart(partsOf(character.value?.system), part)
/** Fora do RPG Maker: os Recursos da ficha que as habilidades gastam (para mostrar o custo). */
const skillResourceOptions = computed(() =>
  skillResources(character.value?.system?.sheetFields, partsOf(character.value?.system), character.value?.system?.lifeField),
)
/** Aba de cada parte da ficha base (a de Habilidades também mostra as da classe, em qualquer sistema). */
const TAB_PARTS: Partial<Record<TabId, () => boolean>> = {
  attributes: () => uses('ATRIBUTOS'),
  proficiencies: () => uses('PERICIAS'),
  skills: () => !!character.value?.classId || uses('HABILIDADES'),
}
/** A aba "Ficha do sistema" só aparece se o sistema tiver campos próprios. */
const tabs = computed(() =>
  TABS.filter(
    (t) =>
      (t.id !== 'system' || !!character.value?.system?.sheetFields?.length) &&
      (TAB_PARTS[t.id]?.() ?? true),
  ),
)

onMounted(() => {
  const id = Number(route.params.id)
  if (!Number.isNaN(id)) store.fetchCharacterById(id)
})

/** Baixa o personagem num .json portátil (pode ser importado em outra conta). */
function exportCharacter() {
  if (!character.value) return
  downloadJson(characterFileName(character.value.name), toCharacterFile(character.value))
}
</script>
