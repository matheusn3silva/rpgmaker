/**
 * NPCs do Mestre (regras puras, sem Vue). O NPC é uma ficha própria, só com a ficha de NPC do
 * RPG Maker (Secundário ou Importante): não é ficha de jogador e não vira uma. Espelha
 * `npcs/domain/npc-sheet.ts` e `npc-rules.ts` do backend, que normalizam de verdade ao salvar.
 */
import type { BadgeTone } from '@/components/ui/BaseBadge.vue'
import type { Npc, NpcImportance, NpcInput, NpcRelation, NpcSheet } from '@/types/npc.types'

export const NPC_IMPORTANCES: NpcImportance[] = ['SECUNDARIO', 'IMPORTANTE']
export const IMPORTANCE_INFO: Record<NpcImportance, { label: string; short: string; hint: string }> = {
  SECUNDARIO: { label: 'NPC Secundário', short: 'Secundário', hint: 'Aparece de vez em quando: informante, comerciante, testemunha.' },
  IMPORTANTE: {
    label: 'NPC Importante',
    short: 'Importante',
    hint: 'Move a história: aliado, rival, mentor ou vilão. Tem segredos, conexões e ganchos.',
  },
}

export const NPC_RELATIONS: NpcRelation[] = ['DESCONHECIDA', 'NEUTRO', 'ALIADO', 'DESCONFIADO', 'HOSTIL']
export const RELATION_INFO: Record<NpcRelation, { label: string; tone: BadgeTone }> = {
  DESCONHECIDA: { label: 'Desconhecida', tone: 'neutral' },
  NEUTRO: { label: 'Neutro', tone: 'info' },
  ALIADO: { label: 'Aliado', tone: 'success' },
  DESCONFIADO: { label: 'Desconfiado', tone: 'accent' },
  HOSTIL: { label: 'Hostil', tone: 'danger' },
}

/** Limites do backend (CreateNpcDto), repetidos aqui para o formulário. */
export const NPC_LIMITS = {
  name: 50,
  occupation: 100,
  personality: 100,
  minHp: 1,
  maxHp: 9999,
  movement: 999,
  dexterity: 999,
  perUser: 300,
  shortText: 300,
  longText: 3000,
  notes: 5000,
  secrets: 5,
  secret: 500,
  connections: 10,
  hooks: 10,
  linkName: 60,
  linkText: 300,
  attacks: 10,
  maxStat: 999,
} as const

export const DEFAULT_NPC_MAX_HP = 10
export const DEFAULT_NPC_DEXTERITY = 10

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

/** Formulário de um NPC novo. */
export function emptyNpcForm(): NpcInput {
  return {
    ...emptyNpc(),
    name: '',
    occupation: '',
    personality: '',
    maxHp: DEFAULT_NPC_MAX_HP,
    movement: null,
    dexterity: DEFAULT_NPC_DEXTERITY,
    worldId: null,
  }
}

/** Cópia do NPC salvo para o formulário (editar sem mexer no carregado). */
export function npcToForm(npc: Npc): NpcInput {
  const sheet = Object.fromEntries(Object.keys(emptyNpc()).map((k) => [k, structuredClone(npc[k as keyof NpcSheet])])) as unknown as NpcSheet
  return {
    ...emptyNpc(),
    ...sheet,
    name: npc.name,
    occupation: npc.occupation,
    personality: npc.personality,
    maxHp: npc.maxHp,
    movement: npc.movement,
    dexterity: npc.dexterity,
    worldId: npc.world?.id ?? null,
  }
}

/** Quantos segredos o tipo aceita (Secundário: 1, o "Segredo"). */
export const maxSecrets = (importance: NpcImportance) => (importance === 'IMPORTANTE' ? NPC_LIMITS.secrets : 1)

/**
 * A ficha que vai para o servidor: textos sem espaços nas pontas, sem linhas vazias e só o que o
 * tipo tem (Secundário não manda segredos extras, conexões, ganchos, papel, histórico nem arco).
 */
