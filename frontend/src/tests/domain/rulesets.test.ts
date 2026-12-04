import { describe, expect, it } from 'vitest'
import { DEFAULT_RULESET, rulesetName, rulesetOptions } from '@/domain/rulesets'

describe('regras de RPG', () => {
  it('a autoral é a padrão e está disponível', () => {
    const options = rulesetOptions()
    expect(options.find((o) => o.value === DEFAULT_RULESET)).toMatchObject({ disabled: false })
  })

  it('as outras aparecem como "em breve" e desabilitadas', () => {
    const dnd = rulesetOptions().find((o) => o.value === 'DND5E')
    expect(dnd).toMatchObject({ disabled: true })
    expect(dnd?.label).toMatch(/em breve/)
  })

  it('nome da regra (ou o próprio id, se desconhecida)', () => {
    expect(rulesetName('RPGMAKER')).toBe('RPG Maker (sistema autoral)')
    expect(rulesetName('XYZ')).toBe('XYZ')
  })
})
