import type { TestRule } from '@/domain/test-rules'

export interface QuickRoll {
  name: string
  formula: string
}

/** Item de `GET /systems` (o oficial, os seus e os públicos). */
export interface SystemSummary {
  id: number
  /** Os que vêm com o app têm chave: o oficial ("RPGMAKER") e os prontos ("DND5E"…). */
  key: string | null
  name: string
  description: string
  testRule: TestRule
  isPublic: boolean
  /** O RPG Maker, sistema autoral do app. */
  official: boolean
  /** Veio com o app (o oficial e os prontos): ninguém edita, todos usam e copiam. */
  builtIn: boolean
  isMine: boolean
  ownerName: string | null
  /** Em quantas mesas está (só nos seus). */
  tableCount: number | null
}

/** `GET /systems/:id`. */
export interface SystemDetail extends SystemSummary {
  /** Livro de regras em Markdown (o oficial é mostrado a partir do código). */
  rules: string
  quickRolls: QuickRoll[]
  /** Campos próprios da ficha (vazio = só a ficha base do RPG Maker). */
  sheetFields: SavedSheetField[]
  /** Partes da ficha base do RPG Maker que o sistema usa. */
  baseParts: BasePart[]
  /** Sem os Atributos: o campo Recurso que é a Vida da peça na mesa. */
  lifeField: string | null
  /** Atributo do sistema no teste de iniciativa (`null` = a DES, ou 1d20 sem os Atributos). */
  initiativeField?: string | null
  /** Ficha de NPC do sistema (no RPG Maker, vazia: os NPCs usam a ficha do PDF). */
  npcFields?: SavedSheetField[]
  canEdit: boolean
  /** Pode escolher para uma mesa (o privado de outra pessoa só aparece por causa de uma mesa). */
  canUse: boolean
}

export interface SystemInput {
  name: string
  description: string
  rules: string
  testRule: TestRule
  quickRolls: QuickRoll[]
  sheetFields: SheetField[]
  /** Ficha de NPC do sistema (os mesmos tipos de campo). */
  npcFields: SheetField[]
  baseParts: BasePart[]
  lifeField: string | null
  initiativeField: string | null
  isPublic: boolean
}

/** Partes da ficha base do RPG Maker (regras em domain/system-sheet.ts). */
export type BasePart = 'ARQUETIPO' | 'ATRIBUTOS' | 'PERICIAS' | 'HABILIDADES'

// ── Ficha própria do sistema (regras em domain/system-sheet.ts) ──

/** SECAO não guarda valor: é o título que separa a ficha em partes. */
export type SheetFieldType = 'ATRIBUTO' | 'PERICIA' | 'RECURSO' | 'NUMERO' | 'TEXTO' | 'MARCADOR' | 'ESCOLHA' | 'MARCAS' | 'SECAO' | 'CALCULADO' | 'ROLAGEM' | 'LISTA'

/** Colunas de uma Lista: texto, número ou uma rolagem (dados, com {campos}) por linha. */
export type SheetColumnType = 'TEXTO' | 'NUMERO' | 'ROLAGEM'

export interface SheetColumn {
  /** Sem id = coluna nova (o servidor cria um). */
  id?: string
  label: string
  type: SheetColumnType
}

/** Uma linha da Lista: coluna → texto (Texto e Rolagem) ou número. */
export type ListRow = Record<string, string | number>

export interface SheetField {
  /** Sem id = campo novo (o servidor cria um). */
  id?: string
  label: string
  type: SheetFieldType
  /** Só em perícias: id do atributo dela (D&D, Ordem Paranormal). */
  attribute?: string
  /** Só na Escolha: as opções (no editor, uma por linha, ainda sem limpar). */
  options?: string[]
  /** Só nas Marcas: quantas bolinhas (1 a 10). */
  marks?: number
  /** Só em CALCULADO e ROLAGEM: a fórmula, com os campos entre chaves (`({FOR} - 10) / 2`, `1d20 + {FOR}`). */
  formula?: string
  /** Só em LISTA: as colunas, na ordem do dono. */
  columns?: SheetColumn[]
}

/** Campo salvo (sempre com id). */
export type SavedSheetField = SheetField & { id: string }

export interface ResourceValue {
  current: number
  max: number
}

/** Marcador: `true`/`false`; Escolha: o texto da opção; Marcas: quantas estão marcadas. */
/** LISTA guarda as linhas. */
export type SheetValue = number | string | boolean | ResourceValue | ListRow[]
/** Valores da ficha: `{ [id do campo]: valor }`. */
export type SheetValues = Record<string, SheetValue>

/** Ficha do sistema como a mesa recebe. */
export interface SystemSheet {
  fields: SavedSheetField[]
  values: SheetValues
  /** O Recurso que é a Vida da peça (a mesa mostra na barra de Vida, não na lista). */
  lifeField?: string | null
}
