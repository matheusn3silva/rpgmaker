/**
 * Partes da ficha base do RPG Maker que um sistema usa (Fase 6b, pedido do autor em
 * 2026-12-06). Com elas desligadas, a ficha fica só com a identidade (nome, foto,
 * raça, história…) e os campos próprios do sistema (`sheet-template.ts`).
 *
 *  - ARQUETIPO: Centelha e Brasa, e a classe obrigatória com o atributo da Centelha. Só o
 *    RPG Maker tem (decisão do autor em 2026-12-12): os outros sistemas não têm Ashen, Shard,
 *    Lumen, Centelha nem Brasa; têm classes próprias (menu Classes), sempre opcionais na ficha;
 *  - ATRIBUTOS: os 8 atributos e o que sai deles (Vida, Alma, Movimento; a DES é a iniciativa);
 *  - PERICIAS: as 31 perícias;
 *  - HABILIDADES: as habilidades criadas pelo jogador (no RPG Maker, gastam Centelha e Brasa).
 *
 * Dependência: o Arquétipo calcula a Centelha com os Atributos.
 *
 * Sem os Atributos, a Vida da peça na mesa vem de um campo Recurso do sistema
 * (`lifeField`); sem ele, a peça não tem Vida.
 * Espelhada em frontend/src/domain/system-sheet.ts.
 */
import type { SheetField, SheetValues } from './sheet-template'
import { readResource } from './sheet-template'

export const BASE_PARTS = ['ARQUETIPO', 'ATRIBUTOS', 'PERICIAS', 'HABILIDADES'] as const
export type BasePart = (typeof BASE_PARTS)[number]

export const BASE_PART_LABELS: Record<BasePart, string> = {
  ARQUETIPO: 'Arquétipo',
  ATRIBUTOS: 'Atributos',
  PERICIAS: 'Perícias',
  HABILIDADES: 'Habilidades',
}

/** Partes que um sistema criado por um usuário pode usar (o Arquétipo é só do RPG Maker). */
export const USER_BASE_PARTS = ['ATRIBUTOS', 'PERICIAS', 'HABILIDADES'] as const satisfies readonly BasePart[]

export const ARCHETYPE_ONLY_OFFICIAL = 'O Arquétipo (Ashen, Shard e Lumen, Centelha e Brasa) é só do RPG Maker. Crie as classes do seu sistema no menu Classes.'

/** Parte → parte de que ela precisa. */
export const BASE_PART_NEEDS: Partial<Record<BasePart, BasePart>> = { ARQUETIPO: 'ATRIBUTOS' }

type Result<T> = { ok: true; value: T } | { ok: false; error: string }

const isBasePart = (value: unknown): value is BasePart => typeof value === 'string' && (BASE_PARTS as readonly string[]).includes(value)

/**
 * Partes escolhidas pelo dono de um sistema: conhecidas, sem repetir, na ordem da ficha e com
 * as dependências. O Arquétipo não pode (é só do RPG Maker, que ninguém edita).
 */
export function normalizeBaseParts(input: readonly string[]): Result<BasePart[]> {
  if (!input.every(isBasePart)) return { ok: false, error: 'Parte da ficha inválida' }
  if (input.includes('ARQUETIPO')) return { ok: false, error: ARCHETYPE_ONLY_OFFICIAL }
  const chosen = new Set<string>(input)
  for (const part of BASE_PARTS) {
    const need = BASE_PART_NEEDS[part]
    if (need && chosen.has(part) && !chosen.has(need)) {
      return { ok: false, error: `${BASE_PART_LABELS[part]} precisa de ${BASE_PART_LABELS[need]}` }
    }
  }
  return { ok: true, value: BASE_PARTS.filter((p) => chosen.has(p)) }
}

/** Partes guardadas no banco (fora do formato = todas, como a ficha do RPG Maker). */
export function readBaseParts(stored: unknown): BasePart[] {
  if (!Array.isArray(stored)) return [...BASE_PARTS]
  return BASE_PARTS.filter((p) => stored.includes(p))
}