export function sheetPayload(npc: NpcSheet): NpcSheet {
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
    connections: important ? npc.connections.map((c) => ({ name: t(c.name), nature: t(c.nature) })).filter((c) => c.name) : [],
    hooks: important ? npc.hooks.map((h) => ({ character: t(h.character), hook: t(h.hook) })).filter((h) => h.character || h.hook) : [],
    arc: important ? t(npc.arc) : '',
    notes: t(npc.notes),
    defense,
    attacks: npc.attacks.map((a) => ({ name: t(a.name), damage: t(a.damage), effect: t(a.effect) })).filter((a) => a.name),
  }
}

/** O NPC inteiro que vai para o servidor (`POST /npcs`, `PATCH /npcs/:id`). */
export function npcPayload(form: NpcInput): NpcInput {
  return {
    ...sheetPayload(form),
    name: form.name.trim(),
    occupation: form.occupation.trim(),
    personality: form.personality.trim(),
    maxHp: Number(form.maxHp),
    movement: form.movement === null ? null : Number(form.movement),
    dexterity: Number(form.dexterity),
    worldId: form.worldId,
  }
}

export type NpcFormErrors = Partial<Record<'name' | 'maxHp' | 'movement' | 'dexterity' | 'defense' | 'notes', string>>

const isIntIn = (value: unknown, min: number, max: number) => Number.isInteger(value) && (value as number) >= min && (value as number) <= max

export function validateNpcForm(form: NpcInput): NpcFormErrors {
  const errors: NpcFormErrors = {}
  const name = form.name.trim()
  if (!name) errors.name = 'Dê um nome ao NPC.'
  else if (name.length > NPC_LIMITS.name) errors.name = `O nome pode ter até ${NPC_LIMITS.name} caracteres.`
  if (!isIntIn(Number(form.maxHp), NPC_LIMITS.minHp, NPC_LIMITS.maxHp)) errors.maxHp = `A Vida vai de ${NPC_LIMITS.minHp} a ${NPC_LIMITS.maxHp}.`
  if (form.movement !== null && !isIntIn(Number(form.movement), 0, NPC_LIMITS.movement)) {
    errors.movement = `O Movimento vai de 0 a ${NPC_LIMITS.movement} (ou deixe em branco).`
  }
  if (!isIntIn(Number(form.dexterity), 0, NPC_LIMITS.dexterity)) errors.dexterity = `A DES vai de 0 a ${NPC_LIMITS.dexterity}.`
  if (form.defense !== null && !isIntIn(form.defense, 0, NPC_LIMITS.maxStat)) {
    errors.defense = `A Defesa vai de 0 a ${NPC_LIMITS.maxStat} (ou deixe em branco).`
  }
  if (form.notes.length > NPC_LIMITS.notes) errors.notes = `As notas podem ter até ${NPC_LIMITS.notes} caracteres.`
  return errors
}

export type ImportanceFilter = NpcImportance | 'ALL'
export const IMPORTANCE_FILTERS: { value: ImportanceFilter; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  ...NPC_IMPORTANCES.map((i) => ({ value: i, label: `${IMPORTANCE_INFO[i].short}s` })),
]

export function filterByImportance<T extends Pick<NpcSheet, 'importance'>>(list: T[], importance: ImportanceFilter): T[] {
  return importance === 'ALL' ? list : list.filter((n) => n.importance === importance)
}

/** Quantos há de cada tipo (para os filtros mostrarem a contagem). */
export function countByImportance(list: Pick<NpcSheet, 'importance'>[]): Record<ImportanceFilter, number> {
  const important = list.filter((n) => n.importance === 'IMPORTANTE').length
  return { ALL: list.length, IMPORTANTE: important, SECUNDARIO: list.length - important }
}

const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** Busca por nome, ocupação, localização ou notas (sem diferenciar acentos e maiúsculas). */
export function searchNpcs<T extends Pick<Npc, 'name' | 'occupation' | 'location' | 'notes'>>(list: T[], query: string): T[] {
  const q = fold(query)
  if (!q) return list
  return list.filter((n) => [n.name, n.occupation, n.location, n.notes].some((text) => fold(text).includes(q)))
}

/** Linha de baixo do nome: ocupação e tipo ("Capitão da guarda · Importante"). */
export function npcSubtitle(npc: Pick<Npc, 'occupation' | 'importance'>): string {
  return [npc.occupation, IMPORTANCE_INFO[npc.importance].short].filter(Boolean).join(' · ')
}
