/**
 * Regras de RPG que uma mesa pode usar. Hoje só a autoral está pronta; as
 * outras aparecem como "em breve" na configuração da mesa.
 * Ao liberar uma nova: `available: true` + as fichas/rolagens dela.
 */
export const RULESETS = [
  { id: 'RPGMAKER', name: 'RPG Maker (sistema autoral)', available: true },
  { id: 'DND5E', name: 'D&D 5ª edição', available: false },
  { id: 'ORDEM_PARANORMAL', name: 'Ordem Paranormal', available: false },
] as const

export type RulesetId = (typeof RULESETS)[number]['id']

export const DEFAULT_RULESET: RulesetId = 'RPGMAKER'

/** Ids que podem ser escolhidos agora. */
export const AVAILABLE_RULESETS: string[] = RULESETS.filter((r) => r.available).map((r) => r.id)
