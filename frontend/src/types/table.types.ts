import type { TableWorld } from './world.types'
import type { DamageType } from '@/domain/damage-defense'
import type { Archetype } from '@/domain/labels'
import type { TestOutcome, TestRule } from '@/domain/test-rules'
import type { QuickRoll, SavedSheetField } from './system.types'

export type TableRole = 'MESTRE' | 'JOGADOR'

/** Efeito de combate na peça (buff = bom, debuff = ruim). Ver `domain/token-effects.ts`. */
/** Ícone de efeito (a lista do servidor, `EFFECT_ICONS` em tables/domain/token-effects.ts). */
export type EffectIcon =
  | 'poison'
  | 'bleed'
  | 'burn'
  | 'freeze'
  | 'stun'
  | 'blind'
  | 'fear'
  | 'prone'
  | 'weak'
  | 'curse'
  | 'blessed'
  | 'focus'
  | 'strong'
  | 'protected'
  | 'regen'
  | 'invisible'
  | 'haste'
  | 'inspired'

export interface TokenEffect {
  id: string
  name: string
  kind: 'BUFF' | 'DEBUFF'
  /** Ícone (`null` = a bolinha mostra a inicial do nome; efeitos de antes de 2026-12-13). */
  icon: EffectIcon | null
  /** Soma na Vida máxima (já incluída em `maxHp`). 0 quando a Vida da peça é segredo. */
  maxHp: number
  /** Soma na Centelha máxima (já incluída em `maxSpark`). */
  maxSpark: number
  /** Vantagem ou desvantagem nos testes da peça. */
  test: 'VANTAGEM' | 'DESVANTAGEM' | null
  /** Na batalha, no início do turno do alvo: negativo = dano, positivo = cura. 0 quando a Vida é segredo. */
  perTurn: number
  /** Turnos do alvo que faltam (`null` = até alguém tirar). */
  turns: number | null
  /** Perde a vez: na batalha, a peça pula o turno enquanto o efeito durar. */
  skipTurn: boolean
}

/** Personagem de uma peça (o essencial para o retrato). */
export interface TableCharacter {
  id: number
  name: string
  level: number
  photoUrl: string | null
  /** `null`: sem arquétipo (o sistema da ficha não usa essa parte). */
  /** Classe da ficha (qualquer sistema); `archetype` só nas 3 oficiais do RPG Maker. */
  class: { name: string; archetype: Archetype | null } | null
}

/** Item de `GET /tables`. */
export interface TableSummary {
  id: number
  name: string
  system: { id: number; name: string }
  /** Mundo da mesa (opcional). */
  world: TableWorld | null
  role: TableRole
  memberCount: number
}

export interface TableMember {
  userId: number
  name: string
  role: TableRole
  isMe: boolean
}

/**
 * Peça no tabuleiro (posição em casas; a grade é infinita, pode ser negativa).
 * Personagem: Vida/Centelha máximas vêm da ficha. Criatura (`character: null`):
 * nome e Vida da própria peça, sem Centelha.
 */
export interface BoardToken {
  id: number
  /** Cena onde a peça está (avisos de outras cenas são ignorados). */
  sceneId: number
  /** Canto de cima à esquerda; a peça ocupa `size` × `size` casas a partir dele. */
  x: number
  y: number
  /** Lado da peça em casas (1 a 5). */
  size: number
  /** Morta nesta mesa (o Mestre confirmou; a ficha não muda). */
  dead: boolean
  /** Cópia de um personagem (clonagem): mesma ficha, Vida/Centelha próprias. */
  clone: boolean
  /** Raio de visão na névoa, em casas a partir da borda (o Mestre define; `null` = só a própria peça). */
  vision: number | null
  /** Quem controla a peça (dono do personagem ou o Mestre que criou a criatura). */
  ownerId: number
  name: string
  hp: number
  maxHp: number
  spark: number | null
  maxSpark: number | null
  /** Brasa atual (personagens); gasta ao usar uma habilidade aprimorada. Criaturas: `null`. */
  embers: number | null
  maxEmbers: number | null
  character: TableCharacter | null
  /** Criatura do bestiário de onde a peça saiu (imagem). A ficha só o Mestre tem, pelo bestiário. */
  creature: { id: number; imageUrl: string | null } | null
  /** NPC do Mestre de onde a peça saiu (imagem). A ficha só o Mestre tem, pelos NPCs dele. */
  npc: { id: number; imageUrl: string | null } | null
  /** Usos de Pulso (e de Pulso de Brasa) neste combate; `null` = a criatura não tem. */
  pulses: { used: number; max: number } | null
  emberPulses: { used: number; max: number } | null
  /** Escudo: absorve o dano antes da Vida (0 quando a Vida da peça é segredo). */
  shield: number
  /** Efeitos (buffs/debuffs); `maxHp`/`maxSpark` já somam os modificadores. */
  effects: TokenEffect[]
}

export type DrawingShape = 'free' | 'line' | 'rect' | 'circle'

/** Desenho no tabuleiro. Pontos em casas: [x0, y0, x1, y1, ...]. */
export interface BoardDrawing {
  id: number
  sceneId: number
  shape: DrawingShape
  color: string
  /** Espessura do traço, em casas. */
  width: number
  points: number[]
  authorId: number
}

/** Mapa de fundo: posição (canto superior esquerdo) e largura em casas; a altura segue a imagem. */
export interface BoardBackground {
  url: string
  x: number
  y: number
  width: number
}

/** Retângulo da névoa, em casas: revela (`reveal`) ou cobre de novo. Aplicados em ordem. */
export interface FogRect {
  x: number
  y: number
  w: number
  h: number
  reveal: boolean
}

