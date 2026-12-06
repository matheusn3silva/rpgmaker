import { copyName, normalizeQuickRolls, readQuickRolls, SYSTEM_LIMITS, SystemPolicy } from './system-policy'

const official = { key: 'RPGMAKER', ownerId: null, isPublic: true }
const mine = { key: null, ownerId: 1, isPublic: false }
const othersPrivate = { key: null, ownerId: 2, isPublic: false }
const othersPublic = { key: null, ownerId: 2, isPublic: true }

describe('SystemPolicy', () => {
  it('ninguém edita o oficial; cada um edita só os seus', () => {
    expect(SystemPolicy.canEdit(official, 1)).toBe(false)
    expect(SystemPolicy.canEdit(mine, 1)).toBe(true)
    expect(SystemPolicy.canEdit(othersPublic, 1)).toBe(false)
  })

  it('pode usar numa mesa: oficial, público ou seu', () => {
    expect(SystemPolicy.canUse(official, 1)).toBe(true)
    expect(SystemPolicy.canUse(mine, 1)).toBe(true)
    expect(SystemPolicy.canUse(othersPublic, 1)).toBe(true)
    expect(SystemPolicy.canUse(othersPrivate, 1)).toBe(false)
  })

  it('o privado de outra pessoa só aparece para quem joga numa mesa que o usa', () => {
    expect(SystemPolicy.canView(othersPrivate, 1, false)).toBe(false)
    expect(SystemPolicy.canView(othersPrivate, 1, true)).toBe(true)
  })

  it('ficha: além dos que pode usar, o sistema (mesmo privado) de uma mesa onde joga', () => {
    expect(SystemPolicy.canUseForSheet(mine, 1, false)).toBe(true)
    expect(SystemPolicy.canUseForSheet(othersPrivate, 1, false)).toBe(false)
    expect(SystemPolicy.canUseForSheet(othersPrivate, 1, true)).toBe(true)
  })

  it('oficial = o RPG Maker; pronto = veio com o app (tem chave): ninguém edita, todos usam', () => {
    expect(SystemPolicy.isOfficial(official)).toBe(true)
    expect(SystemPolicy.isOfficial(mine)).toBe(false)
    const ready = { key: 'DND5E', ownerId: null, isPublic: true }
    expect(SystemPolicy.isOfficial(ready)).toBe(false)
    expect(SystemPolicy.isBuiltIn(ready)).toBe(true)
    expect(SystemPolicy.isBuiltIn(official)).toBe(true)
    expect(SystemPolicy.isBuiltIn(mine)).toBe(false)
    expect(SystemPolicy.canEdit(ready, 1)).toBe(false)
    expect(SystemPolicy.canUse(ready, 1)).toBe(true)
  })
})

describe('copyName', () => {
  it('prefixa e respeita o limite', () => {
    expect(copyName('Terror')).toBe('Cópia de Terror')
    expect(copyName('x'.repeat(80))).toHaveLength(SYSTEM_LIMITS.name)
  })
})

describe('normalizeQuickRolls', () => {
  it('normaliza as fórmulas e tira espaços do nome', () => {
    expect(normalizeQuickRolls([{ name: ' Sanidade ', formula: '1D100' }])).toEqual({
      ok: true,
      rolls: [{ name: 'Sanidade', formula: '1d100' }],
    })
  })

  it('recusa fórmula inválida citando a rolagem', () => {
    const result = normalizeQuickRolls([{ name: 'Queda', formula: 'abc' }])
    expect(result.ok).toBe(false)
    expect(!result.ok && result.error).toMatch(/^Queda:/)
  })

  it('recusa nome vazio e excesso de rolagens', () => {
    expect(normalizeQuickRolls([{ name: '  ', formula: '1d6' }]).ok).toBe(false)
    const many = Array.from({ length: SYSTEM_LIMITS.quickRolls + 1 }, () => ({ name: 'a', formula: '1d6' }))
    expect(normalizeQuickRolls(many).ok).toBe(false)
  })
})

describe('readQuickRolls', () => {
  it('ignora o que não tem o formato esperado', () => {
    expect(readQuickRolls(null)).toEqual([])
    expect(readQuickRolls([{ name: 'A', formula: '1d6' }, { name: 1 }, 'x'])).toEqual([{ name: 'A', formula: '1d6' }])
  })
})
