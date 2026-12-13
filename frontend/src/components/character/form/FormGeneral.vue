<template>
  <div class="space-y-6">
  <div class="flex flex-col gap-6 sm:flex-row">
    <PhotoPicker
      :src="photoSrc"
      :name="form.name"
      :archetype="selectedClass?.archetype ?? null"
      :error="photoError"
      class="sm:w-40 shrink-0"
      @select="$emit('selectPhoto', $event)"
    />

    <div class="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
      <BaseSelect
        v-model="form.systemId"
        label="Sistema de RPG"
        :options="systemOptionList"
        hint="A mesa só aceita fichas do sistema dela. O sistema decide quais partes da ficha aparecem (abas e campos)."
        class="sm:col-span-2"
      />
      <BaseSelect
        v-if="worldOptionList.length > 1"
        v-model="form.worldId"
        label="Mundo"
        :options="worldOptionList"
        hint="Opcional. A ficha de um mundo só entra nas mesas desse mundo (ou sem mundo)."
        class="sm:col-span-2"
      />
      <BaseInput
        v-model="form.name"
        label="Nome"
        placeholder="Nome do personagem"
        :maxlength="LIMITS.name"
        :error="errors.name"
        required
        class="sm:col-span-2"
      />
      <BaseInput
        v-model="form.race"
        label="Raça"
        placeholder="Ex.: Humano, Meio-sombra"
        :maxlength="LIMITS.race"
        :error="errors.race"
        required
      />
      <BaseSelect
        v-if="showClass"
        v-model="form.classId"
        label="Classe"
        :placeholder="requireClass ? 'Selecione uma classe' : undefined"
        :placeholder-value="0"
        :options="classOptions"
        :error="errors.classId"
        :hint="requireClass ? 'As oficiais (Ashen, Shard e Lumen) e as criadas no menu Classes.' : 'Opcional. As classes deste sistema são criadas no menu Classes.'"
        :required="requireClass"
        data-testid="class-select"
      >
        <template v-if="selectedClass" #aside>
          <button type="button" class="text-xs text-accent hover:underline" @click="$emit('showClass')">
            Ver habilidades
          </button>
        </template>
      </BaseSelect>

      <BaseInput v-model="form.level" label="Grau" type="number" :min="0" hint="Todo personagem começa no Grau 0." />
      <BaseInput v-model="form.age" label="Idade" type="number" :min="0" />
      <BaseInput
        v-model="form.occupation"
        label="Ocupação"
        placeholder="Ex.: Ex-bombeiro, Bibliotecária"
        :maxlength="LIMITS.occupation"
        :error="errors.occupation"
      />
      <BaseInput
        v-model="form.personality"
        label="Personalidade"
        placeholder="Ex.: Teimoso, protetor"
        :maxlength="LIMITS.personality"
        :error="errors.personality"
      />
      <BaseInput v-model="form.height" label="Altura (m)" type="number" :min="0" step="0.01" placeholder="1.75" />
      <BaseInput v-model="form.weight" label="Peso (kg)" type="number" :min="0" step="0.1" placeholder="70.5" />
      <BaseInput v-model="form.coins" label="Moedas (Luminar)" type="number" :min="0" class="sm:col-span-2" />
    </div>
  </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import { LIMITS, type CharacterForm, type FormErrors } from '@/domain/character-form'
import type { CharacterSystem, RPGClass } from '@/types/character.types'
import type { SystemSummary } from '@/types/system.types'
import { systemOptions } from '@/domain/systems'
import { classSelectOptions } from '@/domain/classes'
import { sheetWorldOptions } from '@/domain/worlds'
import type { TableWorld, WorldSummary } from '@/types/world.types'
import PhotoPicker from './PhotoPicker.vue'

const form = defineModel<CharacterForm>('form', { required: true })

const props = defineProps<{
  errors: FormErrors
  /** Classes do sistema escolhido. */
  classes: RPGClass[]
  selectedClass: RPGClass | null
  /** Classe salva da ficha (fica no select mesmo se não estiver mais na lista). */
  currentClass?: { id: number; name: string } | null
  /** Classe obrigatória (RPG Maker); nos outros sistemas é opcional e só aparece se houver classes. */
  requireClass?: boolean
  photoSrc: string | null
  photoError?: string
  /** Sistemas que dá para escolher e o salvo na ficha. */
  systems: SystemSummary[]
  currentSystem?: CharacterSystem | null
  /** Mundos que dá para escolher e o salvo na ficha. */
  worlds?: WorldSummary[]
  currentWorld?: TableWorld | null
}>()

defineEmits<{ showClass: []; selectPhoto: [event: Event] }>()

const systemOptionList = computed(() => systemOptions(props.systems, props.currentSystem))
const worldOptionList = computed(() => sheetWorldOptions(props.worlds ?? [], props.currentWorld))

const classOptions = computed(() => classSelectOptions(props.classes, { required: !!props.requireClass, current: props.currentClass }))
/** No RPG Maker sempre; nos outros sistemas, só quando há alguma classe para escolher. */
const showClass = computed(() => !!props.requireClass || classOptions.value.length > 1)
</script>
