/**
 * Sistemas de RPG (puros, sem Vue): grupos da lista, escolha na mesa e o formulário.
 * As permissões de verdade ficam no servidor (`systems/domain/system-policy.ts`).
 */
import { DEFAULT_TEST_RULE, isTestRule } from './test-rules'
import { ALL_BASE_PARTS, userBaseParts, cleanOptions, fieldAttribute, marksOf, sheetFieldsError, validInitiativeField, validLifeField } from './system-sheet'
import { isFormulaType } from './sheet-formula'
import type { QuickRoll, SheetField, SystemDetail, SystemInput, SystemSummary } from '@/types/system.types'

/** Iguais ao servidor. */
export const SYSTEM_LIMITS = {
  name: 60,
  description: 300,
  rules: 20_000,
  quickRolls: 12,
  quickRollName: 40,
  quickRollFormula: 100,
  perUser: 20,
} as const

export type SystemGroup = 'official' | 'ready' | 'mine' | 'community'

export const SYSTEM_GROUPS: { id: SystemGroup; label: string; empty: string }[] = [
  { id: 'official', label: 'Oficial', empty: '' },
  { id: 'ready', label: 'Prontos para usar', empty: '' },
  { id: 'mine', label: 'Meus sistemas', empty: 'Você ainda não criou um sistema. Crie um do zero ou faça uma cópia de um existente.' },
  { id: 'community', label: 'Da comunidade', empty: 'Ninguém compartilhou um sistema ainda.' },
]

/** Grupo da lista (`builtIn` ausente = resposta antiga: conta como de usuário). */
export function systemGroup(s: Pick<SystemSummary, 'official' | 'isMine'> & { builtIn?: boolean }): SystemGroup {
  return s.official ? 'official' : s.builtIn ? 'ready' : s.isMine ? 'mine' : 'community'
}

export function groupSystems<T extends Pick<SystemSummary, 'official' | 'isMine'> & { builtIn?: boolean }>(list: T[]): Record<SystemGroup, T[]> {
  const groups: Record<SystemGroup, T[]> = { official: [], ready: [], mine: [], community: [] }
  for (const s of list) groups[systemGroup(s)].push(s)
  return groups
}

/** Selo do card: "Oficial", "Pronto", "Público", "Privado" ou "de Ana". */
export function systemBadge(s: Pick<SystemSummary, 'official' | 'isMine' | 'isPublic' | 'ownerName'> & { builtIn?: boolean }): string {
  if (s.official) return 'Oficial'
  if (s.builtIn) return 'Pronto'
  if (s.isMine) return s.isPublic ? 'Público' : 'Privado'
  return s.ownerName ? `de ${s.ownerName}` : 'Da comunidade'
}

/**
 * Opções do sistema da mesa: o oficial, os seus e os da comunidade.
 * O sistema atual entra mesmo que não esteja na lista (ex.: virou privado), para não sumir do select.
 */
export function systemOptions(list: SystemSummary[], current?: { id: number; name: string } | null) {
  const options = list.map((s) => ({
    value: s.id,
    label: s.official ? `${s.name} (oficial)` : s.isMine || s.builtIn ? s.name : `${s.name} — ${systemBadge(s)}`,
  }))
  if (current && !options.some((o) => o.value === current.id)) options.unshift({ value: current.id, label: current.name })
  return options
}

/** Chave do sistema oficial (RPG Maker). */
export const OFFICIAL_SYSTEM_KEY = 'RPGMAKER'

/** Id do oficial (padrão ao criar mesa). */
export function officialSystemId(list: SystemSummary[]): number | null {
  return list.find((s) => s.official)?.id ?? null
}

/**
 * Fichas de um sistema (as sem sistema, de antes da separação, contam como do oficial).
 * A mesa só mostra e aceita as fichas do sistema dela.
 */
export function charactersOfSystem<T extends { system?: { id: number; key: string | null } }>(
  list: T[],
  system: { id: number; key?: string | null },
): T[] {
  return list.filter((c) => (c.system ? c.system.id === system.id : system.key === OFFICIAL_SYSTEM_KEY))
}

/** Opções do filtro de sistema da lista de personagens ("Todos os sistemas" = 0). */
export function systemFilterOptions(list: SystemSummary[]) {
  return [{ value: 0, label: 'Todos os sistemas' }, ...systemOptions(list)]
}

// ── Formulário ──────────────────────────────────────────────

export function emptySystemForm(): SystemInput {
  return {
    name: '',
    description: '',
    rules: '',
    testRule: DEFAULT_TEST_RULE,
    quickRolls: [],
    sheetFields: [],
    npcFields: [],
    baseParts: userBaseParts(),
    lifeField: null,
    initiativeField: null,
    isPublic: false,
  }
}

