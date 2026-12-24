/**
 * NPCs do Mestre (regras puras, sem Vue). O NPC é uma ficha própria: não é ficha de jogador e não
 * vira uma. Cada NPC é de um sistema: no RPG Maker, a ficha de NPC do PDF (Secundário ou
 * Importante); nos outros, a ficha de NPC que o dono do sistema montou (`npcFields`), com as
 * notas e os ataques. Espelha `npcs/domain/npc-sheet.ts`, `npc-system-sheet.ts` e `npc-rules.ts`
 * do backend, que normalizam de verdade ao salvar.
 */
import type { BadgeTone } from '@/components/ui/BaseBadge.vue'
import { cleanAttacks, cleanPulseAbilities, type PulseRules } from '@/domain/combat-sheet'
import { sheetValuesPayload } from '@/domain/system-sheet'
import type { Npc, NpcCategory, NpcImportance, NpcInput, NpcPayload, NpcRelation, NpcSheet, NpcSystem } from '@/types/npc.types'
import type { BasePart, SavedSheetField } from '@/types/system.types'

export const NPC_IMPORTANCES: NpcImportance[] = ['SECUNDARIO', 'IMPORTANTE']
export const IMPORTANCE_INFO: Record<NpcImportance, { label: string; short: string; hint: string }> = {
  SECUNDARIO: { label: 'NPC Secundário', short: 'Secundário', hint: 'Aparece de vez em quando: informante, comerciante, testemunha.' },
  IMPORTANTE: {
    label: 'NPC Importante',
    short: 'Importante',
    hint: 'Use para NPCs que participam ativamente da trama ao longo da campanha, não apenas em uma cena isolada.',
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

/**
 * Categoria do NPC (papel na história; pedido do autor em 2026-12-14): Vilão vermelho, Aliado azul
 * e Neutro âmbar. Pinta o selo, a borda e a faixa do cartão na lista de NPCs. Só o Mestre vê.
 */
export const NPC_CATEGORIES: NpcCategory[] = ['VILAO', 'ALIADO', 'NEUTRO']
export const DEFAULT_NPC_CATEGORY: NpcCategory = 'NEUTRO'
export const CATEGORY_INFO: Record<
  NpcCategory,
  { label: string; hint: string; text: string; badge: string; border: string; bar: string; tint: string; selected: string; dot: string }
> = {
  VILAO: {
    label: 'Vilão',
    hint: 'Contra o grupo: antagonista, traidor, ameaça.',
    text: 'text-npc-villain',
    badge: 'border-npc-villain/60 text-npc-villain',
    border: 'border-npc-villain/45 hover:border-npc-villain',
    bar: 'bg-npc-villain',
    tint: 'bg-npc-villain/12',
    selected: 'border-npc-villain bg-npc-villain/10',
    dot: 'bg-npc-villain',
  },
  ALIADO: {
    label: 'Aliado',
    hint: 'Do lado do grupo: mentor, amigo, contato.',
    text: 'text-npc-ally',
    badge: 'border-npc-ally/60 text-npc-ally',
    border: 'border-npc-ally/45 hover:border-npc-ally',
    bar: 'bg-npc-ally',
    tint: 'bg-npc-ally/12',
    selected: 'border-npc-ally bg-npc-ally/10',
    dot: 'bg-npc-ally',
  },
  NEUTRO: {
    label: 'Neutro',
    hint: 'Nem um nem outro: comerciante, testemunha, figurante.',
    text: 'text-npc-neutral',
    badge: 'border-npc-neutral/60 text-npc-neutral',
    border: 'border-npc-neutral/45 hover:border-npc-neutral',
    bar: 'bg-npc-neutral',
    tint: 'bg-npc-neutral/12',
    selected: 'border-npc-neutral bg-npc-neutral/10',
    dot: 'bg-npc-neutral',
  },
}

/** Categoria de um NPC (o que vier fora da lista vira o padrão, Neutro). */
export function npcCategory(npc: { category?: string | null }): NpcCategory {
  return NPC_CATEGORIES.includes(npc.category as NpcCategory) ? (npc.category as NpcCategory) : DEFAULT_NPC_CATEGORY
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
  abilities: 3,
} as const

/** Pulso do NPC Importante (combate opcional): não tem, 2 ou 3 usos; Pulso de Brasa de 0 a 2. */
export const NPC_PULSES = [0, 2, 3] as const
export const NPC_EMBER_PULSES_MAX = 2

/** As Habilidades de Pulso que a ficha aceita (só o Importante com Pulso). */
export function npcPulseRules(npc: Pick<NpcSheet, 'importance' | 'pulses' | 'emberPulses'>): PulseRules {
  const pulses = npc.importance === 'IMPORTANTE' && (NPC_PULSES as readonly number[]).includes(npc.pulses) ? npc.pulses : 0
  const emberPulses = pulses > 0 ? Math.min(Math.max(Math.round(npc.emberPulses) || 0, 0), NPC_EMBER_PULSES_MAX) : 0
  return { max: pulses > 0 ? NPC_LIMITS.abilities : 0, pulses, emberPulses, costs: true }
}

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
    physicalDefense: null,
    supernaturalDefense: null,
    hitValue: null,
    attacks: [],
    pulses: 0,
    emberPulses: 0,
    abilities: [],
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
    category: DEFAULT_NPC_CATEGORY,
    worldId: null,
    systemId: null,
    systemSheet: {},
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
    category: npcCategory(npc),
    worldId: npc.world?.id ?? null,
    systemId: npc.system?.id ?? null,
    systemSheet: structuredClone(npc.systemSheet ?? {}),
  }
}

