/**
 * Regras de RPG que uma mesa pode usar (iguais às do backend,
 * `tables/domain/rulesets.ts`). As indisponíveis aparecem como "em breve".
 */
export const RULESETS = [
  { id: 'RPGMAKER', name: 'RPG Maker (sistema autoral)', available: true },
  { id: 'DND5E', name: 'D&D 5ª edição', available: false },
  { id: 'ORDEM_PARANORMAL', name: 'Ordem Paranormal', available: false },
] as const

export const DEFAULT_RULESET = 'RPGMAKER'

export function rulesetName(id: string): string {
  return RULESETS.find((r) => r.id === id)?.name ?? id
}

/** Opções para o `BaseSelect` (as indisponíveis ficam marcadas "em breve"). */
export function rulesetOptions() {
  return RULESETS.map((r) => ({ value: r.id, label: r.available ? r.name : `${r.name} — em breve`, disabled: !r.available }))
}
