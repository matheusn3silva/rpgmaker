/**
 * Bestiário: criaturas que o Mestre salva para usar de novo (regras puras).
 * As fichas seguem as do sistema RPG Maker (Monstro comum, Mini-chefe, Chefão).
 * Os limites e a normalização espelham `backend/src/modules/creatures/domain/`.
 */
import type { AbilityKind, Creature, CreatureAbility, CreatureInput, CreatureKind, CreatureSheet } from '@/types/creature.types'
import { looksLikeFormula } from './dice'

export const CREATURE_LIMITS = { name: 50, notes: 5000, minHp: 1, maxHp: 9999, dexterity: 999, perUser: 200 } as const

/** DES de uma criatura nova (a mesma de um personagem novo). */
export const DEFAULT_CREATURE_DEXTERITY = 10

export const SHEET_LIMITS = {
  description: 1000,
  storyRole: 500,
  maxStat: 999,
  attacks: 10,
  attackName: 60,
  attackDamage: 60,
  attackEffect: 300,
  abilityName: 60,
  abilityEffect: 500,
  abilityCost: 99,
  effects: 30,
  effectText: 200,
} as const

export const CREATURE_KINDS: CreatureKind[] = ['MONSTRO', 'MINI_CHEFE', 'CHEFE']

/** Cores do tipo no cartão do bestiário: o selo e, sem imagem, o fundo e a caveira (Monstro neutro, Mini-chefe azul, Chefão vermelho). */
export const KIND_STYLE: Record<CreatureKind, { badge: string; tint: string; icon: string }> = {
  MONSTRO: { badge: 'border-line text-fg', tint: 'bg-raised', icon: 'text-fg-faint' },
  MINI_CHEFE: { badge: 'border-info/60 text-info', tint: 'bg-info/10', icon: 'text-info' },
  CHEFE: { badge: 'border-danger/60 text-danger', tint: 'bg-danger/10', icon: 'text-danger' },
}

/** Nome e descrição de cada tipo (as frases vêm das fichas do sistema). */
export const KIND_INFO: Record<CreatureKind, { label: string; short: string; hint: string }> = {
  MONSTRO: { label: 'Monstro comum', short: 'Monstro', hint: 'Sem energia, sem habilidades ativas. Os ataques já carregam os efeitos.' },
  MINI_CHEFE: { label: 'Mini-chefe', short: 'Mini-chefe', hint: 'Possui 1 habilidade com 1 Pulso por combate.' },
  CHEFE: {
    label: 'Chefão / NPC inteligente',
    short: 'Chefão',
    hint: 'Possui 2 a 3 habilidades com 2 a 3 Pulsos por combate. Pode ter Pulso de Brasa, Centelha e Brasa se for um inimigo com alto poder narrativo.',
  },
}

/** O que cada tipo tem: faixa de Pulsos e quantas habilidades de cada tipo. */
export const KIND_RULES: Record<
  CreatureKind,
  { pulses: [number, number]; emberPulses: [number, number]; abilities: Partial<Record<AbilityKind, number>>; storyRole: boolean; energy: boolean }
> = {
  MONSTRO: { pulses: [0, 0], emberPulses: [0, 0], abilities: {}, storyRole: false, energy: false },
  MINI_CHEFE: { pulses: [1, 1], emberPulses: [0, 0], abilities: { PULSO: 1 }, storyRole: false, energy: false },
  CHEFE: { pulses: [2, 3], emberPulses: [0, 2], abilities: { PULSO: 3, PULSO_BRASA: 2, CENTELHA: 5 }, storyRole: true, energy: true },
}

export const ABILITY_INFO: Record<AbilityKind, { title: string; one: string; uses: 'pulses' | 'emberPulses' | null }> = {
  PULSO: { title: 'Habilidades de Pulso', one: 'Pulso', uses: 'pulses' },
  PULSO_BRASA: { title: 'Habilidades de Pulso de Brasa', one: 'Pulso de Brasa', uses: 'emberPulses' },
  CENTELHA: { title: 'Habilidades com Centelha', one: 'Centelha', uses: null },
}

