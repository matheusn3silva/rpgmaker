<template>
  <!-- Título de seção com ornamento (losango + filete), no estilo de livro antigo, na cor do menu da página (sem menu, o destaque) -->
  <h3 class="mb-3 flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.14em] text-section">
    <span class="size-1.5 shrink-0 rotate-45 bg-section" aria-hidden="true" />
    <slot />
    <span class="h-px min-w-6 flex-1 bg-linear-to-r from-line-strong to-transparent" aria-hidden="true" />
  </h3>
</template>
