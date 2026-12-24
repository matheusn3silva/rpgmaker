import type { Prisma } from '@prisma/client'
import { clampTokenSize, clampVision, currentResource } from './domain/board-rules'
import { readFog } from './domain/scene-rules'
import { readWalls } from './domain/walls'
import { clampUses } from '../creatures/domain/creature-sheet'
import { npcSheetOf } from '../npcs/domain/npc-sheet'
import { NO_DEFENSES, type Defenses } from './domain/damage-defense'
import { effectModifiers, modifiedMax, readEffects } from './domain/token-effects'
import { hasPart, readBaseParts, readLifeField, sheetMaxLife } from '../systems/domain/base-parts'
import { readSheetFields, readSheetValues } from '../systems/domain/sheet-template'

/** O que cada peça carrega do banco para virar `BoardToken`. */
export const TOKEN_INCLUDE = {
  character: {
    select: {
      id: true,
      name: true,
      level: true,
      photoUrl: true,
      class: { select: { name: true, archetype: true } },
      status: { select: { vitality: true, spark: true, embers: true } },
      /** Só para os máximos (Vida de um Recurso do sistema, sem Centelha sem o Arquétipo): não vão para a peça. */
      systemSheet: true,
      system: { select: { baseParts: true, lifeField: true, sheetFields: true } },
    },
  },
  /** Do bestiário, só o que todos podem ver (a ficha e as notas ficam com o Mestre). */
  creature: { select: { id: true, imageUrl: true, pulses: true, emberPulses: true, physicalDefense: true, supernaturalDefense: true } },
  /** NPC do Mestre: a imagem e, da ficha, só os usos de Pulso (a ficha fica com ele, em /npcs). */
  npc: { select: { id: true, imageUrl: true, sheet: true } },
} satisfies Prisma.TableTokenInclude

export type TokenRow = Prisma.TableTokenGetPayload<{ include: typeof TOKEN_INCLUDE }>

/**
 * Usos de Pulso e de Pulso de Brasa por combate da peça: os da criatura do bestiário ou os do
 * NPC Importante (0 = não tem).
 */
export function pulseMaximums(row: Pick<TokenRow, 'creature' | 'npc'>): { pulses: number; emberPulses: number } {
  if (row.creature) return { pulses: row.creature.pulses, emberPulses: row.creature.emberPulses }
  if (row.npc) {
    const sheet = npcSheetOf(row.npc.sheet)
    return { pulses: sheet.pulses, emberPulses: sheet.emberPulses }
  }
  return { pulses: 0, emberPulses: 0 }
}

/**
 * As Defesas da peça (só o servidor usa, no desconto do dano; não vão para a resposta): as da
 * criatura do bestiário ou as da ficha do NPC. Personagens e criaturas avulsas não têm.
 */
export function defensesOf(row: Pick<TokenRow, 'creature' | 'npc'>): Defenses {
  if (row.creature) return { physical: row.creature.physicalDefense, supernatural: row.creature.supernaturalDefense }
  if (row.npc) {
    const sheet = npcSheetOf(row.npc.sheet)
    return { physical: sheet.physicalDefense, supernatural: sheet.supernaturalDefense }
  }
  return NO_DEFENSES
}

/** Vida padrão de uma criatura sem Vida informada. */
export const DEFAULT_CREATURE_HP = 10

/**
 * Máximos sem os efeitos: os da ficha (personagem) ou os da própria peça (criatura).
 * Pela forma da ficha do sistema: a Vida vem dos Atributos ou de um Recurso do sistema
 * (0 = sem Vida); sem o Arquétipo não há Centelha nem Brasa (`null`, como nas criaturas).
 */
