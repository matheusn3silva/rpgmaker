import { Prisma, type ArchetypeType } from '@prisma/client'
import {
  ATTRIBUTE_KEYS,
  AttributeValues,
  DEFAULT_ATTRIBUTE_VALUE,
  DEFAULT_STATUS,
} from './domain/attributes'
import { calculatedStatus, resolveStatus, type EditableStatus } from './domain/derived-stats'
import { normalizeNpc } from './domain/npc-sheet'
import { readBaseParts } from '../systems/domain/base-parts'
import type { CharacterInputDto, CharacterProficiencyInputDto } from './dto/character-input.dto'

/**
 * Funções puras que traduzem o DTO da ficha para os dados do banco.
 * Separadas do service para serem testadas sem banco.
 *
 * Semântica: criação e edição recebem a ficha COMPLETA (é o que o frontend envia).
 * Campos omitidos assumem o valor padrão — inclusive textos opcionais, que viram `null`
 * (antes, apagar a personalidade/ocupação não tinha efeito na edição).
 */
export class CharacterMapper {
  static toCharacterData(dto: CharacterInputDto) {
    return {
      name: dto.name,
      race: dto.race,
      /** O service já resolveu: `null` quando o sistema da ficha não usa o Arquétipo. */
      classId: dto.classId ?? null,
      level: dto.level ?? 0,
      age: dto.age ?? 0,
      personality: dto.personality || null,
      occupation: dto.occupation || null,
      history: dto.history || null,
      coins: dto.coins ?? 0,
      height: dto.height ?? 0,
      weight: dto.weight ?? 0,
      kind: dto.kind ?? 'PERSONAGEM',
      npc: CharacterMapper.toNpcData(dto),
    }
  }

  /** Ficha de NPC normalizada; Personagem não guarda ficha (null no banco). */
  static toNpcData(dto: CharacterInputDto): Prisma.InputJsonValue | typeof Prisma.DbNull {
    const npc = normalizeNpc(dto.kind ?? 'PERSONAGEM', dto.npc)
    return npc ? (npc as unknown as Prisma.InputJsonValue) : Prisma.DbNull
  }

  static toAttributes(dto: CharacterInputDto): AttributeValues {
    return Object.fromEntries(
      ATTRIBUTE_KEYS.map((key) => [key, dto[key] ?? DEFAULT_ATTRIBUTE_VALUE]),
    ) as unknown as AttributeValues
  }

  /**
   * A Iniciativa é digitada. Vida, Centelha, Brasa, Alma e Movimento: o que veio no pedido ou `base`
   * (na criação, o cálculo pelos atributos; na edição, o valor salvo). Ver `resolveStatus`.
   */
  static toStatus(dto: CharacterInputDto, archetype: ArchetypeType | null, base?: EditableStatus) {
    return {
      initiative: dto.initiative ?? DEFAULT_STATUS.initiative,
      ...resolveStatus(dto, base ?? calculatedStatus(archetype, CharacterMapper.toAttributes(dto)), archetype !== null),
    }
  }

  /** Remove perícias repetidas (a última vence) para não violar a unique (personagem, perícia). */
  static uniqueProficiencies(
    proficiencies: CharacterProficiencyInputDto[] = [],
  ): CharacterProficiencyInputDto[] {
    const byId = new Map<number, number>()
    for (const p of proficiencies) byId.set(p.proficiencyId, p.value)
    return [...byId].map(([proficiencyId, value]) => ({ proficiencyId, value }))
  }
}

/** O que a listagem carrega: a classe e os recursos (Vida, Centelha, Brasa…) para o card. */
export const SUMMARY_INCLUDE = {
  class: { select: { name: true, archetype: true } },
  system: { select: { id: true, name: true, key: true, baseParts: true } },
  world: { select: { id: true, name: true } },
  status: { select: { vitality: true, spark: true, embers: true, soul: true, initiative: true, movement: true } },
} satisfies Prisma.CharacterInclude

/** Formato de cada item da listagem (o da API antiga + `status`). */
export function toCharacterSummary(c: Prisma.CharacterGetPayload<{ include: typeof SUMMARY_INCLUDE }>) {
  return {
    id: c.id,
    name: c.name,
    kind: c.kind,
    occupation: c.occupation,
    race: c.race,
    level: c.level,
    classId: c.classId,
    /** Sem arquétipo (o sistema não usa): `null`. */
    class_name: c.class?.name ?? null,
    archetype: c.class?.archetype ?? null,
    system: { ...c.system, baseParts: readBaseParts(c.system.baseParts) },
    /** Mundo da ficha (opcional). */
    world: c.world,
    photoUrl: c.photoUrl,
    createdAt: c.createdAt,
    history: c.history,
    status: c.status ?? null,
  }
}
