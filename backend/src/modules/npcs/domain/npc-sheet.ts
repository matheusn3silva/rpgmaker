/**
 * Ficha de NPC (regras puras), a partir das fichas de NPC do RPG Maker:
 *  - NPC Secundário: Localização, Aparência, Motivação, um Segredo, Relação com os Jogadores,
 *    Notas do Mestre e Combate opcional (Defesa e Ataques).
 *  - NPC Importante: tudo do Secundário + vários Segredos, Papel na história, Histórico relevante,
 *    Conexões (NPC/Facção — natureza), Ganchos com os Jogadores e Arco/Evolução prevista.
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
} as const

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

export interface NpcAttack {
  name: string
  damage: string
  effect: string
}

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
  /** Combate opcional. */
  defense: number | null
  attacks: NpcAttack[]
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
    defense: null,
    attacks: [],
  }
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
  const defense = typeof src.defense === 'number' && Number.isFinite(src.defense)
    ? Math.min(Math.max(Math.round(src.defense), 0), L.maxStat)
    : null

  return {
    ...base,
    location: cut(src.location, L.shortText),
    appearance: cut(src.appearance, L.longText),
    motivation: cut(src.motivation, L.longText),
    secrets: secrets.slice(0, important ? L.secrets : 1),
    relation: oneOf(NPC_RELATIONS, src.relation, 'DESCONHECIDA'),
    notes: cut(src.notes, L.notes),
    defense,
    attacks: (src.attacks ?? [])
      .map((a) => ({ name: cut(a?.name, L.attackName), damage: cut(a?.damage, L.attackDamage), effect: cut(a?.effect, L.attackEffect) }))
      .filter((a) => a.name)
      .slice(0, L.attacks),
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