/** Quantos segredos o tipo aceita (Secundário: 1, o "Segredo"). */
export const maxSecrets = (importance: NpcImportance) => (importance === 'IMPORTANTE' ? NPC_LIMITS.secrets : 1)

/**
 * A ficha que vai para o servidor: textos sem espaços nas pontas, sem linhas vazias e só o que o
 * tipo tem (Secundário não manda segredos extras, conexões, ganchos, papel, histórico, arco nem
 * Pulso).
 */
export function sheetPayload(npc: NpcSheet): NpcSheet {
  const important = npc.importance === 'IMPORTANTE'
  const t = (s: string) => s.trim()
  const stat = (n: number | null) => (n === null || !Number.isFinite(n) ? null : Math.max(0, Math.round(n)))
  const pulseRules = npcPulseRules(npc)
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
    physicalDefense: stat(npc.physicalDefense),
    supernaturalDefense: stat(npc.supernaturalDefense),
    hitValue: stat(npc.hitValue),
    attacks: cleanAttacks(npc.attacks),
    pulses: pulseRules.pulses,
    emberPulses: pulseRules.emberPulses,
    abilities: cleanPulseAbilities(npc.abilities, pulseRules),
  }
}

/**
 * O NPC inteiro que vai para o servidor (`POST /npcs`, `PATCH /npcs/:id`). `fields`: a ficha de NPC
 * do sistema escolhido (fora do RPG Maker), para mandar só os valores dela.
 */
export function npcPayload(form: NpcInput, fields?: SavedSheetField[]): NpcPayload {
  return {
    ...(form.systemId !== null && { systemId: form.systemId }),
    ...(fields && { systemSheet: sheetValuesPayload(fields, form.systemSheet) }),
    ...sheetPayload(form),
    name: form.name.trim(),
    occupation: form.occupation.trim(),
    personality: form.personality.trim(),
    maxHp: Number(form.maxHp),
    movement: form.movement === null ? null : Number(form.movement),
    dexterity: Number(form.dexterity),
    category: form.category,
    worldId: form.worldId,
  }
}

// ── Sistema do NPC ──────────────────────────────────────────

/** O RPG Maker (ou sistema ainda não escolhido) usa a ficha de NPC do PDF; os outros, a do sistema. */
export function usesPdfSheet(system: Pick<NpcSystem, 'official'> | null | undefined): boolean {
  return !system || system.official
}

/** O que o NPC precisa saber do sistema para o campo de iniciativa. */
export interface NpcInitiativeSystem {
  official: boolean
  sheetFields: SavedSheetField[]
  npcFields?: SavedSheetField[]
  baseParts: BasePart[]
  initiativeField?: string | null
}

/**
 * Campo de iniciativa do NPC: a DES (RPG Maker, ou sistema com os Atributos sem um atributo
 * próprio de iniciativa) ou o Atributo escolhido pelo sistema. `null` = o campo some: o sistema
 * rola 1d20 para todos, ou a ficha de NPC já tem o Atributo da iniciativa (vale o de lá).
 */
export function npcInitiativeInput(system: NpcInitiativeSystem | null): { label: string; hint: string } | null {
  if (!system || system.official) return { label: 'DES', hint: 'Teste de iniciativa' }
  const attribute = system.initiativeField ? system.sheetFields.find((f) => f.id === system.initiativeField && f.type === 'ATRIBUTO') : undefined
  if (!attribute) return system.baseParts.includes('ATRIBUTOS') ? { label: 'DES', hint: 'Teste de iniciativa' } : null
  const inNpcSheet = (system.npcFields ?? []).some((f) => f.id === attribute.id && f.type === 'ATRIBUTO')
  return inNpcSheet ? null : { label: attribute.label, hint: 'Teste de iniciativa' }
}

export type NpcFormErrors = Partial<
  Record<'name' | 'maxHp' | 'movement' | 'dexterity' | 'physicalDefense' | 'supernaturalDefense' | 'hitValue' | 'notes', string>
>

const isIntIn = (value: unknown, min: number, max: number) => Number.isInteger(value) && (value as number) >= min && (value as number) <= max

