import { joinNames, normalizeSkillTargeting, SKILL_TARGETS_MAX, skillTargetUse, targetsError, targetsMessage } from './skill-targeting'

const stun = { name: 'Atordoado', kind: 'DEBUFF', icon: 'stun', turns: 1, skipTurn: true }

describe('normalizeSkillTargeting (alvos e efeito da habilidade)', () => {
  it('guarda o que o dado faz e o efeito completo, sem id', () => {
    expect(normalizeSkillTargeting({ roll: 'DANO', effect: stun }, 'ATIVA_ACAO')).toEqual({
      roll: 'DANO',
      effect: { name: 'Atordoado', kind: 'DEBUFF', icon: 'stun', maxHp: 0, maxSpark: 0, test: null, perTurn: 0, turns: 1, skipTurn: true },
      upgradeEffect: null,
      damageType: 'SOBRENATURAL',
    })
  })

  it('tipo do dano: físico ou sobrenatural (o padrão, e também o das habilidades antigas)', () => {
    expect(normalizeSkillTargeting({ roll: 'DANO', damageType: 'FISICO' })?.damageType).toBe('FISICO')
    expect(normalizeSkillTargeting({ roll: 'DANO' })?.damageType).toBe('SOBRENATURAL')
    // A habilidade não ignora a Defesa (isso fica com o Mestre, na aba Combate)
    expect(normalizeSkillTargeting({ roll: 'DANO', damageType: 'IGNORA' })?.damageType).toBe('SOBRENATURAL')
    expect(skillTargetUse(normalizeSkillTargeting({ roll: 'DANO', damageType: 'FISICO' }), false)).toEqual({ roll: 'DANO', damageType: 'FISICO', effect: null })
  })

  it('guarda o efeito do aprimorado, com as mesmas regras do efeito', () => {
    const burn = { name: 'Queimando', kind: 'DEBUFF', icon: 'burn', perTurn: -4, turns: 2 }
    const targeting = normalizeSkillTargeting({ roll: 'DANO', effect: burn, upgradeEffect: { ...burn, perTurn: -6, turns: 3, skipTurn: true } })
    expect(targeting?.effect).toMatchObject({ name: 'Queimando', perTurn: -4, turns: 2, skipTurn: false })
    expect(targeting?.upgradeEffect).toMatchObject({ name: 'Queimando', perTurn: -6, turns: 3, skipTurn: true })
    expect(normalizeSkillTargeting({ roll: 'DANO', upgradeEffect: { name: '  ' } })?.upgradeEffect).toBeNull()
  })

  it('só o efeito do aprimorado já basta para ter alvos', () => {
    expect(normalizeSkillTargeting({ roll: 'NENHUM', effect: null, upgradeEffect: stun })).toMatchObject({
      roll: 'NENHUM',
      effect: null,
      upgradeEffect: { name: 'Atordoado', skipTurn: true },
    })
  })

  it('só dano ou cura, sem efeito, também vale', () => {
    expect(normalizeSkillTargeting({ roll: 'CURA' })).toEqual({ roll: 'CURA', effect: null, upgradeEffect: null, damageType: 'SOBRENATURAL' })
    expect(normalizeSkillTargeting({ roll: 'DANO', effect: null })).toEqual({ roll: 'DANO', effect: null, upgradeEffect: null, damageType: 'SOBRENATURAL' })
  })

  it('sem dano, sem cura e sem efeito não há o que fazer nos alvos', () => {
    expect(normalizeSkillTargeting({ roll: 'NENHUM', effect: null })).toBeNull()
    expect(normalizeSkillTargeting({ roll: 'NENHUM', effect: { name: '   ' } })).toBeNull()
    expect(normalizeSkillTargeting(null)).toBeNull()
    expect(normalizeSkillTargeting('DANO')).toBeNull()
    expect(normalizeSkillTargeting([])).toBeNull()
  })

  it('a passiva nunca tem alvos (não é usada na mesa)', () => {
    expect(normalizeSkillTargeting({ roll: 'DANO', effect: stun }, 'PASSIVA')).toBeNull()
  })

  it('um "roll" desconhecido vira NENHUM; os números do efeito ficam nos limites', () => {
    const targeting = normalizeSkillTargeting({ roll: 'EXPLODIR', effect: { name: ' Veneno ', kind: 'X', perTurn: -5000, turns: 500 } })
    expect(targeting).toMatchObject({ roll: 'NENHUM', effect: { name: 'Veneno', kind: 'DEBUFF', perTurn: -999, turns: 99, skipTurn: false } })
  })
})

