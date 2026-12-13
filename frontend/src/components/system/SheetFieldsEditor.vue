<template>
  <!-- Lista de campos de uma ficha do sistema (de personagem ou de NPC): nome, tipo, atributo da perícia e ordem -->
  <div class="space-y-3">
    <ul v-if="fields.length" class="space-y-2">
      <li v-for="(field, i) in fields" :key="field.id ?? `novo-${i}`" class="flex flex-wrap items-start gap-2 sm:flex-nowrap" :data-testid="`${testidPrefix}-${i}`">
        <input
          v-model="field.label"
          type="text"
          :aria-label="`Nome do campo ${i + 1}${ariaSuffix}`"
          placeholder="Nome do campo"
          :maxlength="SHEET_LIMITS.label"
          :class="[fieldClasses, 'min-w-0 flex-1 basis-full border-line sm:basis-0']"
        />
        <!-- Largura fixa no computador (o fieldClasses traz w-full); no celular, divide a linha com os botões -->
        <div class="min-w-0 flex-1 sm:w-40 sm:flex-none">
          <select v-model="field.type" :aria-label="`Tipo do campo ${field.label || i + 1}${ariaSuffix}`" :class="[fieldClasses, 'border-line']">
            <option v-for="t in SHEET_FIELD_TYPES" :key="t.type" :value="t.type">{{ t.label }}</option>
          </select>
        </div>
        <!-- Perícia: o atributo dela (as regras estilo D&D e Ordem Paranormal usam no teste) -->
        <div v-if="field.type === 'PERICIA' && attributes.length" class="min-w-0 flex-1 sm:w-40 sm:flex-none">
          <select
            :value="field.attribute ?? ''"
            :aria-label="`Atributo da perícia ${field.label || i + 1}${ariaSuffix}`"
            :class="[fieldClasses, 'border-line']"
            :data-testid="`${attributeTestidPrefix}-${i}`"
            @change="field.attribute = ($event.target as HTMLSelectElement).value || undefined"
          >
            <option value="">Sem atributo</option>
            <option v-for="a in attributes" :key="a.id" :value="a.id">{{ a.label }}</option>
          </select>
        </div>
        <div class="flex shrink-0 gap-1">
          <BaseButton variant="ghost" size="icon" :disabled="i === 0" :aria-label="`Subir ${field.label || 'o campo'}${ariaSuffix}`" @click="move(i, -1)">
            <AppIcon name="chevron-up" :size="16" />
          </BaseButton>
          <BaseButton
            variant="ghost"
            size="icon"
            :disabled="i === fields.length - 1"
            :aria-label="`Descer ${field.label || 'o campo'}${ariaSuffix}`"
            @click="move(i, 1)"
          >
            <AppIcon name="chevron-down" :size="16" />
          </BaseButton>
          <BaseButton variant="danger-ghost" size="icon" :aria-label="`Remover o campo ${field.label || i + 1}${ariaSuffix}`" @click="fields.splice(i, 1)">
            <AppIcon name="trash" :size="16" />
          </BaseButton>
        </div>
      </li>
    </ul>
    <slot />
    <p v-if="removeNote && fields.length" class="text-xs text-fg-muted">{{ removeNote }}</p>
    <p v-if="error" class="text-sm text-danger">{{ error }}</p>
    <BaseButton
      v-if="fields.length < SHEET_LIMITS.fields"
      variant="secondary"
      size="sm"
      @click="fields.push({ id: newFieldId(fields.map((f) => f.id)), label: '', type: 'ATRIBUTO' })"
    >
      <AppIcon name="plus" :size="15" /> Adicionar campo
    </BaseButton>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { fieldClasses } from '@/components/ui/field-classes'
import { attributeOptions, moveField, newFieldId, SHEET_FIELD_TYPES, SHEET_LIMITS } from '@/domain/system-sheet'
import type { SheetField } from '@/types/system.types'

const fields = defineModel<SheetField[]>({ required: true })
withDefaults(
  defineProps<{
    /** Aviso sobre remover campos (só na edição). */
    removeNote?: string
    error?: string
    /** Prefixos dos data-testid (a ficha de NPC usa outros, para não repetir os da ficha de personagem). */
    testidPrefix?: string
    attributeTestidPrefix?: string
    /** Fim dos nomes acessíveis (" da ficha de NPC"), para os botões das duas listas não terem o mesmo nome. */
    ariaSuffix?: string
  }>(),
  { removeNote: '', error: '', testidPrefix: 'sheet-field', attributeTestidPrefix: 'field-attribute', ariaSuffix: '' },
)

/** Atributos da lista, para ligar cada perícia ao seu. */
const attributes = computed(() => attributeOptions(fields.value))

function move(index: number, direction: -1 | 1) {
  fields.value = moveField(fields.value, index, direction)
}
</script>
