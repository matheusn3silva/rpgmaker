<template>
  <!-- Máximos da ficha (Vida, Centelha, Brasa, Alma, Movimento): o dono e o Mestre mudam na mesa -->
  <div class="mt-2">
    <BaseButton v-if="!editing" variant="ghost" size="sm" data-testid="edit-maximums" @click="start">
      <AppIcon name="edit" :size="14" /> Editar máximos
    </BaseButton>
    <form v-else class="rounded-lg border border-line p-3" data-testid="maximums-form" @submit.prevent="save">
      <p class="mb-2 text-xs text-fg-muted">Máximos da ficha, para quando o personagem evolui. O dono e o Mestre podem mudar.</p>
      <div class="grid grid-cols-3 gap-1.5">
        <BaseInput
          v-for="key in keys"
          :key="key"
          v-model="local[key]"
          :label="STATUS_LABELS[key]"
          type="number"
          :min="0"
          :max="MAX_STATUS_VALUE"
          :data-testid="`max-${key}`"
        />
      </div>
      <div class="mt-2 flex justify-end gap-1">
        <BaseButton variant="secondary" size="sm" @click="editing = false">Cancelar</BaseButton>
        <BaseButton type="submit" size="sm" :disabled="busy">Salvar</BaseButton>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import { EDITABLE_STATUS_KEYS, MAX_STATUS_VALUE, STATUS_LABELS, statusChanges, type EditableStatus, type EditableStatusKey } from '@/domain/editable-status'

/** `null` = a ficha não tem esse status (parte que o sistema não usa). */
const props = defineProps<{ status: Partial<Record<EditableStatusKey, number | null>>; busy?: boolean }>()
const emit = defineEmits<{ save: [change: Partial<EditableStatus>] }>()

const editing = ref(false)
const local = ref<Partial<Record<EditableStatusKey, number>>>({})

const keys = computed(() => EDITABLE_STATUS_KEYS.filter((key) => typeof props.status[key] === 'number'))

function start() {
  local.value = Object.fromEntries(keys.value.map((key) => [key, props.status[key]]))
  editing.value = true
}

function save() {
  const change = statusChanges(props.status, local.value)
  editing.value = false
  if (change) emit('save', change)
}
</script>
