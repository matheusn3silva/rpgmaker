import {
  normalizeAttacks,
  normalizePulseAbilities,
  statOf,
  type CombatAttack,
  type PulseAbility,
} from '../../creatures/domain/combat-sheet'

/**
 * Ficha de NPC (regras puras), igual às fichas de NPC do RPG Maker (PDFs de 2026-12-24):
 *  - NPC Secundário: Localização, Aparência, Motivação, um Segredo, Relação com os Jogadores,
 *    Notas do Mestre e Combate opcional (Defesa Física e Sobrenatural, Valor de Acerto e Ataques).
 *  - NPC Importante: tudo do Secundário + vários Segredos, Papel na história, Histórico relevante,
 *    Conexões (NPC/Facção — natureza), Ganchos com os Jogadores, Arco/Evolução prevista e, no
 *    Combate, Pulso (2–3 usos), Pulso de Brasa (1–2, opcional) e as Habilidades de Pulso.
 *
 * Nome, Imagem, Ocupação, Personalidade, Vida, Movimento e DES são colunas do próprio NPC
 * (`npc-rules.ts`); esta parte fica no JSON `Npc.sheet`. Ao virar Secundário, o que é só do
 * Importante sai.
 */

export const NPC_IMPORTANCES = ['SECUNDARIO', 'IMPORTANTE'] as const
export type NpcImportance = (typeof NPC_IMPORTANCES)[number]

export const NPC_RELATIONS = ['DESCONHECIDA', 'NEUTRO', 'ALIADO', 'DESCONFIADO', 'HOSTIL'] as const
export type NpcRelation = (typeof NPC_RELATIONS)[number]

export const NPC_LIMITS = {
  shortText: 300,
  longText: 3000,
  /** Notas do Mestre (cabem a história dos NPCs antigos). */
  notes: 5000,
  secrets: 5,
  secret: 500,
  connections: 10,
  hooks: 10,
  linkName: 60,
  linkText: 300,
  attacks: 10,
  attackName: 60,
  attackDamage: 60,
  attackEffect: 300,
  maxStat: 999,
  /** Habilidades de Pulso do NPC Importante. */
  abilities: 3,
  abilityName: 60,
  abilityEffect: 500,
  abilityCost: 3,
} as const

/** NPC Importante: Pulso por combate (0 = não tem) e Pulso de Brasa (opcional). */
export const NPC_PULSES = [0, 2, 3] as const
export const NPC_EMBER_PULSES_MAX = 2

export interface NpcConnection {
  /** NPC ou facção. */
  name: string
  /** Natureza da relação. */
  nature: string
}

export interface NpcHook {
  /** Personagem do jogador. */
  character: string
  hook: string
}

export type NpcAttack = CombatAttack
export type NpcAbility = PulseAbility

export interface NpcSheet {
  importance: NpcImportance
  location: string
  appearance: string
  motivation: string
  /** Secundário: no máximo 1 (o "Segredo"). Importante: até 5. */
  secrets: string[]
  relation: NpcRelation
  storyRole: string
  background: string
  connections: NpcConnection[]
  hooks: NpcHook[]
  arc: string
  notes: string
  /** Combate opcional: Defesa Física e Sobrenatural, Valor de Acerto e ataques. */
  physicalDefense: number | null
  supernaturalDefense: number | null
  hitValue: number | null
  attacks: NpcAttack[]
  /** Só no Importante: Pulso (0, 2 ou 3), Pulso de Brasa (0–2) e as Habilidades de Pulso. */
  pulses: number
  emberPulses: number
  abilities: NpcAbility[]
}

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

/** Pulsos do NPC Importante: 0 (não tem), 2 ou 3. */
function npcPulses(value: unknown): number {
  const n = Math.round(Number(value)) || 0
  return n <= 0 ? 0 : Math.min(Math.max(n, 2), 3)
}

const L = NPC_LIMITS
const cut = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
const oneOf = <T extends string>(list: readonly T[], value: unknown, fallback: T): T =>
  list.includes(value as T) ? (value as T) : fallback

/**
 * Deixa a ficha de NPC no formato certo para salvar: corta textos, tira linhas vazias,
 * respeita os limites e descarta o que o tipo não tem.
 */
export function normalizeNpcSheet(npc: Partial<NpcSheet> | null | undefined): NpcSheet {
  const src = npc ?? {}
  const importance = oneOf(NPC_IMPORTANCES, src.importance, 'SECUNDARIO')
  const important = importance === 'IMPORTANTE'
  const base = emptyNpc(importance)

  const secrets = (src.secrets ?? []).map((s) => cut(s, L.secret)).filter(Boolean)
  // Antes dos PDFs de 2026-12-24 havia uma Defesa só: o valor vale para as duas (decisão do autor)
  const legacy = (src as { defense?: unknown }).defense
  const pulses = important ? npcPulses(src.pulses) : 0
  const emberPulses = pulses > 0 ? Math.min(Math.max(Math.round(Number(src.emberPulses)) || 0, 0), NPC_EMBER_PULSES_MAX) : 0

  return {
    ...base,
    location: cut(src.location, L.shortText),
    appearance: cut(src.appearance, L.longText),
    motivation: cut(src.motivation, L.longText),
    secrets: secrets.slice(0, important ? L.secrets : 1),
    relation: oneOf(NPC_RELATIONS, src.relation, 'DESCONHECIDA'),
    notes: cut(src.notes, L.notes),
    physicalDefense: statOf(src.physicalDefense !== undefined ? src.physicalDefense : legacy),
    supernaturalDefense: statOf(src.supernaturalDefense !== undefined ? src.supernaturalDefense : legacy),
    hitValue: statOf(src.hitValue),
    attacks: normalizeAttacks(src.attacks),
    pulses,
    emberPulses,
    abilities: normalizePulseAbilities(src.abilities, { max: L.abilities, pulses, emberPulses, costs: true }),
    ...(important && {
      storyRole: cut(src.storyRole, L.longText),
      background: cut(src.background, L.longText),
      arc: cut(src.arc, L.longText),
      connections: (src.connections ?? [])
        .map((c) => ({ name: cut(c?.name, L.linkName), nature: cut(c?.nature, L.linkText) }))
        .filter((c) => c.name)
        .slice(0, L.connections),
      hooks: (src.hooks ?? [])
        .map((h) => ({ character: cut(h?.character, L.linkName), hook: cut(h?.hook, L.linkText) }))
        .filter((h) => h.character || h.hook)
        .slice(0, L.hooks),
    }),
  }
}

/** Lê o JSON salvo no banco (pode estar vazio ou num formato antigo). */
export function npcSheetOf(raw: unknown): NpcSheet {
  return normalizeNpcSheet(raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Partial<NpcSheet>) : null)
}

/** Só os campos da ficha que vieram num pedido (os outros ficam como estão). */
export function pickSheetFields(input: Partial<Record<keyof NpcSheet, unknown>>): Partial<NpcSheet> {
  const keys = Object.keys(emptyNpc()) as (keyof NpcSheet)[]
  return Object.fromEntries(keys.filter((k) => input[k] !== undefined).map((k) => [k, input[k]])) as Partial<NpcSheet>
}
