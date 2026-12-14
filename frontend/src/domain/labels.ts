/**
 * Nomes e agrupamentos do sistema de jogo usados na interface.
 * Antes, cada tela tinha sua própria cópia destes mapas (categoryLabel,
 * skillTypeLabel…); agora há uma fonte só.
 */
import type { CharacterAttributes, ProficiencyCategory, RPGClass } from '@/types/character.types'
import type { BadgeTone } from '@/components/ui/BaseBadge.vue'

export type Archetype = RPGClass['archetype']
export type SkillType = 'PASSIVA' | 'ATIVA_ACAO' | 'ATIVA_BONUS' | 'ATIVA_REACAO'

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

export const SKILL_TYPES: Record<SkillType, { label: string; tone: BadgeTone }> = {
  PASSIVA: { label: 'Passiva', tone: 'info' },
  ATIVA_ACAO: { label: 'Ação', tone: 'accent' },
  ATIVA_BONUS: { label: 'Bônus', tone: 'success' },
  ATIVA_REACAO: { label: 'Reação', tone: 'danger' },
}

export function skillType(type: string): { label: string; tone: BadgeTone } {
  return SKILL_TYPES[type as SkillType] ?? { label: type, tone: 'neutral' }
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
