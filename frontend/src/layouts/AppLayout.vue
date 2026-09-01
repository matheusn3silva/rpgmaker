<template>
    <div
        class="min-h-screen transition-colors duration-200"
        style="background-color: var(--bg-page); color: var(--text-primary);"
    >
        <AppNavBar />

        <main class="container mx-auto px-4 py-6 max-w-3xl">
            <slot />
        </main>
    </div>
</template>

<script setup lang="ts">
import AppNavBar from '@/components/general/AppNavBar.vue'
</script>