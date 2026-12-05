/**
 * NPCs (regras puras, sem Vue). Um NPC é um personagem com `kind = NPC` e a ficha de NPC
 * das fichas do sistema (Secundário ou Importante). Espelha `characters/domain/npc-sheet.ts`
 * do backend, que é quem normaliza de verdade ao salvar.
 */
import type { BadgeTone } from '@/components/ui/BaseBadge.vue'
import type { CharacterKind, NpcImportance, NpcRelation, NpcSheet } from '@/types/character.types'

export const CHARACTER_KINDS: CharacterKind[] = ['PERSONAGEM', 'NPC']

export const KIND_LABELS: Record<CharacterKind, { label: string; plural: string; hint: string }> = {
  PERSONAGEM: { label: 'Personagem', plural: 'Personagens', hint: 'Ficha de um jogador.' },
  NPC: { label: 'NPC', plural: 'NPCs', hint: 'Personagem do Mestre: aliados, rivais, informantes…' },
}

export type KindFilter = CharacterKind | 'ALL'
export const KIND_FILTERS: { value: KindFilter; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  ...CHARACTER_KINDS.map((k) => ({ value: k, label: KIND_LABELS[k].plural })),
]

export const NPC_IMPORTANCES: NpcImportance[] = ['SECUNDARIO', 'IMPORTANTE']
export const IMPORTANCE_INFO: Record<NpcImportance, { label: string; hint: string }> = {
  SECUNDARIO: { label: 'NPC Secundário', hint: 'Aparece de vez em quando: informante, comerciante, testemunha.' },
  IMPORTANTE: { label: 'NPC Importante', hint: 'Move a história: aliado, rival, mentor ou vilão. Tem segredos, conexões e ganchos.' },
}

export const NPC_RELATIONS: NpcRelation[] = ['DESCONHECIDA', 'NEUTRO', 'ALIADO', 'DESCONFIADO', 'HOSTIL']
export const RELATION_INFO: Record<NpcRelation, { label: string; tone: BadgeTone }> = {
  DESCONHECIDA: { label: 'Desconhecida', tone: 'neutral' },
  NEUTRO: { label: 'Neutro', tone: 'info' },
  ALIADO: { label: 'Aliado', tone: 'success' },
  DESCONFIADO: { label: 'Desconfiado', tone: 'accent' },
  HOSTIL: { label: 'Hostil', tone: 'danger' },
}

/** Limites do backend (NpcSheetDto), repetidos aqui para o formulário. */
export const NPC_LIMITS = {
  shortText: 300,
  longText: 3000,
  secrets: 5,
  secret: 500,
  connections: 10,
  hooks: 10,
  linkName: 60,
  linkText: 300,
  attacks: 10,
  maxStat: 999,
} as const

export function emptyNpc(importance: NpcImportance = 'SECUNDARIO'): NpcSheet {
  return {
    importance,
    location: '',
    appearance: '',
    motivation: '',
    secrets: [],
    relation: 'DESCONHECIDA',
    storyRole: '',
    background: '',
    connections: [],
    hooks: [],
    arc: '',
    notes: '',
    defense: null,
    attacks: [],
  }
}

/** Cópia completa (o formulário edita sem mexer no personagem carregado). Ficha ausente → vazia. */
export function npcToForm(npc: NpcSheet | null | undefined): NpcSheet {
  return npc ? { ...emptyNpc(), ...structuredClone(npc) } : emptyNpc()
}

/** Quantos segredos o tipo aceita (Secundário: 1, o "Segredo"). */
export const maxSecrets = (importance: NpcImportance) => (importance === 'IMPORTANTE' ? NPC_LIMITS.secrets : 1)

/**
 * O que vai para o servidor: textos sem espaços nas pontas, sem linhas vazias e só o que o
 * tipo tem (Secundário não manda segredos extras, conexões, ganchos, papel, histórico nem arco).
 */
export function npcPayload(npc: NpcSheet): NpcSheet {
  const important = npc.importance === 'IMPORTANTE'
  const t = (s: string) => s.trim()
  const defense = npc.defense === null || !Number.isFinite(npc.defense) ? null : Math.max(0, Math.round(npc.defense))
  return {
    importance: npc.importance,
    location: t(npc.location),
    appearance: t(npc.appearance),
    motivation: t(npc.motivation),
    secrets: npc.secrets.map(t).filter(Boolean).slice(0, maxSecrets(npc.importance)),
    relation: npc.relation,
    storyRole: important ? t(npc.storyRole) : '',
    background: important ? t(npc.background) : '',
    connections: important
      ? npc.connections.map((c) => ({ name: t(c.name), nature: t(c.nature) })).filter((c) => c.name)
      : [],
    hooks: important ? npc.hooks.map((h) => ({ character: t(h.character), hook: t(h.hook) })).filter((h) => h.character || h.hook) : [],
    arc: important ? t(npc.arc) : '',
    notes: t(npc.notes),
    defense,
    attacks: npc.attacks.map((a) => ({ name: t(a.name), damage: t(a.damage), effect: t(a.effect) })).filter((a) => a.name),
  }
}

/** Filtra uma lista pelo tipo (`ALL` = todos). */
export function filterByKind<T extends { kind?: CharacterKind }>(list: T[], kind: KindFilter): T[] {
  return kind === 'ALL' ? list : list.filter((c) => (c.kind ?? 'PERSONAGEM') === kind)
}

/** Quantos há de cada tipo (para os filtros mostrarem a contagem). */
export function countByKind(list: { kind?: CharacterKind }[]): Record<KindFilter, number> {
  const npcs = list.filter((c) => c.kind === 'NPC').length
  return { ALL: list.length, NPC: npcs, PERSONAGEM: list.length - npcs }
}

/**
 * Lê uma ficha de NPC de fonte desconhecida (arquivo importado): tipos errados viram
 * o padrão, listas aceitam só objetos e textos. Os limites são conferidos pelo servidor.
 */
export function npcFromUnknown(raw: unknown): NpcSheet {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  const str = (v: unknown) => (typeof v === 'string' ? v : '')
  const rows = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)) : [])
  const base = emptyNpc()
  return {
    importance: NPC_IMPORTANCES.includes(o.importance as NpcImportance) ? (o.importance as NpcImportance) : base.importance,
    location: str(o.location),
    appearance: str(o.appearance),
    motivation: str(o.motivation),
    secrets: (Array.isArray(o.secrets) ? o.secrets : []).map(str).filter(Boolean).slice(0, NPC_LIMITS.secrets),
    relation: NPC_RELATIONS.includes(o.relation as NpcRelation) ? (o.relation as NpcRelation) : base.relation,
    storyRole: str(o.storyRole),
    background: str(o.background),
    connections: rows(o.connections).map((c) => ({ name: str(c.name), nature: str(c.nature) })).slice(0, NPC_LIMITS.connections),
    hooks: rows(o.hooks).map((h) => ({ character: str(h.character), hook: str(h.hook) })).slice(0, NPC_LIMITS.hooks),
    arc: str(o.arc),
    notes: str(o.notes),
    defense: typeof o.defense === 'number' && Number.isFinite(o.defense) ? Math.max(0, Math.round(o.defense)) : null,
    attacks: rows(o.attacks).map((a) => ({ name: str(a.name), damage: str(a.damage), effect: str(a.effect) })).slice(0, NPC_LIMITS.attacks),
  }
}
