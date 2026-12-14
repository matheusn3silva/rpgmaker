import type { Prisma } from '@prisma/client'
import { readSparkAttribute, sparkFormulaLabel } from '../characters/domain/spark-calculator'
import { hasPart, readBaseParts } from '../systems/domain/base-parts'
import { systemSkillResources } from '../systems/domain/skill-resource'
import { ClassPolicy } from './domain/class-rules'
import { normalizeSkillTargeting } from '../tables/domain/skill-targeting'

export const CLASS_INCLUDE = {
  system: { select: { id: true, name: true, key: true, baseParts: true } },
  owner: { select: { name: true } },
  _count: { select: { skills: true, characters: true } },
} satisfies Prisma.RPGClassInclude

/** O detalhe traz também a ficha do sistema: os Recursos que as habilidades podem gastar. */
export const CLASS_DETAIL_INCLUDE = {
  ...CLASS_INCLUDE,
  system: { select: { id: true, name: true, key: true, baseParts: true, sheetFields: true, lifeField: true } },
  skills: { orderBy: { id: 'asc' } },
} satisfies Prisma.RPGClassInclude

export type ClassRow = Prisma.RPGClassGetPayload<{ include: typeof CLASS_INCLUDE }>
export type ClassDetailRow = Prisma.RPGClassGetPayload<{ include: typeof CLASS_DETAIL_INCLUDE }>

/** O sistema da classe tem Centelha e Brasa (o Arquétipo: só o RPG Maker). */
export const systemUsesSpark = (system: { baseParts: unknown }) => hasPart(readBaseParts(system.baseParts), 'ARQUETIPO')

/** Resumo para listas e para a escolha da classe na ficha. */
export function toClassSummary(row: ClassRow, userId: number) {
  const isMine = ClassPolicy.isOwner(row, userId)
  const usesSpark = systemUsesSpark(row.system)
  const sparkAttribute = usesSpark ? readSparkAttribute(row.sparkAttribute) : null
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    /** Só as 3 oficiais (Ashen, Shard e Lumen). */
    archetype: row.archetype,
    /** RPG Maker: atributo da Centelha (CON, DES ou INT); `null` nos outros sistemas. */
    sparkAttribute,
    sparkFormula: sparkAttribute ? sparkFormulaLabel(sparkAttribute) : null,
    /** O sistema tem Centelha e Brasa: as habilidades têm custo e aprimoramento. */
    usesSpark,
    isPublic: row.isPublic,
    official: ClassPolicy.isOfficial(row),
    isMine,
    ownerName: row.owner?.name ?? null,
    system: { id: row.system.id, name: row.system.name, key: row.system.key },
    skillCount: row._count.skills,
    /** Em quantas fichas a classe está (só para o dono). */
    characterCount: isMine ? row._count.characters : null,
  }
}

export function toClassDetail(row: ClassDetailRow, userId: number) {
  return {
    ...toClassSummary(row, userId),
    skills: row.skills.map((s) => ({
      id: s.id,
      name: s.name,
      type: s.type,
      description: s.description,
      sparkCost: s.sparkCost,
      upgradeDescription: s.upgradeDescription,
      emberCost: s.emberCost,
      resourceField: s.resourceField,
      resourceCost: s.resourceCost,
      /** Alvos e efeito na mesa (`null` = sem alvos). */
      targeting: normalizeSkillTargeting(s.targeting, s.type),
    })),
    /** Recursos da ficha do sistema que as habilidades podem gastar (vazio no RPG Maker, que usa Centelha). */
    resources: (systemSkillResources(row.system) ?? []).map((f) => ({ id: f.id, label: f.label })),
    canEdit: ClassPolicy.canEdit(row, userId),
  }
}