/** Referência completa de efeitos especiais do sistema (o "X" o Mestre preenche). */
export const SPECIAL_EFFECTS: { group: string; effects: { name: string; text: string }[] }[] = [
  {
    group: 'Físicos',
    effects: [
      { name: 'Atordoamento', text: 'Perde a próxima ação' },
      { name: 'Sangramento', text: 'X dano por turno, removido com Primeiros Socorros' },
      { name: 'Paralisia', text: 'Não pode se mover nem agir por X turnos' },
      { name: 'Exaustão', text: 'Reduz Centelha máxima por X turnos' },
      { name: 'Cegueira', text: 'Desvantagem em todos os ataques por X turnos' },
      { name: 'Fratura', text: 'Reduz movimento e FOR por X turnos' },
      { name: 'Desarme', text: 'Perde a arma, precisa de ação para recuperar' },
    ],
  },
  {
    group: 'Mágicos / Sombrios',
    effects: [
      { name: 'Maldição', text: 'Desvantagem em X perícia, dura X turnos' },
      { name: 'Hollowing', text: 'Aumenta corrupção do alvo em X' },
      { name: 'Dreno de Alma', text: 'Rouba X de Alma do alvo' },
      { name: 'Dreno de Brasa', text: 'Rouba X de Brasa do alvo' },
      { name: 'Selamento', text: 'Impede uso de habilidades por X turnos' },
      { name: 'Ilusão', text: 'Alvo ataca aliado ou a si mesmo no próximo turno' },
      { name: 'Medo', text: 'Alvo foge ou sofre desvantagem por X turnos, resistido por Psicologia' },
    ],
  },
  {
    group: 'Elementais',
    effects: [
      { name: 'Fogo', text: 'X dano por turno, pode se espalhar' },
      { name: 'Corrosão', text: 'Reduz defesa em X por turno' },
      { name: 'Congelamento', text: 'Reduz movimento, pode imobilizar' },
      { name: 'Raio', text: 'Dano imediato + atordoamento, pode se encadear em alvos próximos' },
      { name: 'Trevas', text: 'Reduz visibilidade, desvantagem em percepção visual' },
      { name: 'Veneno', text: 'X dano por turno, dura X turnos' },
    ],
  },
  {
    group: 'De Terreno',
    effects: [
      { name: 'Chão Corrosivo', text: 'X dano a quem passar pela área' },
      { name: 'Campo de Trevas', text: 'Reduz visibilidade na área, Lumen têm desvantagem' },
      { name: 'Aura de Medo', text: 'Jogadores próximos fazem teste de Psicologia ou recuam' },
      { name: 'Aura de Hollowing', text: 'Proximidade aumenta corrupção passivamente' },
    ],
  },
]

export type CreatureFormErrors = Partial<Record<'name' | 'maxHp' | 'dexterity' | 'notes' | 'defense' | 'movement' | 'spark' | 'embers', string>>

const clamp = (value: number, [min, max]: [number, number]) => Math.min(Math.max(value, min), max)

/**
 * Deixa a ficha coerente com o tipo (igual ao servidor): Pulsos na faixa do tipo, só as
 * habilidades que o tipo tem, Papel na história e Centelha/Brasa só no Chefão.
 * `keepBlank`: no formulário, mantém as linhas ainda sem nome.
 */
export function normalizeSheet<T extends CreatureSheet>(sheet: T, keepBlank = false): T {
  const rules = KIND_RULES[sheet.kind]
  const used: Partial<Record<AbilityKind, number>> = {}
  const named = <X extends { name: string }>(list: X[]) => (keepBlank ? list : list.filter((x) => x.name.trim()))
  return {
    ...sheet,
    storyRole: rules.storyRole ? sheet.storyRole : '',
    pulses: clamp(sheet.pulses, rules.pulses),
    emberPulses: clamp(sheet.emberPulses, rules.emberPulses),
    spark: rules.energy ? sheet.spark : null,
    embers: rules.energy ? sheet.embers : null,
    attacks: named(sheet.attacks),
    abilities: named(sheet.abilities).filter((a) => {
      used[a.kind] = (used[a.kind] ?? 0) + 1
      // Sem usos de Pulso de Brasa, as habilidades de Pulso de Brasa saem
      const limit = a.kind === 'PULSO_BRASA' && sheet.emberPulses === 0 ? 0 : (rules.abilities[a.kind] ?? 0)
      return used[a.kind]! <= limit
    }),
    effects: named(sheet.effects),
  }
}

