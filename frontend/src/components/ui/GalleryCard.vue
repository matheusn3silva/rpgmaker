<template>
  <!--
    Cartão de galeria (Personagens, NPCs e Bestiário; pedido do autor em 2026-12-14): a imagem
    grande em cima, com um selo no canto esquerdo e, no direito, Editar/Excluir; embaixo, o nome
    (o link cobre o cartão inteiro), o que vier no slot e o pé. `accent`: a cor da categoria (NPCs),
    na borda e numa faixa entre a imagem e o texto; sem ela, a borda acende na cor do menu.
  -->
  <article
    class="frame group relative flex h-full flex-col overflow-hidden rounded-xl transition-colors focus-within:border-line-strong"
    :class="accent ? accent.border : 'hover:border-section/50'"
    :data-testid="testid"
  >
    <div class="relative w-full overflow-hidden bg-raised" :class="ASPECTS[aspect]" :data-testid="`${testid}-portrait`">
      <img
        v-if="imageUrl"
        :src="imageUrl"
        alt=""
        loading="lazy"
        class="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
        :class="aspect === 'portrait' ? 'object-[center_25%]' : 'object-center'"
      />
      <div v-else class="flex size-full items-center justify-center" :class="fallbackClass ?? 'bg-raised'" aria-hidden="true">
        <slot name="fallback">
          <span class="font-display font-bold" :class="[aspect === 'portrait' ? 'text-7xl' : 'text-5xl', initialClass ?? 'text-fg-faint']">{{
            title.charAt(0) || '?'
          }}</span>
        </slot>
      </div>

      <!-- Selo (Grau, categoria, tipo da criatura) -->
      <span
        v-if="badge"
        class="absolute top-2 left-2 rounded-full border bg-surface/85 px-2 py-0.5 text-xs font-semibold backdrop-blur-sm"
        :class="badgeClass ?? 'border-line text-fg'"
        :title="badgeTitle"
        :data-testid="`${testid}-badge`"
      >
        {{ badge }}
      </span>

      <!-- Editar e Excluir (por cima do link que cobre o cartão) -->
      <div v-if="editTo || deletable" class="absolute top-2 right-2 z-10 flex gap-1">
        <RouterLink v-if="editTo" :to="editTo" :class="ACTION" :aria-label="`Editar ${title}`" title="Editar">
          <AppIcon name="edit" :size="15" />
        </RouterLink>
        <button
          v-if="deletable"
          type="button"
          :class="[ACTION, 'hover:text-danger']"
          :aria-label="`Excluir ${title}`"
          title="Excluir"
          :data-testid="`${testid}-delete`"
          @click="$emit('delete')"
        >
          <AppIcon name="trash" :size="15" />
        </button>
      </div>
    </div>
    <div v-if="accent" class="h-1 shrink-0" :class="accent.bar" aria-hidden="true" />

    <div class="flex flex-1 flex-col p-3">
      <h3 class="truncate text-base leading-snug font-semibold text-fg">
        <!-- O link cobre o cartão inteiro (área de clique grande e acessível) -->
        <RouterLink :to="to" class="after:absolute after:inset-0 focus-visible:outline-none group-hover:text-accent">{{ title }}</RouterLink>
      </h3>
      <slot />
      <div v-if="$slots.footer" class="mt-auto flex items-center gap-2.5 pt-2.5 text-xs">
        <slot name="footer" />
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'

withDefaults(
  defineProps<{
    title: string
    /** Para onde o cartão leva (a ficha ou a edição). */
    to: RouteLocationRaw
    imageUrl?: string | null
    /** `portrait` (3:4, personagens e NPCs) ou `landscape` (4:3, mais baixo: bestiário). */
    aspect?: 'portrait' | 'landscape'
    /** Sem imagem: o fundo e a cor da inicial. */
    fallbackClass?: string
    initialClass?: string
    badge?: string
    /** Cores do selo (padrão: neutro). */
    badgeClass?: string
    badgeTitle?: string
    /** Borda e faixa coloridas (categoria do NPC). */
    accent?: { border: string; bar: string } | null
    editTo?: RouteLocationRaw
    deletable?: boolean
    /** Prefixo dos `data-testid` (`<testid>-portrait`, `-badge`, `-delete`). */
    testid?: string
  }>(),
  { imageUrl: null, aspect: 'portrait', testid: 'gallery-card' },
)

defineEmits<{ delete: [] }>()

const ASPECTS = { portrait: 'aspect-[3/4]', landscape: 'aspect-[4/3]' } as const

/** Botões redondos no canto da imagem, legíveis sobre qualquer foto. */
const ACTION =
  'flex size-8 items-center justify-center rounded-full border border-line bg-surface/85 text-fg-muted backdrop-blur-sm hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none'
</script>