export function validateNpcForm(form: NpcInput): NpcFormErrors {
  const errors: NpcFormErrors = {}
  const name = form.name.trim()
  if (!name) errors.name = 'Dê um nome ao NPC.'
  else if (name.length > NPC_LIMITS.name) errors.name = `O nome pode ter até ${NPC_LIMITS.name} caracteres.`
  if (!isIntIn(Number(form.maxHp), NPC_LIMITS.minHp, NPC_LIMITS.maxHp)) errors.maxHp = `A Vitalidade vai de ${NPC_LIMITS.minHp} a ${NPC_LIMITS.maxHp}.`
  if (form.movement !== null && !isIntIn(Number(form.movement), 0, NPC_LIMITS.movement)) {
    errors.movement = `O Movimento vai de 0 a ${NPC_LIMITS.movement} (ou deixe em branco).`
  }
  if (!isIntIn(Number(form.dexterity), 0, NPC_LIMITS.dexterity)) errors.dexterity = `A DES vai de 0 a ${NPC_LIMITS.dexterity}.`
  const stats = { physicalDefense: 'A Defesa Física', supernaturalDefense: 'A Defesa Sobrenatural', hitValue: 'O Valor de Acerto' } as const
  for (const key of Object.keys(stats) as (keyof typeof stats)[]) {
    const value = form[key]
    if (value !== null && !isIntIn(value, 0, NPC_LIMITS.maxStat)) errors[key] = `${stats[key]} vai de 0 a ${NPC_LIMITS.maxStat} (ou deixe em branco).`
  }
  if (form.notes.length > NPC_LIMITS.notes) errors.notes = `As notas podem ter até ${NPC_LIMITS.notes} caracteres.`
  return errors
}

export type ImportanceFilter = NpcImportance | 'ALL'
export const IMPORTANCE_FILTERS: { value: ImportanceFilter; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  ...NPC_IMPORTANCES.map((i) => ({ value: i, label: `${IMPORTANCE_INFO[i].short}s` })),
]

/** O tipo (Secundário ou Importante) é da ficha de NPC do RPG Maker: os NPCs dos outros sistemas só aparecem em "Todos". */
export function filterByImportance<T extends Pick<NpcSheet, 'importance'> & { system?: NpcSystem }>(list: T[], importance: ImportanceFilter): T[] {
  return importance === 'ALL' ? list : list.filter((n) => usesPdfSheet(n.system) && n.importance === importance)
}

/** Quantos há de cada tipo (para os filtros mostrarem a contagem). */
export function countByImportance(list: (Pick<NpcSheet, 'importance'> & { system?: NpcSystem })[]): Record<ImportanceFilter, number> {
  const pdf = list.filter((n) => usesPdfSheet(n.system))
  const important = pdf.filter((n) => n.importance === 'IMPORTANTE').length
  return { ALL: list.length, IMPORTANTE: important, SECUNDARIO: pdf.length - important }
}

const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** Busca por nome, ocupação, localização ou notas (sem diferenciar acentos e maiúsculas). */
export function searchNpcs<T extends Pick<Npc, 'name' | 'occupation' | 'location' | 'notes'> & { category?: NpcCategory }>(list: T[], query: string): T[] {
  const q = fold(query)
  if (!q) return list
  // A categoria também conta: "vilão" acha os vilões
  return list.filter((n) => [n.name, n.occupation, n.location, n.notes, CATEGORY_INFO[npcCategory(n)].label].some((text) => fold(text).includes(q)))
}

/**
 * Filtro de sistema da lista de NPCs: "Todos os sistemas" (0) e os sistemas que os NPCs usam
 * (o RPG Maker primeiro). Com um sistema só, não há o que filtrar: a lista volta vazia.
 */
export function npcSystemFilterOptions(list: { system?: NpcSystem }[]): { value: number; label: string }[] {
  const systems = new Map<number, NpcSystem>()
  for (const n of list) if (n.system) systems.set(n.system.id, n.system)
  if (systems.size < 2) return []
  const sorted = [...systems.values()].sort((a, b) => Number(b.official) - Number(a.official) || a.name.localeCompare(b.name, 'pt-BR'))
  return [{ value: 0, label: 'Todos os sistemas' }, ...sorted.map((s) => ({ value: s.id, label: s.name }))]
}

/** NPC do sistema escolhido no filtro (0 = todos). */
export function matchesNpcSystem(npc: { system?: NpcSystem }, systemId: number): boolean {
  return !systemId || npc.system?.id === systemId
}

/** Linha de baixo do nome: ocupação e tipo ("Capitão da guarda · Importante"); fora do RPG Maker, o sistema. */
export function npcSubtitle(npc: Pick<Npc, 'occupation' | 'importance'> & { system?: NpcSystem }): string {
  const kind = usesPdfSheet(npc.system) ? IMPORTANCE_INFO[npc.importance].short : npc.system!.name
  return [npc.occupation, kind].filter(Boolean).join(' · ')
}
