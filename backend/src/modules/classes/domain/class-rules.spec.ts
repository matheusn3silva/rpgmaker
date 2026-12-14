import { CLASS_LIMITS, ClassPolicy, copyClassName, normalizeClassSkills } from './class-rules'

describe('ClassPolicy', () => {
  const official = { ownerId: null, isPublic: false }
  const mine = { ownerId: 1, isPublic: false }
  const publicOne = { ownerId: 2, isPublic: true }
  const masters = { ownerId: 3, isPublic: false }

  it('oficial: todos usam, ninguém edita', () => {
    expect(ClassPolicy.isOfficial(official)).toBe(true)
    expect(ClassPolicy.canUse(official, 9)).toBe(true)
    expect(ClassPolicy.canEdit(official, 9)).toBe(false)
  })

  it('privada: só o dono (e os jogadores das mesas dele) usa; só o dono edita', () => {
    expect(ClassPolicy.canUse(mine, 1)).toBe(true)
    expect(ClassPolicy.canEdit(mine, 1)).toBe(true)
    expect(ClassPolicy.canUse(mine, 2)).toBe(false)
    expect(ClassPolicy.canUse(masters, 1, [3])).toBe(true)
    expect(ClassPolicy.canEdit(masters, 1)).toBe(false)
  })

  it('pública: todos usam, só o dono edita', () => {
    expect(ClassPolicy.canUse(publicOne, 5)).toBe(true)
    expect(ClassPolicy.canEdit(publicOne, 5)).toBe(false)
    expect(ClassPolicy.canEdit(publicOne, 2)).toBe(true)
  })
})

describe('copyClassName', () => {
  it('prefixa e corta no limite', () => {
    expect(copyClassName('Ashen')).toBe('Cópia de Ashen')
    expect(copyClassName('x'.repeat(60))).toHaveLength(CLASS_LIMITS.name)
  })
})

describe('normalizeClassSkills', () => {
  const skill = { name: ' Golpe ', description: ' Dano 1d8 ', sparkCost: 2, upgradeDescription: ' Dano 2d8 ', emberCost: 1 }

  it('RPG Maker: guarda custos e aprimoramento (limpos)', () => {
    expect(normalizeClassSkills([skill], true)).toEqual({
      ok: true,
      value: [
        { name: 'Golpe', type: 'ATIVA_ACAO', description: 'Dano 1d8', sparkCost: 2, upgradeDescription: 'Dano 2d8', emberCost: 1, resourceField: null, resourceCost: 0, targeting: null },
      ],
    })
  })

  it('outros sistemas: sem Centelha, sem Brasa e sem aprimoramento', () => {
    const result = normalizeClassSkills([{ ...skill, type: 'ATIVA_BONUS' }], false)
    expect(result).toEqual({
      ok: true,
      value: [
        { name: 'Golpe', type: 'ATIVA_BONUS', description: 'Dano 1d8', sparkCost: 0, upgradeDescription: null, emberCost: 0, resourceField: null, resourceCost: 0, targeting: null },
      ],
    })
  })

  it('outros sistemas: a habilidade pode gastar um Recurso da ficha do sistema', () => {
    const mana = [{ id: 'mana', label: 'Mana', type: 'RECURSO' as const }]
    expect(normalizeClassSkills([{ ...skill, resourceField: 'mana', resourceCost: 3 }], false, mana)).toMatchObject({
      ok: true,
      value: [{ sparkCost: 0, resourceField: 'mana', resourceCost: 3 }],
    })
    // A passiva não gasta nada; no RPG Maker (Centelha), o Recurso é ignorado
    expect(normalizeClassSkills([{ ...skill, type: 'PASSIVA', resourceField: 'mana', resourceCost: 3 }], false, mana)).toMatchObject({
      ok: true,
      value: [{ resourceField: null, resourceCost: 0 }],
    })
    expect(normalizeClassSkills([{ ...skill, resourceField: 'mana', resourceCost: 3 }], true, mana)).toMatchObject({
      ok: true,
      value: [{ sparkCost: 2, resourceField: null, resourceCost: 0 }],
    })
    // Recurso que não está na ficha do sistema
    expect(normalizeClassSkills([{ ...skill, resourceField: 'energia', resourceCost: 1 }], false, mana)).toEqual({
      ok: false,
      error: 'Golpe: Escolha um Recurso da ficha do sistema',
    })
  })

  it('passiva não tem custo; sem aprimoramento, a Brasa fica 0; tipo inválido vira o padrão', () => {
    const [passive, plain] = (normalizeClassSkills(
      [
        { ...skill, name: 'Pele de pedra', type: 'PASSIVA' },
        { name: 'Corte', type: 'MAGIA', description: 'Dano 1d6', sparkCost: 1, emberCost: 3 },
      ],
      true,
    ) as { ok: true; value: { sparkCost: number; emberCost: number; upgradeDescription: string | null; type: string }[] }).value
    expect(passive).toMatchObject({ type: 'PASSIVA', sparkCost: 0, emberCost: 0, upgradeDescription: null })
    expect(plain).toMatchObject({ type: 'ATIVA_ACAO', sparkCost: 1, emberCost: 0, upgradeDescription: null })
  })

  it('guarda os alvos e o efeito da habilidade; a passiva não tem alvos', () => {
    const targeting = { roll: 'DANO', effect: { name: 'Atordoado', kind: 'DEBUFF', icon: 'stun', turns: 1, skipTurn: true } }
    expect(normalizeClassSkills([{ ...skill, targeting }], true)).toMatchObject({
      ok: true,
      value: [{ targeting: { roll: 'DANO', effect: { name: 'Atordoado', turns: 1, skipTurn: true, perTurn: 0 } } }],
    })
    expect(normalizeClassSkills([{ ...skill, type: 'PASSIVA', targeting }], true)).toMatchObject({ ok: true, value: [{ targeting: null }] })
  })

  it('custos ficam entre 0 e o limite', () => {
    const result = normalizeClassSkills([{ ...skill, sparkCost: 500, emberCost: -3 }], true)
    expect(result).toMatchObject({ ok: true, value: [{ sparkCost: CLASS_LIMITS.cost, emberCost: 0 }] })
  })

  it('recusa nome ou descrição vazios, nomes repetidos e habilidades demais', () => {
    expect(normalizeClassSkills([{ name: ' ', description: 'x' }], true)).toEqual({ ok: false, error: 'Cada habilidade precisa de nome e descrição' })
    expect(normalizeClassSkills([skill, { ...skill, name: 'GOLPE' }], true)).toEqual({ ok: false, error: 'Duas habilidades com o nome "GOLPE"' })
    const many = Array.from({ length: CLASS_LIMITS.skills + 1 }, (_, i) => ({ name: `H${i}`, description: 'x' }))
    expect(normalizeClassSkills(many, true).ok).toBe(false)
  })
})
