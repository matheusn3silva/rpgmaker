<template>
  <button
    v-if="!modelValue"
    @click="$emit('update:modelValue', true)"
    class="w-11 h-11 rounded-full bg-slate-800/90 backdrop-blur border border-slate-600
           text-slate-100 shadow-lg flex items-center justify-center shrink-0"
  >
    <slot name="icon" />
  </button>

  <div
    v-else
    class="bg-slate-800/95 backdrop-blur border border-slate-600 rounded-xl shadow-xl
           flex flex-col overflow-hidden"
    style="width: min(92vw, 320px); max-height: min(70vh, 480px);"
  >
    <div class="flex items-center justify-between px-3 py-2 border-b border-slate-700 shrink-0">
      <h3 class="text-sm font-semibold text-slate-100">{{ title }}</h3>
      <button @click="$emit('update:modelValue', false)" class="text-slate-400 hover:text-slate-100 w-6 h-6 flex items-center justify-center">✕</button>
    </div>
    <div class="overflow-y-auto p-3 flex-1 min-h-0">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ modelValue: boolean; title: string }>()
defineEmits<{ 'update:modelValue': [value: boolean] }>()
</script>