/**
 * Pincelada redonda da névoa: traço grosso com pontas redondas (um ponto só = um círculo).
 * `points` = [x0, y0, x1, y1, …] em casas; `r` = raio do pincel, em casas.
 */
export interface FogBrush {
  shape: 'brush'
  points: number[]
  r: number
  reveal: boolean
}

export type FogShape = FogRect | FogBrush

/** Névoa de guerra: cobre a cena inteira, menos o que foi revelado. Só visual. */
export interface BoardFog {
  enabled: boolean
  /** Retângulos e pinceladas, em ordem (a última vale onde se cruzam). */
  rects: FogShape[]
  /** Muda a cada "Cobrir tudo": o que já tinha sido visto (penumbra) é esquecido. */
  version: number
}

/** Parede (obstáculo da névoa): segmento em casas que bloqueia a visão das peças. */
export interface Wall {
  id: string
  x1: number
  y1: number
  x2: number
  y2: number
}

/** Cena: mapa de fundo, grade e névoa (o que as rotas de mapa e névoa devolvem). */
export interface BoardScene {
  sceneId: number
  sceneName: string
  background: BoardBackground | null
  showGrid: boolean
  fog: BoardFog
  /** Obstáculos que bloqueiam a visão das peças (só o Mestre os vê desenhados). */
  walls: Wall[]
}

/** Cena na lista do Mestre. */
export interface SceneSummary {
  id: number
  name: string
  /** A principal: quem o Mestre não levou para outra cena fica nela. */
  active: boolean
  tokenCount: number
  /** Jogadores vendo esta cena (cada jogador vê uma só). */
  playerIds: number[]
}

export interface FogInput {
  enabled?: boolean
  rect?: FogRect
  brush?: Omit<FogBrush, 'shape'>
  /** Cobre tudo de novo. */
  reset?: boolean
}

export interface BackgroundInput {
  x?: number
  y?: number
  width?: number
  showGrid?: boolean
}

export interface Board extends BoardScene {
  tokens: BoardToken[]
  drawings: BoardDrawing[]
  /** Batalha em andamento na cena (`null` = nenhuma). */
  combat: BoardCombat | null
  /** O que você já viu nesta cena (penumbra): faixas `[y, x0, x1, …]`. */
  explored: number[]
}

/** `GET /tables/:id`. `inviteCode` só vem para o Mestre. */
export interface TableDetail {
  id: number
  name: string
  /** Sistema de RPG: regra de teste e rolagens rápidas valem para todos na mesa. */
  system: TableSystem
  /** Mundo da mesa (todos na mesa leem o livro dele). */
  world: TableWorld | null
  inviteCode: string | null
  myRole: TableRole
  members: TableMember[]
  /** Tabuleiro da cena que os jogadores veem agora. */
  board: Board
  /** Cenas da mesa (só o Mestre recebe; os jogadores, `[]`). */
  scenes: SceneSummary[]
}

/** Sistema de RPG da mesa (o essencial para jogar). */
export interface TableSystem {
  id: number
  /** Só o oficial tem chave ("RPGMAKER"). */
  key: string | null
  name: string
  testRule: TestRule
  quickRolls: QuickRoll[]
  /** Ficha de NPC do sistema (os Atributos e as Perícias dela rolam o teste na peça do NPC). */
  npcFields?: SavedSheetField[]
}

export interface TableInput {
  name: string
  systemId?: number
  /** Um mundo do Mestre; `null` tira a mesa do mundo. */
  worldId?: number | null
}

/** Colocar peça: um personagem seu, ou (Mestre) uma criatura. */
export type PlaceTokenInput = {
  x: number
  y: number
  /** Cena (padrão: a ativa; outra, só o Mestre). */
  sceneId?: number
  /** Lado em casas (sem ele, o servidor usa 2). */
  size?: number
} & (
  | { characterId: number }
  | { name: string; maxHp?: number }
  | { creatureId: number; name?: string; maxHp?: number }
  | { npcId: number; name?: string }
)

export interface TokenUpdateInput {
  x?: number
  y?: number
  hp?: number
  spark?: number
  embers?: number
  pulsesUsed?: number
  emberPulsesUsed?: number
  shield?: number
  size?: number
  /** (Mestre) Raio de visão; `null` = só a própria peça. */
  vision?: number | null
}

/** Dano (a Defesa do tipo desconta, depois o escudo absorve) ou cura (até a Vida máxima). */
export interface TokenHitInput {
  kind: 'DANO' | 'CURA'
  amount: number
  /** No dano: Física (o padrão), Sobrenatural ou Ignora a Defesa (`domain/damage-defense.ts`). */
  damageType?: DamageType
}

export type EffectInput = Omit<TokenEffect, 'id'>

/** Teste de iniciativa de uma peça (`outcome` = nível; `null` na regra sem níveis ou sem atributo). */
export interface InitiativeRoll {
  /** O dado que valeu. */
  natural: number
  total: number
  outcome: TestOutcome | null
}

/** Batalha da cena: fila de iniciativa, rodada e de quem é a vez. */
export interface BoardCombat {
  /** 0 = rolando a iniciativa. */
  round: number
  /** Posição na fila de quem está na vez. */
  turn: number
  /** Rolando a iniciativa: a batalha começa quando todos rolarem. */
  rolling: boolean
  /** Peça na vez (`null` = fila vazia ou rolando a iniciativa). */
  currentTokenId: number | null
  /** Fila, na ordem em que agem (quem ainda não rolou fica no fim). */
  entries: { tokenId: number; rolled: boolean; roll: InitiativeRoll | null }[]
}

export type DrawingInput = Omit<BoardDrawing, 'id' | 'authorId' | 'sceneId'> & { sceneId?: number }