describe('skillTargetUse (o que cada uso faz nos alvos)', () => {
  const burn = normalizeSkillTargeting({ roll: 'DANO', effect: { name: 'Queimando', turns: 2 }, upgradeEffect: { name: 'Queimando', turns: 3 } })

  it('o uso normal põe o efeito; o aprimorado, o efeito do aprimoramento', () => {
    expect(skillTargetUse(burn, false)).toMatchObject({ roll: 'DANO', effect: { name: 'Queimando', turns: 2 } })
    expect(skillTargetUse(burn, true)).toMatchObject({ roll: 'DANO', effect: { name: 'Queimando', turns: 3 } })
  })

  it('sem efeito próprio, o aprimorado põe o mesmo efeito', () => {
    const stunning = normalizeSkillTargeting({ roll: 'CURA', effect: stun })
    expect(skillTargetUse(stunning, true)).toEqual(skillTargetUse(stunning, false))
    expect(skillTargetUse(stunning, true)?.effect).toMatchObject({ name: 'Atordoado' })
  })

  it('efeito só no aprimorado: o uso normal não tem o que fazer nos alvos', () => {
    const onlyUpgraded = normalizeSkillTargeting({ roll: 'NENHUM', upgradeEffect: stun })
    expect(skillTargetUse(onlyUpgraded, false)).toBeNull()
    expect(skillTargetUse(onlyUpgraded, true)).toMatchObject({ roll: 'NENHUM', effect: { name: 'Atordoado' } })
    // Com dano, o uso normal ainda tira Vida, sem efeito
    expect(skillTargetUse(normalizeSkillTargeting({ roll: 'DANO', upgradeEffect: stun }), false)).toEqual({ roll: 'DANO', damageType: 'SOBRENATURAL', effect: null })
  })

  it('sem alvos, nenhum uso tem alvos', () => {
    expect(skillTargetUse(null, false)).toBeNull()
    expect(skillTargetUse(null, true)).toBeNull()
  })
})

describe('targetsError (peças escolhidas)', () => {
  it('aceita até o máximo, sem repetir', () => {
    expect(targetsError([1, 2, 3])).toBeNull()
    expect(targetsError([])).toBeNull()
    expect(targetsError(Array.from({ length: SKILL_TARGETS_MAX + 1 }, (_, i) => i + 1))).toMatch(/até/)
    expect(targetsError([4, 4])).toBe('Cada peça entra uma vez só')
  })
})

describe('targetsMessage (chat)', () => {
  it('lista os alvos sem números (a Vida de criaturas é segredo)', () => {
    expect(targetsMessage([{ name: 'Lobo' }, { name: 'Corvo' }])).toBe('Alvos: Lobo e Corvo.')
  })

  it('avisa quem estava fora de combate e quem não tinha espaço para o efeito', () => {
    expect(targetsMessage([{ name: 'Lobo', full: true }, { name: 'Urso', dead: true }, { name: 'Corvo' }])).toBe(
      'Alvos: Lobo e Corvo. Sem espaço para mais efeitos: Lobo. Fora de combate: Urso.',
    )
    expect(targetsMessage([{ name: 'Urso', dead: true }])).toBe('Nenhum alvo vivo. Fora de combate: Urso.')
  })

  it('junta os nomes em português', () => {
    expect(joinNames([])).toBe('')
    expect(joinNames(['Lobo'])).toBe('Lobo')
    expect(joinNames(['Lobo', 'Corvo', 'Iris'])).toBe('Lobo, Corvo e Iris')
  })
})