export function emptyCreatureForm(kind: CreatureKind = 'MONSTRO'): CreatureInput {
  return normalizeSheet({
    name: '',
    maxHp: 10,
    dexterity: DEFAULT_CREATURE_DEXTERITY,
    notes: '',
    kind,
    description: '',
    storyRole: '',
    defense: null,
    movement: null,
    pulses: KIND_RULES[kind].pulses[0],
    emberPulses: 0,
    spark: null,
    embers: null,
    attacks: [],
    abilities: [],
    effects: [],
  })
}

/** Cópia funda (o formulário edita as listas sem mexer na criatura carregada). */
export function creatureToForm(creature: Creature): CreatureInput {
  const { id: _id, imageUrl: _img, onBoard: _on, world, ...input } = creature
  return structuredClone({ ...input, worldId: world?.id ?? null, attacks: input.attacks ?? [], abilities: input.abilities ?? [], effects: input.effects ?? [] })
}

/** Troca o tipo: o que o novo tipo não tem sai, e os Pulsos vão para a faixa dele. */
export function changeKind(form: CreatureInput, kind: CreatureKind): CreatureInput {
  const pulses = form.kind === kind ? form.pulses : KIND_RULES[kind].pulses[0]
  return normalizeSheet({ ...form, kind, pulses }, true)
}

/** Dá para pôr mais uma habilidade deste tipo nesta ficha? */
export function canAddAbility(form: Pick<CreatureSheet, 'kind' | 'abilities'>, kind: AbilityKind): boolean {
  const limit = KIND_RULES[form.kind].abilities[kind] ?? 0
  return form.abilities.filter((a) => a.kind === kind).length < limit
}

export function newAbility(kind: AbilityKind): CreatureAbility {
  return kind === 'CENTELHA' ? { kind, name: '', effect: '', cost: 1, upgradeCost: 0, upgrade: '' } : { kind, name: '', effect: '' }
}

/** Vida digitada → inteiro dentro dos limites (vazio ou inválido = 1). */
export function clampHp(value: unknown): number {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n)) return CREATURE_LIMITS.minHp
  return Math.min(Math.max(n, CREATURE_LIMITS.minHp), CREATURE_LIMITS.maxHp)
}

/** Número opcional da ficha (Defesa, Movimento…): vazio = `null`. */
export function optionalStat(value: unknown): number | null {
  if (value === '' || value === null || value === undefined) return null
  const n = Number(value)
  return Number.isFinite(n) ? n : NaN
}

const STAT_LABELS = { defense: 'A Defesa', movement: 'O Movimento', spark: 'A Centelha', embers: 'A Brasa' } as const

export function validateCreatureForm(form: CreatureInput): CreatureFormErrors {
  const errors: CreatureFormErrors = {}
  const name = form.name.trim()
  if (!name) errors.name = 'Dê um nome à criatura.'
  else if (name.length > CREATURE_LIMITS.name) errors.name = `O nome pode ter até ${CREATURE_LIMITS.name} caracteres.`
  const hp = Number(form.maxHp)
  if (!Number.isInteger(hp) || hp < CREATURE_LIMITS.minHp || hp > CREATURE_LIMITS.maxHp) {
    errors.maxHp = `A Vitalidade vai de ${CREATURE_LIMITS.minHp} a ${CREATURE_LIMITS.maxHp}.`
  }
  const dexterity = Number(form.dexterity)
  if (!Number.isInteger(dexterity) || dexterity < 0 || dexterity > CREATURE_LIMITS.dexterity) {
    errors.dexterity = `A DES vai de 0 a ${CREATURE_LIMITS.dexterity}.`
  }
  for (const key of Object.keys(STAT_LABELS) as (keyof typeof STAT_LABELS)[]) {
    const value = form[key]
    if (value !== null && (!Number.isInteger(value) || value < 0 || value > SHEET_LIMITS.maxStat)) {
      errors[key] = `${STAT_LABELS[key]} vai de 0 a ${SHEET_LIMITS.maxStat} (ou deixe em branco).`
    }
  }
  if (form.notes.length > CREATURE_LIMITS.notes) errors.notes = `As notas podem ter até ${CREATURE_LIMITS.notes} caracteres.`
  return errors
}