export function baseMaximums(row: Pick<TokenRow, 'character' | 'maxHp'>) {
  if (row.character) {
    const { status, system, systemSheet } = row.character
    const parts = readBaseParts(system.baseParts)
    const fields = readSheetFields(system.sheetFields)
    const lifeField = readLifeField(fields, parts, system.lifeField)
    const archetype = hasPart(parts, 'ARQUETIPO')
    return {
      maxHp: sheetMaxLife(parts, status?.vitality ?? 0, lifeField, lifeField ? readSheetValues(fields, systemSheet) : {}),
      maxSpark: archetype ? (status?.spark ?? 0) : null,
      maxEmbers: archetype ? (status?.embers ?? 0) : null,
    }
  }
  return { maxHp: row.maxHp ?? DEFAULT_CREATURE_HP, maxSpark: null, maxEmbers: null }
}

/** Máximos da peça na mesa: os da ficha/peça somados aos modificadores dos efeitos. */
export function tokenMaximums(row: Pick<TokenRow, 'character' | 'maxHp' | 'effects'>) {
  const base = baseMaximums(row)
  const mods = effectModifiers(readEffects(row.effects))
  return {
    maxHp: modifiedMax(base.maxHp, mods.maxHp),
    maxSpark: base.maxSpark === null ? null : modifiedMax(base.maxSpark, mods.maxSpark),
    maxEmbers: base.maxEmbers,
  }
}

/** Nome da peça: a cópia de personagem usa o próprio ("Iris 2"); a original, o da ficha. */
export function tokenName(row: { clone: boolean; name: string | null; character: { name: string } | null }): string {
  return (row.clone && row.name) || (row.character?.name ?? row.name ?? 'Criatura')
}

/**
 * Peça como o frontend recebe. Vida/Centelha atuais já resolvidas
 * (`null` no banco = cheia). Criaturas não têm Centelha.
 */
export function toBoardToken(row: TokenRow) {
  const { maxHp, maxSpark, maxEmbers } = tokenMaximums(row)
  const pulseMax = pulseMaximums(row)
  // A ficha do sistema (valores secretos) e a forma dele servem só para os máximos
  const { status: _status, systemSheet: _sheet, system: _system, ...character } = row.character ?? { status: null, systemSheet: null, system: null }
  return {
    id: row.id,
    /** Cena onde a peça está (o cliente ignora avisos de outras cenas). */
    sceneId: row.sceneId,
    x: row.x,
    y: row.y,
    /** Lado em casas: a peça ocupa `size` × `size` casas a partir de (x, y). */
    size: clampTokenSize(row.size),
    /** Raio de visão na névoa, em casas a partir da borda (`null` = só a própria peça). */
    vision: clampVision(row.vision),
    /** Morta nesta mesa (o Mestre confirmou). */
    dead: row.dead,
    ownerId: row.ownerId,
    /** Cópia de personagem guarda o próprio nome ("Iris 2"); a original usa o da ficha. */
    name: tokenName(row),
    /** Cópia de um personagem (clonagem): mesma ficha, Vida/Centelha próprias. */
    clone: row.clone,
    hp: currentResource(row.hp, maxHp),
    maxHp,
    spark: maxSpark === null ? null : currentResource(row.spark, maxSpark),
    maxSpark,
    /** Brasa (personagens): gasta para aprimorar habilidades. Criaturas: `null`. */
    embers: maxEmbers === null ? null : currentResource(row.embers, maxEmbers),
    maxEmbers,
    // A classe da ficha (qualquer sistema); `archetype` só nas 3 oficiais do RPG Maker
    character: row.character ? (character as Omit<NonNullable<TokenRow['character']>, 'status' | 'systemSheet' | 'system'>) : null,
    /** Criatura do bestiário de onde a peça saiu (`null` = personagem, NPC ou criatura avulsa). */
    creature: row.creature ? { id: row.creature.id, imageUrl: row.creature.imageUrl } : null,
    /** NPC do Mestre de onde a peça saiu (`null` = não é NPC, ou o NPC foi excluído). */
    npc: row.npc ? { id: row.npc.id, imageUrl: row.npc.imageUrl } : null,
    // A ficha do NPC (sheet) não vai para a peça: só os usos de Pulso abaixo
    /** Usos de Pulso neste combate (criaturas do bestiário e NPCs Importantes com Pulso). */
    pulses: pulseMax.pulses ? { used: clampUses(row.pulsesUsed, pulseMax.pulses), max: pulseMax.pulses } : null,
    emberPulses: pulseMax.emberPulses ? { used: clampUses(row.emberPulsesUsed, pulseMax.emberPulses), max: pulseMax.emberPulses } : null,
    /** Escudo: absorve o dano antes da Vida. */
    shield: Math.max(row.shield, 0),
    /** Efeitos (buffs/debuffs); os máximos acima já somam os modificadores. */
    effects: readEffects(row.effects),
  }
}