export const hasPart = (parts: readonly BasePart[], part: BasePart) => parts.includes(part)

/** Partes de um sistema de usuário (novo ou cópia): as guardadas, sem o Arquétipo. Sem nada guardado, as 3. */
export function userBaseParts(stored?: unknown): BasePart[] {
  if (stored === undefined) return [...USER_BASE_PARTS]
  return readBaseParts(stored).filter((p) => p !== 'ARQUETIPO')
}

/**
 * Campo que vira a Vida da peça na mesa. Só vale sem os Atributos (com eles, a Vida
 * vem da ficha base) e precisa ser um Recurso do sistema.
 */
export function normalizeLifeField(fields: readonly SheetField[], parts: readonly BasePart[], lifeField: string | null | undefined): Result<string | null> {
  if (!lifeField || hasPart(parts, 'ATRIBUTOS')) return { ok: true, value: null }
  const field = fields.find((f) => f.id === lifeField)
  if (!field || field.type !== 'RECURSO') return { ok: false, error: 'A Vida na mesa precisa ser um campo do tipo Recurso' }
  return { ok: true, value: field.id }
}

/** Campo de Vida guardado, se ainda for válido (o campo pode ter sido removido ou trocado de tipo). */
export function readLifeField(fields: readonly SheetField[], parts: readonly BasePart[], stored: unknown): string | null {
  if (typeof stored !== 'string') return null
  const result = normalizeLifeField(fields, parts, stored)
  return result.ok ? result.value : null
}

/**
 * Vida máxima da ficha (para a peça na mesa): a calculada dos Atributos, o máximo do
 * Recurso escolhido pelo sistema ou 0 (sem Vida).
 */
export function sheetMaxLife(parts: readonly BasePart[], vitality: number, lifeField: string | null, values: SheetValues): number {
  if (hasPart(parts, 'ATRIBUTOS')) return vitality
  if (!lifeField) return 0
  return readResource(values[lifeField])?.max ?? 0
}

// ── Iniciativa ────────────────────────────────────────────
// A iniciativa é um teste de atributo (decisão do autor em 2026-12-12). No RPG Maker (e em
// qualquer sistema com os Atributos), a DES; o sistema pode trocar por um Atributo seu
// (`initiativeField`). Sem nenhum dos dois, cada um rola 1d20.

/** De onde vem o valor do teste de iniciativa. `null` = sem atributo (1d20). */
export type InitiativeSource = { kind: 'DES' } | { kind: 'CAMPO'; id: string; label: string } | null

/** Atributo escolhido para a iniciativa: precisa ser um campo Atributo do sistema. */
export function normalizeInitiativeField(fields: readonly SheetField[], initiativeField: string | null | undefined): Result<string | null> {
  if (!initiativeField) return { ok: true, value: null }
  const field = fields.find((f) => f.id === initiativeField)
  if (!field || field.type !== 'ATRIBUTO') return { ok: false, error: 'A iniciativa precisa ser um campo do tipo Atributo' }
  return { ok: true, value: field.id }
}

/** Atributo da iniciativa guardado, se ainda for válido (o campo pode ter sido removido ou trocado de tipo). */
export function readInitiativeField(fields: readonly SheetField[], stored: unknown): string | null {
  if (typeof stored !== 'string') return null
  const result = normalizeInitiativeField(fields, stored)
  return result.ok ? result.value : null
}

/** O que o teste de iniciativa usa neste sistema. */
export function initiativeSource(fields: readonly SheetField[], parts: readonly BasePart[], initiativeField: unknown): InitiativeSource {
  const id = readInitiativeField(fields, initiativeField)
  const field = id ? fields.find((f) => f.id === id) : undefined
  if (field) return { kind: 'CAMPO', id: field.id, label: field.label }
  return hasPart(parts, 'ATRIBUTOS') ? { kind: 'DES' } : null
}
