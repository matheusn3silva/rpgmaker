/**
 * Menus do app (pedido do autor em 2026-12-14: "coloque um estilo único para cada aba").
 * Cada menu tem um ícone e uma cor própria, usados no título da página (`PageTitle`), no
 * menu lateral (`AppLayout`) e nos detalhes dos cartões. As cores ficam em `assets/main.css`
 * (`--c-sec-*`, uma por tema); aqui fica só o nome de cada uma, para a tela e para os testes.
 */
import type { IconName } from '@/components/ui/AppIcon.vue'

export const SECTION_KEYS = [
  'characters',
  'tables',
  'worlds',
  'systems',
  'classes',
  'npcs',
  'bestiary',
  'tutorial',
  'settings',
] as const

export type SectionKey = (typeof SECTION_KEYS)[number]

export interface SectionInfo {
  label: string
  icon: IconName
  /** Caminho do menu: a seção vale para ele e para tudo abaixo dele (`/npcs/12` = NPCs). */
  path: string
  /** Nome da cor (a cor de verdade muda com o tema). Tutorial e Configurações ficam neutros. */
  color: string
}

export const SECTIONS: Record<SectionKey, SectionInfo> = {
  characters: { label: 'Personagens', icon: 'users', path: '/characters', color: 'azul' },
  tables: { label: 'Mesas', icon: 'board', path: '/tables', color: 'verde' },
  worlds: { label: 'Mundos', icon: 'globe', path: '/worlds', color: 'turquesa' },
  systems: { label: 'Sistemas', icon: 'library', path: '/systems', color: 'roxo' },
  classes: { label: 'Classes', icon: 'swords', path: '/classes', color: 'dourado' },
  npcs: { label: 'NPCs', icon: 'mask', path: '/npcs', color: 'laranja' },
  bestiary: { label: 'Bestiário', icon: 'skull', path: '/bestiary', color: 'vermelho' },
  tutorial: { label: 'Tutorial', icon: 'book', path: '/tutorial', color: 'neutra' },
  settings: { label: 'Configurações', icon: 'settings', path: '/settings', color: 'neutra' },
}

/** Os menus na ordem do menu lateral. */
export const NAV_SECTIONS: readonly SectionKey[] = SECTION_KEYS

/**
 * A seção de uma página pelo caminho: o menu cujo caminho é o começo dele, inteiro
 * (`/tables/3` é Mesas; `/tablesx` não é nada). Fora dos menus (login, convite), `null`.
 */
export function sectionForPath(path: string): SectionKey | null {
  for (const key of SECTION_KEYS) {
    const base = SECTIONS[key].path
    if (path === base || path.startsWith(`${base}/`) || path.startsWith(`${base}?`)) return key
  }
  return null
}
