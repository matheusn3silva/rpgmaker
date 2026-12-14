import { EDITABLE_STATUS_KEYS, MAX_STATUS_VALUE, type EditableStatus, type EditableStatusKey } from '../../characters/domain/derived-stats'

/**
 * Máximos da ficha que o dono e o Mestre mudam na mesa (decisão do autor, 2026-12-12: depois da
 * criação, "os dois podem mudar"). Vida, Alma e Movimento existem quando o sistema usa os Atributos;
 * Centelha e Brasa, quando a ficha tem arquétipo.
 */
export function sheetStatusKeys(hasAttributes: boolean, hasArchetype: boolean): EditableStatusKey[] {
  return EDITABLE_STATUS_KEYS.filter((key) => (key === 'spark' || key === 'embers' ? hasArchetype : hasAttributes))
}

/**
 * Só os valores enviados que a ficha tem, entre 0 e `MAX_STATUS_VALUE`.
 * Devolve `null` quando não sobra nada para mudar.
 */
export function sheetStatusChange(
  sent: Partial<Record<EditableStatusKey, number | null | undefined>>,
  allowed: readonly EditableStatusKey[],
): Partial<EditableStatus> | null {
  const change: Partial<EditableStatus> = {}
  for (const key of allowed) {
    const value = sent[key]
    if (typeof value === 'number' && Number.isFinite(value)) change[key] = Math.min(Math.max(Math.trunc(value), 0), MAX_STATUS_VALUE)
  }
  return Object.keys(change).length ? change : null
}
