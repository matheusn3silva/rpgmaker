<template>
    <div
        class="grid gap-px bg-slate-950 border-2 border-slate-700 rounded-lg overflow-auto p-1 select-none"
        :style="gridStyle"
    >
        <div
            v-for="cellIndex in totalCells"
            :key="cellIndex"
            class="aspect-square bg-slate-800 hover:bg-slate-700 transition-colors"
        />
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
    rows?: number
    cols?: number
}>(), {
    rows: 12,
    cols: 16
})

const totalCells = computed(() => props.rows * props.cols)

const gridStyle = computed(() => ({
    gridTemplateColumns: `repeat(${props.cols}, minmax(32px, 1fr))`,
    gridTemplateRows: `repeat(${props.rows}, minmax(32px, 1fr))`
}))
</script>