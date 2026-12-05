<template>
  <!-- Título de seção com ornamento (losango + filete), no estilo de livro antigo -->
  <h3 class="mb-3 flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.14em] text-accent">
    <span class="size-1.5 shrink-0 rotate-45 bg-accent-bg" aria-hidden="true" />
    <slot />
    <span class="h-px min-w-6 flex-1 bg-linear-to-r from-line-strong to-transparent" aria-hidden="true" />
  </h3>
</template>