export function systemToForm(s: SystemDetail): SystemInput {
  return {
    name: s.name,
    description: s.description,
    rules: s.rules,
    testRule: isTestRule(s.testRule) ? s.testRule : DEFAULT_TEST_RULE,
    quickRolls: s.quickRolls.map((r) => ({ ...r })),
    sheetFields: (s.sheetFields ?? []).map((f) => ({ ...f })),
    npcFields: (s.npcFields ?? []).map((f) => ({ ...f })),
    baseParts: userBaseParts(s.baseParts ?? ALL_BASE_PARTS),
    lifeField: s.lifeField ?? null,
    initiativeField: s.initiativeField ?? null,
    isPublic: s.isPublic,
  }
}

export type SystemFormErrors = Partial<Record<'name' | 'description' | 'rules' | 'quickRolls' | 'sheetFields' | 'npcFields', string>>

/** Fórmula com cara de rolagem (o servidor confere de verdade). */
const FORMULA = /^[+-]?(\d*d(\d+|%)((kh|kl)\d+)?|\d+)([+-](\d*d(\d+|%)((kh|kl)\d+)?|\d+))*$/i

/** Validação local (mensagens iguais às do servidor quando possível). */
export function validateSystemForm(form: SystemInput): SystemFormErrors {
  const errors: SystemFormErrors = {}
  const name = form.name.trim()
  if (!name) errors.name = 'Dê um nome ao sistema'
  else if (name.length > SYSTEM_LIMITS.name) errors.name = `O nome deve ter no máximo ${SYSTEM_LIMITS.name} caracteres`
  if (form.description.trim().length > SYSTEM_LIMITS.description) {
    errors.description = `A descrição deve ter no máximo ${SYSTEM_LIMITS.description} caracteres`
  }
  if (form.rules.length > SYSTEM_LIMITS.rules) errors.rules = `As regras devem ter no máximo ${SYSTEM_LIMITS.rules} caracteres`

  if (form.quickRolls.length > SYSTEM_LIMITS.quickRolls) {
    errors.quickRolls = `Use no máximo ${SYSTEM_LIMITS.quickRolls} rolagens rápidas`
  } else {
    for (const roll of form.quickRolls) {
      const rollName = roll.name.trim()
      if (!rollName) {
        errors.quickRolls = 'Dê um nome para cada rolagem rápida'
        break
      }
      if (!FORMULA.test(roll.formula.replace(/\s+/g, ''))) {
        errors.quickRolls = `${rollName}: use uma rolagem como 1d20+3 ou 2d6`
        break
      }
    }
  }
  // Na ficha de personagem, as fórmulas podem usar {FOR}, {DES}… quando o sistema usa os Atributos
  const fieldsError = sheetFieldsError(form.sheetFields, { baseAttributes: form.baseParts.includes('ATRIBUTOS') })
  if (fieldsError) errors.sheetFields = fieldsError
  const npcError = sheetFieldsError(form.npcFields)
  if (npcError) errors.npcFields = npcError
  return errors
}

/** Campos da ficha como o servidor recebe (nome sem espaços nas pontas; a perícia leva o atributo dela). */
function fieldsPayload(fields: SheetField[]): SheetField[] {
  return fields.map((f) => {
    const attribute = fieldAttribute(fields, f)
    return {
      ...(f.id && { id: f.id }),
      label: f.label.trim(),
      type: f.type,
      ...(attribute && { attribute }),
      ...(f.type === 'ESCOLHA' && { options: cleanOptions(f.options) }),
      ...(f.type === 'MARCAS' && { marks: marksOf(f) }),
      ...(isFormulaType(f.type) && { formula: (f.formula ?? '').trim().replace(/\s+/g, ' ') }),
      ...(f.type === 'LISTA' && { columns: (f.columns ?? []).map((c) => ({ ...(c.id && { id: c.id }), label: c.label.trim(), type: c.type })) }),
    }
  })
}

/** Payload limpo (sem espaços nas pontas; rolagens vazias saem). */
export function systemPayload(form: SystemInput): SystemInput {
  const quickRolls: QuickRoll[] = form.quickRolls
    .map((r) => ({ name: r.name.trim(), formula: r.formula.replace(/\s+/g, '') }))
    .filter((r) => r.name || r.formula)
  return {
    name: form.name.trim(),
    description: form.description.trim(),
    rules: form.rules,
    testRule: form.testRule,
    quickRolls,
    sheetFields: fieldsPayload(form.sheetFields),
    npcFields: fieldsPayload(form.npcFields),
    baseParts: [...form.baseParts],
    // Com os Atributos (ou sem um Recurso válido), a Vida vem da ficha base
    lifeField: validLifeField(form.sheetFields, form.baseParts, form.lifeField),
    // Atributo que sumiu da lista volta para o padrão (a DES, ou 1d20 sem os Atributos)
    initiativeField: validInitiativeField(form.sheetFields, form.initiativeField),
    isPublic: form.isPublic,
  }
}