/** O que vai para o servidor: textos sem espaços nas pontas, linhas vazias fora, coerente com o tipo. */
export function creaturePayload(form: CreatureInput): CreatureInput {
  const trimmed: CreatureInput = {
    ...form,
    name: form.name.trim(),
    maxHp: Number(form.maxHp),
    dexterity: Number(form.dexterity),
    notes: form.notes.trim(),
    description: form.description.trim(),
    storyRole: form.storyRole.trim(),
    attacks: form.attacks.map((a) => ({ name: a.name.trim(), damage: a.damage.trim(), effect: a.effect.trim() })),
    abilities: form.abilities.map((a) => ({ ...a, name: a.name.trim(), effect: a.effect.trim(), ...(a.upgrade !== undefined ? { upgrade: a.upgrade.trim() } : {}) })),
    effects: form.effects.map((e) => ({ name: e.name.trim(), text: e.text.trim() })),
  }
  return normalizeSheet(trimmed)
}

/** Sem acento e em minúsculas, para buscar "aranha" e achar "Aranha Gigante". */
function fold(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

/** Busca pelo nome, pela descrição e pelas notas ("veneno" acha a aranha). */
/** Filtro por tipo de ficha (bestiário e painel Peças da mesa). */
export type CreatureKindFilter = CreatureKind | 'ALL'
export const CREATURE_KIND_FILTERS: { value: CreatureKindFilter; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  ...CREATURE_KINDS.map((k) => ({ value: k, label: KIND_INFO[k].short })),
]

export function filterByCreatureKind<T extends Pick<Creature, 'kind'>>(list: T[], kind: CreatureKindFilter): T[] {
  return kind === 'ALL' ? list : list.filter((c) => c.kind === kind)
}

/** Quantas criaturas há de cada tipo (os filtros mostram a contagem). */
export function countByCreatureKind(list: Pick<Creature, 'kind'>[]): Record<CreatureKindFilter, number> {
  const counts = { ALL: list.length, MONSTRO: 0, MINI_CHEFE: 0, CHEFE: 0 }
  for (const c of list) counts[c.kind] += 1
  return counts
}

export function searchCreatures<T extends Pick<Creature, 'name' | 'notes'> & Partial<Pick<Creature, 'description'>>>(list: T[], query: string): T[] {
  const q = fold(query)
  if (!q) return list
  return list.filter((c) => fold(c.name).includes(q) || fold(c.description ?? '').includes(q) || fold(c.notes).includes(q))
}

/** Primeira linha de conteúdo (pula os títulos), sem Markdown, para o cartão da lista. */
export function notesPreview(notes: string, max = 120): string {
  const line = notes
    .split('\n')
    .filter((l) => l.trim())
    // Títulos ("## Ataques") só entram se não houver outra linha
    .sort((a, b) => Number(a.trim().startsWith('#')) - Number(b.trim().startsWith('#')))
    .map((l) => l.replace(/^[#>\-*\s]+/, '').replace(/[*_`]/g, '').trim())
    .find(Boolean)
  if (!line) return ''
  return line.length > max ? `${line.slice(0, max - 1).trimEnd()}…` : line
}

/**
 * Dado escrito num texto ("Dano 1d8", "2d6 + 3 de fogo"), já limpo (`2d6+3`), ou `null`.
 * Espelha o \`skillDamageFormula\` do servidor.
 */
export function formulaIn(text: string): string | null {
  const compact = text.trim()
  if (compact && looksLikeFormula(compact)) return compact.replace(/\s+/g, '').toLowerCase()
  const match = text.match(/(?<![\p{L}\d])(\d*d\d+)((?:\s*[+-]\s*(?:\d*d\d+|\d+)(?![\p{L}\d]))*)/iu)
  return match ? (match[1]! + match[2]!).replace(/\s+/g, '').toLowerCase() : null
}