export type BoardToken = ReturnType<typeof toBoardToken>

/** Quem está olhando o tabuleiro. */
export interface BoardViewer {
  userId: number
  isMaster: boolean
}

/**
 * A Vida de criaturas e NPCs é segredo do Mestre: só ele e quem controla a peça
 * recebem os números. Personagens de jogadores têm a Vida à vista de todos.
 * (O frontend segue a mesma regra em `hpVisible`, em domain/board.ts.)
 */
export function hpVisibleTo(token: Pick<BoardToken, 'ownerId' | 'character'>, viewer: BoardViewer): boolean {
  return viewer.isMaster || token.ownerId === viewer.userId || hpPublic(token)
}

/** Peça de personagem de jogador: a Vida é de todos (criaturas e NPCs do Mestre não têm ficha de personagem). */
export function hpPublic(token: Pick<BoardToken, 'character'>): boolean {
  return token.character !== null
}

/**
 * A peça como `viewer` deve recebê-la: sem a Vida, se ela for segredo (0/0 = barra escondida).
 * O escudo e os números dos efeitos também revelam a Vida, então somem; o nome do efeito fica.
 */
export function tokenForViewer(token: BoardToken, viewer: BoardViewer): BoardToken {
  if (hpVisibleTo(token, viewer)) return token
  return { ...token, hp: 0, maxHp: 0, shield: 0, effects: token.effects.map((e) => ({ ...e, maxHp: 0, maxSpark: 0, perTurn: 0 })) }
}

/** Desenho como o frontend recebe. */
export function toBoardDrawing(row: {
  id: number
  sceneId: number
  shape: string
  color: string
  width: number
  points: Prisma.JsonValue
  authorId: number
}) {
  return {
    id: row.id,
    sceneId: row.sceneId,
    shape: row.shape,
    color: row.color,
    width: row.width,
    points: Array.isArray(row.points) ? (row.points as number[]) : [],
    authorId: row.authorId,
  }
}

/** Cena como o frontend recebe: mapa de fundo (`null` = sem mapa), grade e névoa. */
export function toBoardScene(row: {
  id: number
  name: string
  backgroundUrl: string | null
  backgroundX: number
  backgroundY: number
  backgroundWidth: number
  showGrid: boolean
  fogEnabled: boolean
  fog: Prisma.JsonValue
  fogVersion: number
  walls: Prisma.JsonValue
}) {
  return {
    sceneId: row.id,
    sceneName: row.name,
    background: row.backgroundUrl
      ? { url: row.backgroundUrl, x: row.backgroundX, y: row.backgroundY, width: row.backgroundWidth }
      : null,
    showGrid: row.showGrid,
    /** Névoa de guerra (só visual: as peças por baixo dela continuam chegando). */
    fog: {
      enabled: row.fogEnabled,
      rects: readFog(row.fog),
      /** Muda a cada "Cobrir tudo": o cliente esquece o que já tinha visto (penumbra). */
      version: row.fogVersion,
    },
    /** Obstáculos que bloqueiam a visão das peças (os jogadores não os veem desenhados). */
    walls: readWalls(row.walls),
  }
}

export type BoardScene = ReturnType<typeof toBoardScene>
