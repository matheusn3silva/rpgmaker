/**
 * Nomes e agrupamentos do sistema de jogo usados na interface.
 * Antes, cada tela tinha sua própria cópia destes mapas (categoryLabel,
 * skillTypeLabel…); agora há uma fonte só.
 */
import type { CharacterAttributes, ProficiencyCategory, RPGClass } from '@/types/character.types'
import type { BadgeTone } from '@/components/ui/BaseBadge.vue'

export type Archetype = NonNullable<RPGClass['archetype']>
export type SkillType = 'PASSIVA' | 'ATIVA_ACAO' | 'ATIVA_MOVIMENTO' | 'ATIVA_BONUS' | 'ATIVA_REACAO'

export const ARCHETYPES: Record<Archetype, { label: string; focus: string; colorClass: string }> = {
  ASHEN: { label: 'Ashen', focus: 'Resistência', colorClass: 'text-ashen' },
  SHARD: { label: 'Shard', focus: 'Velocidade', colorClass: 'text-shard' },
  LUMEN: { label: 'Lumen', focus: 'Magia', colorClass: 'text-lumen' },
}

/** Ordem oficial das categorias de perícia na ficha. */
export const PROFICIENCY_CATEGORIES: { id: ProficiencyCategory; label: string }[] = [
  { id: 'COMBATE', label: 'Combate' },
  { id: 'SOBRENATURAL', label: 'Sobrenatural' },
  { id: 'INVESTIGACAO', label: 'Investigação' },
  { id: 'SOCIAL', label: 'Social' },
  { id: 'PRATICA', label: 'Prática' },
  { id: 'ESPECIAL', label: 'Especial' },
]

export function categoryLabel(category: string): string {
  return PROFICIENCY_CATEGORIES.find((c) => c.id === category)?.label ?? category
}

/**
 * Agrupa itens por categoria de perícia, na ordem oficial, omitindo categorias vazias.
 * Serve tanto para o catálogo de perícias quanto para as perícias de um personagem.
 */
export function groupByCategory<T>(
  items: T[],
  getCategory: (item: T) => ProficiencyCategory,
): { category: ProficiencyCategory; label: string; items: T[] }[] {
  return PROFICIENCY_CATEGORIES.map(({ id, label }) => ({
    category: id,
    label,
    items: items.filter((item) => getCategory(item) === id),
  })).filter((group) => group.items.length > 0)
}

/** `label` = etiqueta curta (cartões); `option` = nome na escolha do tipo (pedido do autor em 2026-12-12). */
export const SKILL_TYPES: Record<SkillType, { label: string; option: string; tone: BadgeTone }> = {
  ATIVA_ACAO: { label: 'Ação', option: 'Ativa (ação)', tone: 'accent' },
  ATIVA_MOVIMENTO: { label: 'Movimento', option: 'Ativa (movimento)', tone: 'neutral' },
  ATIVA_REACAO: { label: 'Reação', option: 'Ativa (reação)', tone: 'danger' },
  ATIVA_BONUS: { label: 'Ação bônus', option: 'Ativa (ação bônus)', tone: 'success' },
  PASSIVA: { label: 'Passiva', option: 'Passiva', tone: 'info' },
}

/** Opções do tipo da habilidade, na ordem da tela. */
export const SKILL_TYPE_OPTIONS = (Object.keys(SKILL_TYPES) as SkillType[]).map((value) => ({ value, label: SKILL_TYPES[value].option }))

/** Tipo de uma habilidade nova (era o único antes de 2026-12-12). */
export const DEFAULT_SKILL_TYPE: SkillType = 'ATIVA_ACAO'

export function isSkillType(value: unknown): value is SkillType {
  return typeof value === 'string' && value in SKILL_TYPES
}

export function skillType(type: string): { label: string; tone: BadgeTone } {
  const known = SKILL_TYPES[type as SkillType]
  return known ? { label: known.label, tone: known.tone } : { label: type, tone: 'neutral' }
}

export const ATTRIBUTES: { key: keyof CharacterAttributes; label: string; abbr: string }[] = [
  { key: 'strength', label: 'Força', abbr: 'FOR' },
  { key: 'dexterity', label: 'Destreza', abbr: 'DES' },
  { key: 'constitution', label: 'Constituição', abbr: 'CON' },
  { key: 'intelligence', label: 'Inteligência', abbr: 'INT' },
  { key: 'education', label: 'Educação', abbr: 'EDU' },
  { key: 'presence', label: 'Presença', abbr: 'PRE' },
  { key: 'size', label: 'Tamanho', abbr: 'TAM' },
  { key: 'power', label: 'Poder', abbr: 'POD' },
]

/** O nível do personagem se chama "Grau" no sistema. */
export function gradeLabel(level: number): string {
  return `Grau ${level}`
}
